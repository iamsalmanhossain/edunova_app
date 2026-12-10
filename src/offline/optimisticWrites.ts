import * as Crypto from 'expo-crypto';
import { getOfflineDb } from './db';
import { outboxRepo, syncApplyRepo } from './syncRepo';
import {
  AttendanceSessionHistoryItem,
  ClassDiaryEntry,
  CreateAttendanceSessionPayload,
  CreateDiaryPayload,
  PreEnrollStudentsPayload,
  SubmitResultPayload,
  UpdateDiaryPayload,
  UpdateSingleMarkPayload,
  UpdateStudentProbidhanPayload,
  UpdateUserProfilePayload,
  UpsertStudentSemesterGpaPayload,
} from '../types';

function computeGrade(percentage: number, isPassed: boolean): { grade: string; gradePoint: number } {
  if (!isPassed) return { grade: 'F', gradePoint: 0 };
  if (percentage >= 80) return { grade: 'A+', gradePoint: 4.0 };
  if (percentage >= 75) return { grade: 'A', gradePoint: 3.75 };
  if (percentage >= 70) return { grade: 'A-', gradePoint: 3.5 };
  if (percentage >= 65) return { grade: 'B+', gradePoint: 3.25 };
  if (percentage >= 60) return { grade: 'B', gradePoint: 3.0 };
  if (percentage >= 55) return { grade: 'B-', gradePoint: 2.75 };
  if (percentage >= 50) return { grade: 'C+', gradePoint: 2.5 };
  if (percentage >= 45) return { grade: 'C', gradePoint: 2.25 };
  if (percentage >= 40) return { grade: 'D', gradePoint: 2.0 };
  return { grade: 'F', gradePoint: 0 };
}

export const optimisticWrites = {
  /**
   * 1. MARK_ATTENDANCE
   * Creates or updates an attendance session & its records in local SQLite,
   * and enqueues MARK_ATTENDANCE into the outbox.
   */
  async markAttendance(
    payload: CreateAttendanceSessionPayload & { sessionId?: string; shift?: string }
  ): Promise<{ session: AttendanceSessionHistoryItem; clientMutationId: string }> {
    const db = await getOfflineDb();
    const sessionId = payload.sessionId || Crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const shift = payload.shift || 'FIRST_SHIFT';

    const subjectRow = await db.getFirstAsync<{ name: string; code: string }>(
      'SELECT name, code FROM subjects WHERE id = ? AND deletedAt IS NULL',
      [payload.subjectId]
    );

    const presentCount = payload.records.filter((r) => r.status === 'PRESENT').length;
    const absentCount = payload.records.length - presentCount;

    const sessionObj: Record<string, unknown> = {
      id: sessionId,
      subjectId: payload.subjectId,
      semester: payload.semester,
      shift,
      type: payload.type,
      date: payload.date,
      remarks: payload.remarks ?? null,
      updatedAt: nowIso,
      createdAt: nowIso,
      subject: subjectRow
        ? { id: payload.subjectId, name: subjectRow.name, code: subjectRow.code }
        : { id: payload.subjectId, name: '', code: '' },
      stats: {
        totalStudents: payload.records.length,
        presentCount,
        absentCount,
        attendanceRate:
          payload.records.length > 0 ? Math.round((presentCount / payload.records.length) * 100) : 0,
      },
    };

    const recordsWithIds = payload.records.map((rec) => ({
      id: Crypto.randomUUID(),
      sessionId,
      studentId: rec.studentId,
      status: rec.status,
      remarks: rec.remarks ?? null,
      updatedAt: nowIso,
      createdAt: nowIso,
    }));

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      await syncApplyRepo.upsertAttendanceSession(sessionObj);
      for (const rec of recordsWithIds) {
        // Remove any previous record for the same (sessionId, studentId) if updating
        await db.runAsync(
          'DELETE FROM attendance_records WHERE sessionId = ? AND studentId = ?',
          [sessionId, rec.studentId]
        );
        await syncApplyRepo.upsertAttendanceRecord(rec);
      }
      const queued = await outboxRepo.enqueue('MARK_ATTENDANCE', {
        sessionId,
        subjectId: payload.subjectId,
        semester: payload.semester,
        shift,
        type: payload.type,
        date: payload.date,
        remarks: payload.remarks,
        records: payload.records,
      });
      mutationId = queued.clientMutationId;
    });

    return {
      session: sessionObj as unknown as AttendanceSessionHistoryItem,
      clientMutationId: mutationId,
    };
  },

  /**
   * 2 & 3. CREATE_EXAM + SAVE_MARKS (+ optional PUBLISH_RESULT)
   * Optimistically inserts the exam and student marks locally, and enqueues
   * CREATE_EXAM and SAVE_MARKS (and PUBLISH_RESULT if publish=true) in FIFO order.
   */
  async createExamAndSaveMarks(
    payload: SubmitResultPayload & { examId?: string }
  ): Promise<{ examId: string; clientMutationIds: string[] }> {
    const db = await getOfflineDb();
    const examId = payload.examId || Crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const shiftStr = (payload.shift as string | undefined) || 'FIRST_SHIFT';
    const normalizedShift =
      shiftStr === 'FIRST' ? 'FIRST_SHIFT' : shiftStr === 'SECOND' ? 'SECOND_SHIFT' : shiftStr;
    const totalMarks = Number(payload.totalMarks) || 100;
    const passMarks =
      payload.passMarks != null ? Number(payload.passMarks) : Math.round(totalMarks * 0.4);
    const status = payload.publish ? 'PUBLISHED' : 'DRAFT';

    const subjectRow = await db.getFirstAsync<{ name: string; code: string }>(
      'SELECT name, code FROM subjects WHERE id = ? AND deletedAt IS NULL',
      [payload.subjectId]
    );

    const examObj: Record<string, unknown> = {
      id: examId,
      subjectId: payload.subjectId,
      name: payload.examName,
      examName: payload.examName,
      examType: payload.examType,
      semester: payload.semester,
      shift: normalizedShift,
      session: payload.session ?? null,
      totalMarks,
      passMarks,
      status,
      publishedAt: payload.publish ? nowIso : null,
      updatedAt: nowIso,
      createdAt: nowIso,
      subject: subjectRow
        ? { id: payload.subjectId, name: subjectRow.name, code: subjectRow.code }
        : { id: payload.subjectId, name: '', code: '' },
    };

    const markRows = (payload.marks || []).map((m) => {
      const obtained = Number(m.obtainedMarks) || 0;
      const pct = totalMarks > 0 ? Number(((obtained / totalMarks) * 100).toFixed(1)) : 0;
      const isPassed = obtained >= passMarks;
      const { grade, gradePoint } = computeGrade(pct, isPassed);
      return {
        id: Crypto.randomUUID(),
        examId,
        studentId: m.studentId,
        obtainedMarks: obtained,
        percentage: pct,
        isPassed,
        grade,
        gradePoint,
        remarks: m.remarks ?? null,
        updatedAt: nowIso,
      };
    });

    const mutationIds: string[] = [];
    await db.withTransactionAsync(async () => {
      await syncApplyRepo.upsertExam(examObj);
      for (const mk of markRows) {
        await db.runAsync('DELETE FROM student_marks WHERE examId = ? AND studentId = ?', [
          examId,
          mk.studentId,
        ]);
        await syncApplyRepo.upsertStudentMark(mk);
      }

      const createQueued = await outboxRepo.enqueue('CREATE_EXAM', {
        examId,
        subjectId: payload.subjectId,
        examName: payload.examName,
        examType: payload.examType,
        semester: payload.semester,
        shift: normalizedShift,
        session: payload.session,
        totalMarks,
        passMarks,
        publish: Boolean(payload.publish),
      });
      mutationIds.push(createQueued.clientMutationId);

      if (payload.marks && payload.marks.length > 0) {
        const marksQueued = await outboxRepo.enqueue('SAVE_MARKS', {
          examId,
          subjectId: payload.subjectId,
          semester: payload.semester,
          shift: normalizedShift,
          marks: payload.marks,
        });
        mutationIds.push(marksQueued.clientMutationId);
      }
    });

    return { examId, clientMutationIds: mutationIds };
  },

  /**
   * 3. SAVE_MARKS (single or batch update for an existing exam)
   */
  async saveMarks(
    examId: string,
    marks: Array<{ studentId: string; obtainedMarks: number; remarks?: string }>,
    singleUpdate?: UpdateSingleMarkPayload
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    const examRow = await db.getFirstAsync<{ totalMarks: number; passMarks: number }>(
      'SELECT totalMarks, passMarks FROM exams WHERE id = ? AND deletedAt IS NULL',
      [examId]
    );
    const totalMarks = examRow?.totalMarks ?? 100;
    const passMarks = examRow?.passMarks ?? Math.round(totalMarks * 0.4);

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      for (const m of marks) {
        const obtained = Number(m.obtainedMarks) || 0;
        const pct = totalMarks > 0 ? Number(((obtained / totalMarks) * 100).toFixed(1)) : 0;
        const isPassed = obtained >= passMarks;
        const { grade, gradePoint } = computeGrade(pct, isPassed);
        const existing = await db.getFirstAsync<{ id: string }>(
          'SELECT id FROM student_marks WHERE examId = ? AND studentId = ? AND deletedAt IS NULL',
          [examId, m.studentId]
        );
        await syncApplyRepo.upsertStudentMark({
          id: existing?.id || Crypto.randomUUID(),
          examId,
          studentId: m.studentId,
          obtainedMarks: obtained,
          percentage: pct,
          isPassed,
          grade,
          gradePoint,
          remarks: m.remarks ?? singleUpdate?.remarks ?? null,
          updatedAt: nowIso,
        });
      }

      const queued = await outboxRepo.enqueue('SAVE_MARKS', {
        examId,
        marks,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 4. PUBLISH_RESULT
   */
  async publishResult(
    examId: string,
    status: 'PUBLISHED' | 'DRAFT'
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    const publishedAt = status === 'PUBLISHED' ? nowIso : null;

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<{ rawJson: string }>(
        'SELECT rawJson FROM exams WHERE id = ? AND deletedAt IS NULL',
        [examId]
      );
      if (existing) {
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(existing.rawJson) as Record<string, unknown>;
        } catch {
          parsed = { id: examId };
        }
        parsed.status = status;
        parsed.publishedAt = publishedAt;
        parsed.updatedAt = nowIso;
        await db.runAsync(
          'UPDATE exams SET status = ?, publishedAt = ?, updatedAt = ?, rawJson = ? WHERE id = ?',
          [status, publishedAt, nowIso, JSON.stringify(parsed), examId]
        );
      }

      const queued = await outboxRepo.enqueue('PUBLISH_RESULT', {
        examId,
        status,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 5. UPDATE_STUDENT_PROFILE
   */
  async updateStudentProfile(
    studentId: string | undefined,
    userId: string | undefined,
    payload: UpdateUserProfilePayload
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      if (studentId || userId) {
        const existing = studentId
          ? await db.getFirstAsync<{ id: string; rawJson: string }>(
              'SELECT id, rawJson FROM students WHERE id = ? AND deletedAt IS NULL',
              [studentId]
            )
          : await db.getFirstAsync<{ id: string; rawJson: string }>(
              'SELECT id, rawJson FROM students WHERE userId = ? AND deletedAt IS NULL',
              [userId || '']
            );

        if (existing) {
          let parsed: Record<string, unknown> = {};
          try {
            parsed = JSON.parse(existing.rawJson) as Record<string, unknown>;
          } catch {
            parsed = { id: existing.id };
          }
          const nextUser = {
            ...((parsed.user as Record<string, unknown>) || {}),
            ...(payload.name !== undefined ? { name: payload.name } : {}),
            ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
            ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl } : {}),
          };
          const updatedRec: Record<string, unknown> = {
            ...parsed,
            ...payload,
            user: nextUser,
            updatedAt: nowIso,
          };
          await syncApplyRepo.upsertStudent(updatedRec);
        }
      }

      const queued = await outboxRepo.enqueue('UPDATE_STUDENT_PROFILE', {
        studentId,
        userId,
        ...payload,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 6. PRE_ENROLL_STUDENTS
   */
  async preEnrollStudents(
    payload: PreEnrollStudentsPayload & { shift?: string; departmentId?: string; instituteId?: string }
  ): Promise<{ enrolledCount: number; skippedCount: number; clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    const shift = payload.shift || 'FIRST_SHIFT';

    const existingRows = await db.getAllAsync<{ rollNo: string }>(
      'SELECT rollNo FROM students WHERE semester = ? AND deletedAt IS NULL',
      [payload.semester]
    );
    const existingRolls = new Set(existingRows.map((r) => r.rollNo.trim().toLowerCase()));

    const newStudentsPayload: Array<Record<string, unknown>> = [];
    let skippedCount = 0;

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      for (const st of payload.students) {
        if (existingRolls.has(st.rollNo.trim().toLowerCase())) {
          skippedCount += 1;
          continue;
        }
        const id = Crypto.randomUUID();
        const userId = Crypto.randomUUID();
        const stuRec: Record<string, unknown> = {
          id,
          userId,
          rollNo: st.rollNo.trim(),
          registrationNo: st.registrationNo ?? null,
          name: st.name.trim(),
          phone: st.phone ?? null,
          semester: payload.semester,
          shift,
          session: payload.session ?? null,
          departmentId: payload.departmentId ?? null,
          instituteId: payload.instituteId ?? null,
          status: 'ACTIVE',
          updatedAt: nowIso,
          user: {
            id: userId,
            name: st.name.trim(),
            email: '',
            phone: st.phone ?? null,
            status: 'ACTIVE',
          },
        };
        await syncApplyRepo.upsertStudent(stuRec);
        newStudentsPayload.push({
          ...st,
          id,
          userId,
        });
      }

      const queued = await outboxRepo.enqueue('PRE_ENROLL_STUDENTS', {
        semester: payload.semester,
        session: payload.session,
        shift,
        students: newStudentsPayload.length > 0 ? newStudentsPayload : payload.students,
      });
      mutationId = queued.clientMutationId;
    });

    return {
      enrolledCount: newStudentsPayload.length,
      skippedCount,
      clientMutationId: mutationId,
    };
  },

  /**
   * 7. DELETE_EXAM
   */
  async deleteExam(examId: string): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE exams SET deletedAt = ?, updatedAt = ? WHERE id = ?', [
        nowIso,
        nowIso,
        examId,
      ]);
      await db.runAsync('UPDATE student_marks SET deletedAt = ?, updatedAt = ? WHERE examId = ?', [
        nowIso,
        nowIso,
        examId,
      ]);
      const queued = await outboxRepo.enqueue('DELETE_EXAM', { examId });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 8. CREATE_DIARY_ENTRY
   */
  async createDiaryEntry(
    payload: CreateDiaryPayload & { shift?: string; departmentId?: string; teacherId?: string }
  ): Promise<{ entry: ClassDiaryEntry; clientMutationId: string }> {
    const db = await getOfflineDb();
    const id = Crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const shift = payload.shift || 'FIRST_SHIFT';

    const subjRow = await db.getFirstAsync<{ name: string; code: string }>(
      'SELECT name, code FROM subjects WHERE id = ? AND deletedAt IS NULL',
      [payload.subjectId]
    );

    const entryObj: Record<string, unknown> = {
      id,
      logId: id,
      subjectId: payload.subjectId,
      subjectName: subjRow?.name || 'Subject',
      subjectCode: subjRow?.code || 'SUB',
      subject: {
        id: payload.subjectId,
        name: subjRow?.name || 'Subject',
        code: subjRow?.code || 'SUB',
      },
      semester: payload.semester,
      shift,
      departmentId: payload.departmentId ?? null,
      teacherId: payload.teacherId ?? null,
      date: payload.date,
      entryDate: payload.date,
      chapter: payload.chapter,
      topicsTaught: payload.topicsTaught,
      topicsCovered: payload.topicsTaught,
      nextClassPlan: payload.nextClassPlan,
      classNoteUrl: payload.classNoteUrl,
      notesUrl: payload.classNoteUrl,
      classNoteTitle: payload.classNoteTitle,
      hasExam: Boolean(payload.hasExam),
      hasExamAnnouncement: Boolean(payload.hasExam),
      examTitle: payload.examTitle,
      examDate: payload.examDate,
      examType: payload.examType,
      examSyllabus: payload.examSyllabus,
      syllabus: payload.examSyllabus,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      await syncApplyRepo.upsertDiaryEntry(entryObj);
      const queued = await outboxRepo.enqueue('CREATE_DIARY_ENTRY', {
        id,
        ...payload,
        shift,
      });
      mutationId = queued.clientMutationId;
    });

    return {
      entry: entryObj as unknown as ClassDiaryEntry,
      clientMutationId: mutationId,
    };
  },

  /**
   * 9. UPDATE_DIARY_ENTRY
   */
  async updateDiaryEntry(
    id: string,
    payload: UpdateDiaryPayload
  ): Promise<{ entry: ClassDiaryEntry; clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();

    const existing = await db.getFirstAsync<{ rawJson: string }>(
      'SELECT rawJson FROM diary_entries WHERE id = ? AND deletedAt IS NULL',
      [id]
    );
    let parsed: Record<string, unknown> = {};
    if (existing) {
      try {
        parsed = JSON.parse(existing.rawJson) as Record<string, unknown>;
      } catch {
        parsed = { id };
      }
    }

    const updatedObj: Record<string, unknown> = {
      ...parsed,
      ...payload,
      id,
      logId: id,
      date: payload.date || payload.entryDate || parsed.date,
      entryDate: payload.entryDate || payload.date || parsed.entryDate,
      topicsTaught: payload.topicsTaught || payload.topicsCovered || parsed.topicsTaught,
      topicsCovered: payload.topicsCovered || payload.topicsTaught || parsed.topicsCovered,
      updatedAt: nowIso,
    };

    let mutationId = '';
    await db.withTransactionAsync(async () => {
      await syncApplyRepo.upsertDiaryEntry(updatedObj);
      const queued = await outboxRepo.enqueue('UPDATE_DIARY_ENTRY', {
        id,
        ...payload,
      });
      mutationId = queued.clientMutationId;
    });

    return {
      entry: updatedObj as unknown as ClassDiaryEntry,
      clientMutationId: mutationId,
    };
  },

  /**
   * 10. DELETE_DIARY_ENTRY
   */
  async deleteDiaryEntry(id: string): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      await db.runAsync('UPDATE diary_entries SET deletedAt = ?, updatedAt = ? WHERE id = ?', [
        nowIso,
        nowIso,
        id,
      ]);
      const queued = await outboxRepo.enqueue('DELETE_DIARY_ENTRY', { id });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 11. SELECT_STUDENT_PROBIDHAN
   */
  async selectStudentProbidhan(
    studentId: string,
    payload: UpdateStudentProbidhanPayload
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      const profileRow = await db.getFirstAsync<{ id: string; rawJson: string }>(
        'SELECT id, rawJson FROM user_profile ORDER BY updatedAt DESC LIMIT 1'
      );
      if (profileRow) {
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(profileRow.rawJson) as Record<string, unknown>;
        } catch {
          parsed = { id: profileRow.id };
        }
        const sp = (parsed.studentProfile as Record<string, unknown>) || {};
        parsed.studentProfile = {
          ...sp,
          probidhanId: payload.probidhanId,
          ...(payload.simulated8thGpa !== undefined ? { simulated8thGpa: payload.simulated8thGpa } : {}),
        };
        parsed.updatedAt = nowIso;
        await syncApplyRepo.upsertUserProfile(parsed);
      }
      await db.runAsync(
        'UPDATE student_results SET probidhanId = ?, updatedAt = ? WHERE studentId = ?',
        [payload.probidhanId, nowIso, studentId]
      );
      const queued = await outboxRepo.enqueue('SELECT_STUDENT_PROBIDHAN', {
        studentId,
        ...payload,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 12. UPSERT_STUDENT_RESULT
   */
  async upsertStudentResult(
    studentId: string,
    payload: UpsertStudentSemesterGpaPayload
  ): Promise<{ id: string; clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM student_results WHERE studentId = ? AND semester = ?',
      [studentId, payload.semester]
    );
    const id = existing?.id || Crypto.randomUUID();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      await syncApplyRepo.upsertStudentResult({
        id,
        studentId,
        departmentId: payload.departmentId,
        probidhanId: payload.probidhanId || '',
        semester: payload.semester,
        gpa: payload.gpa,
        isReferred: payload.isReferred,
        updatedAt: nowIso,
      });
      const queued = await outboxRepo.enqueue('UPSERT_STUDENT_RESULT', {
        id,
        studentId,
        ...payload,
      });
      mutationId = queued.clientMutationId;
    });

    return { id, clientMutationId: mutationId };
  },

  /**
   * 13. DELETE_STUDENT_RESULT
   */
  async deleteStudentResult(
    studentId: string,
    semester: number
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM student_results WHERE studentId = ? AND semester = ?', [
        studentId,
        semester,
      ]);
      const queued = await outboxRepo.enqueue('DELETE_STUDENT_RESULT', {
        studentId,
        semester,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 14. UPDATE_USER_PROFILE (Teacher & Student)
   */
  async updateUserProfile(
    userId: string,
    payload: UpdateUserProfilePayload,
    studentId?: string
  ): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      const existingProfile = await db.getFirstAsync<{ id: string; rawJson: string }>(
        'SELECT id, rawJson FROM user_profile WHERE id = ?',
        [userId]
      );
      if (existingProfile) {
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(existingProfile.rawJson) as Record<string, unknown>;
        } catch {
          parsed = { id: userId };
        }
        const updatedProfile: Record<string, unknown> = {
          ...parsed,
          ...(payload.name !== undefined ? { name: payload.name } : {}),
          ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
          ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl } : {}),
          ...(payload.studentProfile
            ? {
                studentProfile: {
                  ...((parsed.studentProfile as Record<string, unknown>) || {}),
                  ...payload.studentProfile,
                },
              }
            : {}),
          ...(payload.teacherProfile
            ? {
                teacherProfile: {
                  ...((parsed.teacherProfile as Record<string, unknown>) || {}),
                  ...payload.teacherProfile,
                },
              }
            : {}),
          updatedAt: nowIso,
        };
        await syncApplyRepo.upsertUserProfile(updatedProfile);
      }

      if (studentId) {
        const existingStu = await db.getFirstAsync<{ id: string; rawJson: string }>(
          'SELECT id, rawJson FROM students WHERE id = ? AND deletedAt IS NULL',
          [studentId]
        );
        if (existingStu) {
          let parsedStu: Record<string, unknown> = {};
          try {
            parsedStu = JSON.parse(existingStu.rawJson) as Record<string, unknown>;
          } catch {
            parsedStu = { id: studentId };
          }
          const nextUser = {
            ...((parsedStu.user as Record<string, unknown>) || {}),
            ...(payload.name !== undefined ? { name: payload.name } : {}),
            ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
            ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl } : {}),
          };
          await syncApplyRepo.upsertStudent({
            ...parsedStu,
            ...payload,
            ...(payload.studentProfile || {}),
            user: nextUser,
            updatedAt: nowIso,
          });
        }
      }

      const queued = await outboxRepo.enqueue('UPDATE_USER_PROFILE', {
        userId,
        studentId,
        ...payload,
      });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 15. MARK_NOTIFICATION_READ
   */
  async markNotificationRead(id: string): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      const existing = await db.getFirstAsync<{ rawJson: string }>(
        'SELECT rawJson FROM notifications WHERE id = ?',
        [id]
      );
      if (existing) {
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(existing.rawJson) as Record<string, unknown>;
        } catch {
          parsed = { id };
        }
        parsed.isRead = true;
        parsed.readAt = nowIso;
        await db.runAsync(
          'UPDATE notifications SET isRead = 1, readAt = ?, rawJson = ? WHERE id = ?',
          [nowIso, JSON.stringify(parsed), id]
        );
      }
      const queued = await outboxRepo.enqueue('MARK_NOTIFICATION_READ', { id });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },

  /**
   * 16. MARK_ALL_NOTIFICATIONS_READ
   */
  async markAllNotificationsRead(): Promise<{ updatedCount: number; clientMutationId: string }> {
    const db = await getOfflineDb();
    const nowIso = new Date().toISOString();
    let updatedCount = 0;
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      const unreadRow = await db.getFirstAsync<{ cnt: number }>(
        'SELECT COUNT(*) AS cnt FROM notifications WHERE isRead = 0'
      );
      updatedCount = unreadRow?.cnt ?? 0;
      await db.runAsync('UPDATE notifications SET isRead = 1, readAt = ? WHERE isRead = 0', [
        nowIso,
      ]);
      const queued = await outboxRepo.enqueue('MARK_ALL_NOTIFICATIONS_READ', {});
      mutationId = queued.clientMutationId;
    });

    return { updatedCount, clientMutationId: mutationId };
  },

  /**
   * 17. DELETE_NOTIFICATION
   */
  async deleteNotification(id: string): Promise<{ clientMutationId: string }> {
    const db = await getOfflineDb();
    let mutationId = '';

    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM notifications WHERE id = ?', [id]);
      const queued = await outboxRepo.enqueue('DELETE_NOTIFICATION', { id });
      mutationId = queued.clientMutationId;
    });

    return { clientMutationId: mutationId };
  },
};
