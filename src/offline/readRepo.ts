import { getOfflineDb } from './db';
import {
  calculateWeightedCgpaFromWeights,
  sortProbidhansLatestFirst,
} from '../utils/cgpa';
import {
  AcademicNotification,
  AttendanceEligibleStudent,
  AttendanceRegisterData,
  AttendanceRegisterSession,
  AttendanceRegisterStudent,
  AttendanceSessionDetailData,
  AttendanceSessionHistoryItem,
  CgpaBreakdownItem,
  ClassDiaryEntry,
  Department,
  EligibleAttendanceResponse,
  ExamReminderItem,
  Institute,
  MarksStudentItem,
  MarksSubjectItem,
  Probidhan,
  QueryStudentAttendanceParams,
  QueryStudentResultsParams,
  QueryTeacherStudentsParams,
  StudentAttendanceHistoryItem,
  StudentAttendanceHistoryResponse,
  StudentAttendanceStatsData,
  StudentDashboardOverviewData,
  StudentExamDetailData,
  StudentPerformanceResponse,
  StudentPublishedResultItem,
  StudentResultsResponse,
  StudentSemesterResultRecord,
  StudentSubjectAttendanceItem,
  SubjectMasterOverviewData,
  TeacherAttendanceStatsData,
  TeacherDashboardOverviewData,
  TeacherResultDetailData,
  TeacherResultListItem,
  TeacherStudentItem,
  TeacherSubject,
  UserProfile,
} from '../types';

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeShift(shift?: string): string | undefined {
  if (!shift) return undefined;
  if (shift === 'FIRST') return 'FIRST_SHIFT';
  if (shift === 'SECOND') return 'SECOND_SHIFT';
  return shift;
}

export const localReadRepo = {
  async hasAnyLocalData(): Promise<boolean> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{ cnt: number }>(
      `SELECT (
        (SELECT COUNT(*) FROM subjects WHERE deletedAt IS NULL) +
        (SELECT COUNT(*) FROM students WHERE deletedAt IS NULL) +
        (SELECT COUNT(*) FROM attendance_sessions WHERE deletedAt IS NULL) +
        (SELECT COUNT(*) FROM exams WHERE deletedAt IS NULL)
      ) AS cnt`
    );
    return (row?.cnt ?? 0) > 0;
  },

  async getSubjects(departmentId?: string, semester?: number): Promise<TeacherSubject[]> {
    const db = await getOfflineDb();
    const where: string[] = ['deletedAt IS NULL'];
    const params: (string | number)[] = [];

    if (departmentId) {
      where.push('(departmentId = ? OR departmentId IS NULL)');
      params.push(departmentId);
    }
    if (semester != null && semester > 0) {
      where.push('semester = ?');
      params.push(semester);
    }

    const rows = await db.getAllAsync<{ rawJson: string; id: string; name: string; code: string; semester: number; credit: number; departmentId: string | null }>(
      `SELECT id, name, code, semester, credit, departmentId, rawJson FROM subjects WHERE ${where.join(' AND ')} ORDER BY semester ASC, code ASC`,
      params
    );

    return rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      return {
        id: r.id,
        name: r.name,
        code: r.code,
        semester: r.semester,
        credit: (parsed.credit as string | number | undefined) ?? r.credit,
        departmentId: r.departmentId ?? undefined,
      };
    });
  },

  async getStudents(params?: QueryTeacherStudentsParams): Promise<{
    data: TeacherStudentItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const db = await getOfflineDb();
    const where: string[] = ['deletedAt IS NULL'];
    const sqlParams: (string | number)[] = [];

    if (params?.semester != null && params.semester > 0) {
      where.push('semester = ?');
      sqlParams.push(params.semester);
    }
    if (params?.search?.trim()) {
      const q = `%${params.search.trim().toLowerCase()}%`;
      where.push(`(LOWER(name) LIKE ? OR LOWER(rollNo) LIKE ? OR LOWER(COALESCE(registrationNo, '')) LIKE ?)`);
      sqlParams.push(q, q, q);
    }

    const countRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM students WHERE ${where.join(' AND ')}`,
      sqlParams
    );
    const total = countRow?.cnt ?? 0;
    const page = params?.page || 1;
    const limit = params?.limit || 15;
    const offset = (page - 1) * limit;

    const rows = await db.getAllAsync<{ rawJson: string; id: string; rollNo: string; registrationNo: string | null; semester: number; shift: string; session: string | null; name: string; email: string | null; phone: string | null; avatarUrl: string | null; status: string; userId: string | null }>(
      `SELECT * FROM students WHERE ${where.join(' AND ')} ORDER BY rollNo ASC LIMIT ? OFFSET ?`,
      [...sqlParams, limit, offset]
    );

    const data: TeacherStudentItem[] = rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const userObj = (parsed.user as Record<string, unknown> | undefined) || {};
      return {
        ...(parsed as unknown as TeacherStudentItem),
        id: r.id,
        rollNo: r.rollNo,
        registrationNo: r.registrationNo,
        semester: r.semester,
        shift: (r.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT'),
        session: r.session,
        user: {
          id: (userObj.id as string) || r.userId || r.id,
          name: (userObj.name as string) || r.name,
          email: (userObj.email as string) || r.email || '',
          phone: (userObj.phone as string | null) ?? r.phone,
          avatarUrl: (userObj.avatarUrl as string | null) ?? r.avatarUrl,
          status: (userObj.status as string) || r.status || 'ACTIVE',
        },
      };
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getEligibleAttendanceStudents(
    subjectId: string,
    semester?: number,
    shift?: string
  ): Promise<EligibleAttendanceResponse> {
    const db = await getOfflineDb();
    const subjectRow = await db.getFirstAsync<{ id: string; name: string; code: string; semester: number }>(
      'SELECT id, name, code, semester FROM subjects WHERE id = ? AND deletedAt IS NULL',
      [subjectId]
    );

    const resolvedSem = semester || subjectRow?.semester || 1;
    const resolvedShift = normalizeShift(shift);

    const where: string[] = ['deletedAt IS NULL', 'semester = ?'];
    const sqlParams: (string | number)[] = [resolvedSem];
    if (resolvedShift) {
      where.push('shift = ?');
      sqlParams.push(resolvedShift);
    }

    const rows = await db.getAllAsync<{
      id: string;
      userId: string | null;
      instituteId: string | null;
      departmentId: string | null;
      rollNo: string;
      registrationNo: string | null;
      semester: number;
      shift: string;
      session: string | null;
      name: string;
      email: string | null;
      phone: string | null;
      avatarUrl: string | null;
      rawJson: string;
    }>(`SELECT * FROM students WHERE ${where.join(' AND ')} ORDER BY rollNo ASC`, sqlParams);

    const students: AttendanceEligibleStudent[] = rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const userObj = (parsed.user as Record<string, unknown> | undefined) || {};
      return {
        id: r.id,
        userId: r.userId || (userObj.id as string) || r.id,
        instituteId: r.instituteId || '',
        departmentId: r.departmentId || '',
        rollNo: r.rollNo,
        registrationNo: r.registrationNo,
        semester: r.semester,
        shift: r.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        session: r.session,
        user: {
          id: (userObj.id as string) || r.userId || r.id,
          name: (userObj.name as string) || r.name,
          email: (userObj.email as string) || r.email || '',
          phone: (userObj.phone as string | null) ?? r.phone,
          avatarUrl: (userObj.avatarUrl as string | null) ?? r.avatarUrl,
        },
      };
    });

    return {
      subject: subjectRow || { id: subjectId, name: '', code: '', semester: resolvedSem },
      semester: resolvedSem,
      shift: resolvedShift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
      students,
      totalEligible: students.length,
    };
  },

  async getTeacherAttendanceHistory(params?: {
    subjectId?: string;
    type?: string;
    semester?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    sessions: AttendanceSessionHistoryItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const db = await getOfflineDb();
    const where: string[] = ['s.deletedAt IS NULL'];
    const sqlParams: (string | number)[] = [];

    if (params?.subjectId) {
      where.push('s.subjectId = ?');
      sqlParams.push(params.subjectId);
    }
    if (params?.type && params.type !== 'ALL') {
      where.push('s.type = ?');
      sqlParams.push(params.type);
    }
    if (params?.semester) {
      where.push('s.semester = ?');
      sqlParams.push(params.semester);
    }
    if (params?.startDate) {
      where.push('s.date >= ?');
      sqlParams.push(params.startDate);
    }
    if (params?.endDate) {
      where.push('s.date <= ?');
      sqlParams.push(params.endDate);
    }

    const countRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM attendance_sessions s WHERE ${where.join(' AND ')}`,
      sqlParams
    );
    const total = countRow?.cnt ?? 0;
    const page = params?.page || 1;
    const limit = params?.limit || 15;
    const offset = (page - 1) * limit;

    const rows = await db.getAllAsync<{
      id: string;
      subjectId: string;
      semester: number;
      shift: string;
      type: string;
      date: string;
      remarks: string | null;
      rawJson: string;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT s.*, sub.name AS subjName, sub.code AS subjCode
       FROM attendance_sessions s
       LEFT JOIN subjects sub ON sub.id = s.subjectId AND sub.deletedAt IS NULL
       WHERE ${where.join(' AND ')}
       ORDER BY s.date DESC, s.updatedAt DESC
       LIMIT ? OFFSET ?`,
      [...sqlParams, limit, offset]
    );

    const sessions: AttendanceSessionHistoryItem[] = [];
    for (const r of rows) {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const recStats = await db.getFirstAsync<{ total: number; present: number }>(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present
         FROM attendance_records WHERE sessionId = ? AND deletedAt IS NULL`,
        [r.id]
      );
      const totalStudents = recStats?.total ?? 0;
      const presentCount = recStats?.present ?? 0;

      sessions.push({
        id: r.id,
        date: r.date,
        type: r.type === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY',
        semester: r.semester,
        shift: r.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        status: (parsed.status as 'FINALIZED' | 'PENDING') || 'FINALIZED',
        remarks: r.remarks,
        createdAt: (parsed.createdAt as string) || r.date,
        presentCount,
        totalCount: totalStudents,
        subject: {
          id: r.subjectId,
          name: r.subjName || ((parsed.subject as Record<string, unknown> | undefined)?.name as string) || '',
          code: r.subjCode || ((parsed.subject as Record<string, unknown> | undefined)?.code as string) || '',
          semester: r.semester,
        },
        _count: {
          records: totalStudents,
        },
      });
    }

    return {
      sessions,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getSessionDetails(sessionId: string): Promise<AttendanceSessionDetailData | null> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{
      id: string;
      subjectId: string;
      semester: number;
      shift: string;
      type: string;
      date: string;
      remarks: string | null;
      rawJson: string;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT s.*, sub.name AS subjName, sub.code AS subjCode
       FROM attendance_sessions s
       LEFT JOIN subjects sub ON sub.id = s.subjectId AND sub.deletedAt IS NULL
       WHERE s.id = ? AND s.deletedAt IS NULL`,
      [sessionId]
    );
    if (!row) return null;

    const recordRows = await db.getAllAsync<{
      id: string;
      studentId: string;
      status: string;
      remarks: string | null;
      stuName: string | null;
      rollNo: string | null;
      registrationNo: string | null;
      stuSem: number | null;
      stuShift: string | null;
      stuEmail: string | null;
      stuPhone: string | null;
      stuUserId: string | null;
    }>(
      `SELECT r.id, r.studentId, r.status, r.remarks,
              st.name AS stuName, st.rollNo, st.registrationNo,
              st.semester AS stuSem, st.shift AS stuShift,
              st.email AS stuEmail, st.phone AS stuPhone, st.userId AS stuUserId
       FROM attendance_records r
       LEFT JOIN students st ON st.id = r.studentId AND st.deletedAt IS NULL
       WHERE r.sessionId = ? AND r.deletedAt IS NULL
       ORDER BY st.rollNo ASC`,
      [sessionId]
    );

    const parsed = safeJsonParse<Record<string, unknown>>(row.rawJson, {});
    const presentCount = recordRows.filter((x) => x.status === 'PRESENT').length;
    const absentCount = recordRows.length - presentCount;

    return {
      session: {
        id: row.id,
        date: row.date,
        type: row.type === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY',
        semester: row.semester,
        shift: row.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        status: (parsed.status as string) || 'FINALIZED',
        remarks: row.remarks,
        createdAt: (parsed.createdAt as string) || row.date,
        subject: {
          id: row.subjectId,
          name: row.subjName || '',
          code: row.subjCode || '',
          semester: row.semester,
        },
        records: recordRows.map((rec) => ({
          id: rec.id,
          status: rec.status === 'ABSENT' ? 'ABSENT' : 'PRESENT',
          remarks: rec.remarks,
          student: {
            id: rec.studentId,
            rollNo: rec.rollNo || '',
            registrationNo: rec.registrationNo,
            semester: rec.stuSem ?? row.semester,
            shift: rec.stuShift || row.shift,
            user: {
              id: rec.stuUserId || rec.studentId,
              name: rec.stuName || 'Student',
              email: rec.stuEmail || '',
              phone: rec.stuPhone,
            },
          },
        })),
      },
      summary: {
        total: recordRows.length,
        presentCount,
        absentCount,
        attendanceRate:
          recordRows.length > 0 ? Math.round((presentCount / recordRows.length) * 100) : 0,
      },
    };
  },

  async getTeacherAttendanceStats(): Promise<TeacherAttendanceStatsData> {
    const db = await getOfflineDb();
    const subjects = await db.getAllAsync<{ id: string; name: string; code: string; semester: number }>(
      'SELECT id, name, code, semester FROM subjects WHERE deletedAt IS NULL ORDER BY semester ASC, code ASC'
    );

    const resultSubjects: TeacherAttendanceStatsData['subjects'] = [];
    for (const sub of subjects) {
      const sessCounts = await db.getFirstAsync<{
        total: number;
        theory: number;
        practical: number;
      }>(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN type = 'THEORY' THEN 1 ELSE 0 END) AS theory,
                SUM(CASE WHEN type = 'PRACTICAL' THEN 1 ELSE 0 END) AS practical
         FROM attendance_sessions WHERE subjectId = ? AND deletedAt IS NULL`,
        [sub.id]
      );
      const totalSessionsHeld = sessCounts?.total ?? 0;
      if (totalSessionsHeld === 0) continue;

      const recCounts = await db.getFirstAsync<{ total: number; present: number }>(
        `SELECT COUNT(*) AS total, SUM(CASE WHEN r.status = 'PRESENT' THEN 1 ELSE 0 END) AS present
         FROM attendance_records r
         INNER JOIN attendance_sessions s ON s.id = r.sessionId AND s.deletedAt IS NULL
         WHERE s.subjectId = ? AND r.deletedAt IS NULL`,
        [sub.id]
      );
      const totalRec = recCounts?.total ?? 0;
      const presentRec = recCounts?.present ?? 0;

      resultSubjects.push({
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode: sub.code,
        semester: sub.semester,
        totalSessionsHeld,
        theorySessionsHeld: sessCounts?.theory ?? 0,
        practicalSessionsHeld: sessCounts?.practical ?? 0,
        averageAttendanceRate: totalRec > 0 ? Math.round((presentRec / totalRec) * 100) : 0,
      });
    }

    return {
      scope: {
        instituteId: '',
        departmentId: '',
        shift: 'FIRST_SHIFT',
      },
      subjects: resultSubjects,
    };
  },

  async getTeacherResults(params?: {
    semester?: number;
    subjectId?: string;
    status?: string;
    examType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    results: TeacherResultListItem[];
    meta: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const db = await getOfflineDb();
    const where: string[] = ['e.deletedAt IS NULL'];
    const sqlParams: (string | number)[] = [];

    if (params?.semester) {
      where.push('e.semester = ?');
      sqlParams.push(params.semester);
    }
    if (params?.subjectId) {
      where.push('e.subjectId = ?');
      sqlParams.push(params.subjectId);
    }
    if (params?.status && params.status !== 'ALL') {
      where.push('e.status = ?');
      sqlParams.push(params.status);
    }
    if (params?.examType && params.examType !== 'ALL') {
      where.push('e.examType = ?');
      sqlParams.push(params.examType);
    }
    if (params?.search?.trim()) {
      const q = `%${params.search.trim().toLowerCase()}%`;
      where.push(`(LOWER(e.name) LIKE ? OR LOWER(COALESCE(sub.name, '')) LIKE ? OR LOWER(COALESCE(sub.code, '')) LIKE ?)`);
      sqlParams.push(q, q, q);
    }

    const countRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM exams e LEFT JOIN subjects sub ON sub.id = e.subjectId AND sub.deletedAt IS NULL WHERE ${where.join(' AND ')}`,
      sqlParams
    );
    const total = countRow?.cnt ?? 0;
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const offset = (page - 1) * limit;

    const rows = await db.getAllAsync<{
      id: string;
      subjectId: string;
      name: string;
      examType: string;
      semester: number;
      shift: string;
      session: string | null;
      totalMarks: number;
      passMarks: number;
      status: string;
      publishedAt: string | null;
      rawJson: string;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT e.*, sub.name AS subjName, sub.code AS subjCode
       FROM exams e
       LEFT JOIN subjects sub ON sub.id = e.subjectId AND sub.deletedAt IS NULL
       WHERE ${where.join(' AND ')}
       ORDER BY e.updatedAt DESC, e.name ASC
       LIMIT ? OFFSET ?`,
      [...sqlParams, limit, offset]
    );

    const results: TeacherResultListItem[] = [];
    for (const r of rows) {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const markStats = await db.getFirstAsync<{ cnt: number; avgMarks: number | null; passed: number }>(
        `SELECT COUNT(*) AS cnt, AVG(obtainedMarks) AS avgMarks, SUM(CASE WHEN isPassed = 1 THEN 1 ELSE 0 END) AS passed
         FROM student_marks WHERE examId = ? AND deletedAt IS NULL`,
        [r.id]
      );
      const entered = markStats?.cnt ?? 0;
      results.push({
        ...(parsed as unknown as TeacherResultListItem),
        id: r.id,
        name: r.name,
        examType: r.examType as TeacherResultListItem['examType'],
        semester: r.semester,
        shift: r.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        session: r.session || '',
        totalMarks: r.totalMarks,
        passMarks: r.passMarks,
        status: r.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        publishedAt: r.publishedAt,
        subject: {
          id: r.subjectId,
          name: r.subjName || ((parsed.subject as Record<string, unknown> | undefined)?.name as string) || '',
          code: r.subjCode || ((parsed.subject as Record<string, unknown> | undefined)?.code as string) || '',
        },
        stats:
          entered > 0
            ? {
                marksEnteredCount: entered,
                averageMarks: markStats?.avgMarks != null ? Number(markStats.avgMarks.toFixed(1)) : 0,
                passRate: Math.round(((markStats?.passed ?? 0) / entered) * 100),
              }
            : (parsed.stats as TeacherResultListItem['stats']),
      });
    }

    return {
      results,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getTeacherResultDetails(examId: string): Promise<TeacherResultDetailData | null> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{
      id: string;
      subjectId: string;
      name: string;
      examType: string;
      semester: number;
      shift: string;
      session: string | null;
      totalMarks: number;
      passMarks: number;
      status: string;
      publishedAt: string | null;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT e.*, sub.name AS subjName, sub.code AS subjCode
       FROM exams e
       LEFT JOIN subjects sub ON sub.id = e.subjectId AND sub.deletedAt IS NULL
       WHERE e.id = ? AND e.deletedAt IS NULL`,
      [examId]
    );
    if (!row) return null;

    const markRows = await db.getAllAsync<{
      id: string;
      studentId: string;
      obtainedMarks: number;
      grade: string | null;
      gradePoint: number | null;
      percentage: number | null;
      isPassed: number;
      remarks: string | null;
      updatedAt: string | null;
      stuName: string | null;
      rollNo: string | null;
      registrationNo: string | null;
      stuUserId: string | null;
      stuSem: number | null;
      stuShift: string | null;
      stuSession: string | null;
    }>(
      `SELECT m.*, st.name AS stuName, st.rollNo, st.registrationNo,
              st.userId AS stuUserId, st.semester AS stuSem, st.shift AS stuShift, st.session AS stuSession
       FROM student_marks m
       LEFT JOIN students st ON st.id = m.studentId AND st.deletedAt IS NULL
       WHERE m.examId = ? AND m.deletedAt IS NULL
       ORDER BY st.rollNo ASC`,
      [examId]
    );

    const totalEntered = markRows.length;

    return {
      exam: {
        id: row.id,
        name: row.name,
        examType: row.examType as TeacherResultDetailData['exam']['examType'],
        semester: row.semester,
        shift: row.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        session: row.session || '',
        totalMarks: row.totalMarks,
        passMarks: row.passMarks,
        status: row.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT',
        publishedAt: row.publishedAt,
        subject: {
          id: row.subjectId,
          name: row.subjName || '',
          code: row.subjCode || '',
        },
        department: { id: '', name: '', code: '' },
        institute: { id: '', name: '', code: '' },
      },
      stats: {
        totalEligibleStudents: totalEntered,
        marksEnteredCount: totalEntered,
        pendingMarksCount: 0,
      },
      students: markRows.map((m) => ({
        studentId: m.studentId,
        userId: m.stuUserId || m.studentId,
        name: m.stuName || 'Student',
        rollNo: m.rollNo || '',
        registrationNo: m.registrationNo,
        semester: m.stuSem ?? row.semester,
        shift: m.stuShift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
        session: m.stuSession,
        marksEntry: {
          id: m.id,
          obtainedMarks: m.obtainedMarks,
          totalMarks: row.totalMarks,
          percentage:
            m.percentage ??
            (row.totalMarks > 0 ? Number(((m.obtainedMarks / row.totalMarks) * 100).toFixed(1)) : 0),
          grade: m.grade || 'N/A',
          gradePoint: m.gradePoint ?? 0,
          remarks: m.remarks,
          status: m.isPassed === 1 ? 'PASSED' : 'FAILED',
          updatedAt: m.updatedAt || new Date().toISOString(),
        },
      })),
    };
  },

  async getMarksSubjects(
    semester?: number,
    search?: string
  ): Promise<{ data: MarksSubjectItem[]; total: number }> {
    const subjects = await this.getSubjects(undefined, semester);
    const q = search?.trim().toLowerCase();
    const filtered = q
      ? subjects.filter(
          (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
        )
      : subjects;

    return {
      data: filtered.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        semester: s.semester,
        credit: typeof s.credit === 'number' ? s.credit : Number(s.credit) || undefined,
      })),
      total: filtered.length,
    };
  },

  async getMarksStudents(params: {
    semester: number;
    shift?: string;
    search?: string;
  }): Promise<{ students: MarksStudentItem[]; total: number }> {
    const db = await getOfflineDb();
    const where: string[] = ['deletedAt IS NULL', 'semester = ?'];
    const sqlParams: (string | number)[] = [params.semester];

    const resolvedShift = normalizeShift(params.shift);
    if (resolvedShift) {
      where.push('shift = ?');
      sqlParams.push(resolvedShift);
    }
    if (params.search?.trim()) {
      const q = `%${params.search.trim().toLowerCase()}%`;
      where.push(`(LOWER(name) LIKE ? OR LOWER(rollNo) LIKE ?)`);
      sqlParams.push(q, q);
    }

    const rows = await db.getAllAsync<{
      id: string;
      rollNo: string;
      registrationNo: string | null;
      name: string;
      semester: number;
      shift: string;
      session: string | null;
      email: string | null;
      phone: string | null;
    }>(`SELECT * FROM students WHERE ${where.join(' AND ')} ORDER BY rollNo ASC`, sqlParams);

    const students: MarksStudentItem[] = rows.map((r) => ({
      studentId: r.id,
      rollNo: r.rollNo,
      registrationNo: r.registrationNo,
      name: r.name,
      semester: r.semester,
      shift: r.shift === 'SECOND_SHIFT' ? 'SECOND_SHIFT' : 'FIRST_SHIFT',
      session: r.session ?? undefined,
    }));

    return { students, total: students.length };
  },

  async getStudentAttendanceStats(studentId: string): Promise<StudentAttendanceStatsData> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<{
      status: string;
      type: string;
      subjectId: string;
      subjName: string | null;
      subjCode: string | null;
      semester: number;
      credit: number | null;
    }>(
      `SELECT r.status, s.type, s.subjectId, sub.name AS subjName, sub.code AS subjCode, s.semester, sub.credit
       FROM attendance_records r
       INNER JOIN attendance_sessions s ON s.id = r.sessionId AND s.deletedAt IS NULL
       LEFT JOIN subjects sub ON sub.id = s.subjectId AND sub.deletedAt IS NULL
       WHERE r.studentId = ? AND r.deletedAt IS NULL`,
      [studentId]
    );

    const bySubject = new Map<string, StudentSubjectAttendanceItem>();
    let totalClasses = 0;
    let totalPresent = 0;
    let totalAbsent = 0;

    for (const row of rows) {
      totalClasses += 1;
      const isPresent = row.status === 'PRESENT';
      if (isPresent) totalPresent += 1;
      else totalAbsent += 1;

      let item = bySubject.get(row.subjectId);
      if (!item) {
        item = {
          subjectId: row.subjectId,
          subjectName: row.subjName || 'Subject',
          subjectCode: row.subjCode || '',
          semester: row.semester,
          credit: row.credit ?? 0,
          totalClassesHeld: 0,
          presentClasses: 0,
          absentClasses: 0,
          attendancePercentage: 0,
          breakdown: {
            theory: { classesHeld: 0, present: 0, absent: 0, percentage: 0 },
            practical: { classesHeld: 0, present: 0, absent: 0, percentage: 0 },
          },
        };
        bySubject.set(row.subjectId, item);
      }

      item.totalClassesHeld += 1;
      if (isPresent) item.presentClasses += 1;
      else item.absentClasses += 1;
      item.attendancePercentage = Math.round((item.presentClasses / item.totalClassesHeld) * 100);

      const target = row.type === 'PRACTICAL' ? item.breakdown.practical : item.breakdown.theory;
      target.classesHeld += 1;
      if (isPresent) target.present += 1;
      else target.absent += 1;
      target.percentage = Math.round((target.present / target.classesHeld) * 100);
    }

    const overallPct = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;

    return {
      summary: {
        totalClassesHeld: totalClasses,
        totalPresent,
        totalAbsent,
        attendancePercentage: overallPct,
        overallPercentage: overallPct,
      },
      overallPercentage: overallPct,
      subjects: Array.from(bySubject.values()),
    };
  },

  async getStudentAttendanceHistory(
    studentId: string,
    params?: QueryStudentAttendanceParams
  ): Promise<StudentAttendanceHistoryResponse> {
    const db = await getOfflineDb();
    const where: string[] = ['r.studentId = ?', 'r.deletedAt IS NULL', 's.deletedAt IS NULL'];
    const sqlParams: (string | number)[] = [studentId];

    if (params?.subjectId) {
      where.push('s.subjectId = ?');
      sqlParams.push(params.subjectId);
    }
    if (params?.type && params.type !== 'ALL') {
      where.push('s.type = ?');
      sqlParams.push(params.type);
    }
    if (params?.startDate) {
      where.push('s.date >= ?');
      sqlParams.push(params.startDate);
    }
    if (params?.endDate) {
      where.push('s.date <= ?');
      sqlParams.push(params.endDate);
    }

    const countRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt
       FROM attendance_records r
       INNER JOIN attendance_sessions s ON s.id = r.sessionId
       WHERE ${where.join(' AND ')}`,
      sqlParams
    );
    const total = countRow?.cnt ?? 0;
    const page = params?.page || 1;
    const limit = params?.limit || 15;
    const offset = (page - 1) * limit;

    const rows = await db.getAllAsync<{
      id: string;
      status: string;
      remarks: string | null;
      updatedAt: string | null;
      sessionId: string;
      date: string;
      type: string;
      semester: number;
      shift: string;
      subjectId: string;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT r.id, r.status, r.remarks, r.updatedAt, s.id AS sessionId, s.date, s.type, s.semester, s.shift, s.subjectId,
              sub.name AS subjName, sub.code AS subjCode
       FROM attendance_records r
       INNER JOIN attendance_sessions s ON s.id = r.sessionId
       LEFT JOIN subjects sub ON sub.id = s.subjectId AND sub.deletedAt IS NULL
       WHERE ${where.join(' AND ')}
       ORDER BY s.date DESC
       LIMIT ? OFFSET ?`,
      [...sqlParams, limit, offset]
    );

    const data: StudentAttendanceHistoryItem[] = rows.map((r) => ({
      id: r.id,
      status: (r.status as StudentAttendanceHistoryItem['status']) || 'PRESENT',
      remarks: r.remarks,
      createdAt: r.updatedAt || r.date,
      session: {
        id: r.sessionId,
        date: r.date,
        type: r.type === 'PRACTICAL' ? 'PRACTICAL' : 'THEORY',
        semester: r.semester,
        shift: r.shift,
        subject: {
          id: r.subjectId,
          name: r.subjName || 'Subject',
          code: r.subjCode || '',
        },
      },
    }));

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  },

  async getStudentResults(
    studentId: string,
    params?: QueryStudentResultsParams
  ): Promise<StudentResultsResponse> {
    const db = await getOfflineDb();
    const where: string[] = [
      'm.studentId = ?',
      'm.deletedAt IS NULL',
      'e.deletedAt IS NULL',
      "e.status = 'PUBLISHED'",
    ];
    const sqlParams: (string | number)[] = [studentId];

    if (params?.semester != null) {
      where.push('e.semester = ?');
      sqlParams.push(params.semester);
    }
    if (params?.subjectId) {
      where.push('e.subjectId = ?');
      sqlParams.push(params.subjectId);
    }
    if (params?.examType && params.examType !== 'ALL') {
      where.push('e.examType = ?');
      sqlParams.push(params.examType);
    }

    const rows = await db.getAllAsync<{
      markId: string;
      examId: string;
      obtainedMarks: number;
      percentage: number | null;
      grade: string | null;
      gradePoint: number | null;
      isPassed: number;
      remarks: string | null;
      examName: string;
      examType: string;
      semester: number;
      shift: string;
      session: string | null;
      totalMarks: number;
      publishedAt: string | null;
      subjectId: string;
      subjName: string | null;
      subjCode: string | null;
    }>(
      `SELECT m.id AS markId, m.examId, m.obtainedMarks, m.percentage, m.grade, m.gradePoint, m.isPassed, m.remarks,
              e.name AS examName, e.examType, e.semester, e.shift, e.session, e.totalMarks, e.publishedAt, e.subjectId,
              sub.name AS subjName, sub.code AS subjCode
       FROM student_marks m
       INNER JOIN exams e ON e.id = m.examId
       LEFT JOIN subjects sub ON sub.id = e.subjectId AND sub.deletedAt IS NULL
       WHERE ${where.join(' AND ')}
       ORDER BY e.publishedAt DESC, e.name ASC`,
      sqlParams
    );

    let passedCount = 0;
    let failedCount = 0;
    let gpSum = 0;

    const results: StudentPublishedResultItem[] = rows.map((r) => {
      if (r.isPassed === 1) passedCount += 1;
      else failedCount += 1;
      gpSum += r.gradePoint ?? 0;

      return {
        markId: r.markId,
        examId: r.examId,
        examName: r.examName,
        examType: r.examType,
        subject: {
          id: r.subjectId,
          name: r.subjName || 'Subject',
          code: r.subjCode || '',
        },
        semester: r.semester,
        shift: r.shift,
        session: r.session,
        totalMarks: r.totalMarks,
        obtainedMarks: r.obtainedMarks,
        percentage: r.percentage ?? (r.totalMarks > 0 ? Number(((r.obtainedMarks / r.totalMarks) * 100).toFixed(1)) : 0),
        grade: r.grade || 'N/A',
        gradePoint: r.gradePoint ?? 0,
        remarks: r.remarks,
        publishedAt: r.publishedAt,
      };
    });

    const totalSubjects = results.length;
    const gpa = totalSubjects > 0 ? Number((gpSum / totalSubjects).toFixed(2)) : 0;

    const stuRow = await db.getFirstAsync<{
      id: string;
      name: string;
      rollNo: string;
      registrationNo: string | null;
      semester: number;
      shift: string;
      session: string | null;
    }>('SELECT id, name, rollNo, registrationNo, semester, shift, session FROM students WHERE id = ?', [
      studentId,
    ]);

    return {
      student: {
        id: stuRow?.id || studentId,
        name: stuRow?.name || '',
        rollNo: stuRow?.rollNo || '',
        registrationNo: stuRow?.registrationNo || '',
        semester: stuRow?.semester || 1,
        shift: stuRow?.shift || 'FIRST_SHIFT',
        session: stuRow?.session,
      },
      stats: {
        totalSubjects,
        passedCount,
        failedCount,
        gpa,
      },
      results,
    };
  },

  async getStudentResultDetails(
    studentId: string,
    examId: string
  ): Promise<StudentExamDetailData | null> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{
      markId: string;
      examId: string;
      obtainedMarks: number;
      percentage: number | null;
      grade: string | null;
      gradePoint: number | null;
      isPassed: number;
      remarks: string | null;
      examName: string;
      examType: string;
      semester: number;
      shift: string;
      session: string | null;
      totalMarks: number;
      passMarks: number;
      publishedAt: string | null;
      subjectId: string;
      subjName: string | null;
      subjCode: string | null;
      subjCredit: number | null;
    }>(
      `SELECT m.id AS markId, m.examId, m.obtainedMarks, m.percentage, m.grade, m.gradePoint, m.isPassed, m.remarks,
              e.name AS examName, e.examType, e.semester, e.shift, e.session, e.totalMarks, e.passMarks, e.publishedAt, e.subjectId,
              sub.name AS subjName, sub.code AS subjCode, sub.credit AS subjCredit
       FROM student_marks m
       INNER JOIN exams e ON e.id = m.examId
       LEFT JOIN subjects sub ON sub.id = e.subjectId AND sub.deletedAt IS NULL
       WHERE m.studentId = ? AND m.examId = ? AND m.deletedAt IS NULL AND e.deletedAt IS NULL`,
      [studentId, examId]
    );
    if (!row) return null;

    return {
      markId: row.markId,
      examId: row.examId,
      examName: row.examName,
      examType: row.examType,
      subject: {
        id: row.subjectId,
        name: row.subjName || 'Subject',
        code: row.subjCode || '',
      },
      semester: row.semester,
      shift: row.shift,
      session: row.session,
      totalMarks: row.totalMarks,
      obtainedMarks: row.obtainedMarks,
      percentage: row.percentage ?? (row.totalMarks > 0 ? Number(((row.obtainedMarks / row.totalMarks) * 100).toFixed(1)) : 0),
      grade: row.grade || 'N/A',
      gradePoint: row.gradePoint ?? 0,
      remarks: row.remarks,
      publishedAt: row.publishedAt,
    };
  },

  async getUserProfile(): Promise<UserProfile | null> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{ rawJson: string }>(
      'SELECT rawJson FROM user_profile ORDER BY updatedAt DESC LIMIT 1'
    );
    if (!row) return null;
    return safeJsonParse<UserProfile | null>(row.rawJson, null);
  },

  async getDiaryEntries(filters?: {
    subjectId?: string;
    semester?: number;
    shift?: string;
  }): Promise<{ entries: ClassDiaryEntry[]; total: number }> {
    const db = await getOfflineDb();
    const where: string[] = ['d.deletedAt IS NULL'];
    const params: (string | number)[] = [];

    if (filters?.subjectId) {
      where.push('d.subjectId = ?');
      params.push(filters.subjectId);
    }
    if (filters?.semester != null && filters.semester > 0) {
      where.push('d.semester = ?');
      params.push(filters.semester);
    }
    if (filters?.shift) {
      const normalized = normalizeShift(filters.shift);
      if (normalized) {
        where.push('d.shift = ?');
        params.push(normalized);
      }
    }

    const rows = await db.getAllAsync<{
      id: string;
      subjectId: string | null;
      subjectName: string | null;
      subjectCode: string | null;
      semester: number | null;
      shift: string | null;
      date: string | null;
      topicsTaught: string | null;
      hasExam: number;
      examDate: string | null;
      rawJson: string;
      subName: string | null;
      subCode: string | null;
    }>(
      `SELECT d.*, sub.name AS subName, sub.code AS subCode
       FROM diary_entries d
       LEFT JOIN subjects sub ON sub.id = d.subjectId AND sub.deletedAt IS NULL
       WHERE ${where.join(' AND ')}
       ORDER BY d.date DESC, d.updatedAt DESC`,
      params
    );

    const entries: ClassDiaryEntry[] = rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const sName = r.subName || r.subjectName || ((parsed.subject as Record<string, unknown> | undefined)?.name as string) || 'Subject';
      const sCode = r.subCode || r.subjectCode || ((parsed.subject as Record<string, unknown> | undefined)?.code as string) || 'SUB';
      const subId = r.subjectId || '';
      const entryDate = r.date || (parsed.entryDate as string) || '';
      const topics = r.topicsTaught || (parsed.topicsCovered as string) || '';
      const hasExam = r.hasExam === 1 || Boolean(parsed.hasExam) || Boolean(parsed.hasExamAnnouncement);
      return {
        ...(parsed as unknown as ClassDiaryEntry),
        id: r.id,
        logId: r.id,
        subjectId: subId,
        subjectName: sName,
        subjectCode: sCode,
        subject: { id: subId, name: sName, code: sCode },
        semester: r.semester ?? 1,
        shift: r.shift || 'FIRST_SHIFT',
        date: entryDate,
        entryDate,
        topicsTaught: topics,
        topicsCovered: topics,
        hasExam,
        hasExamAnnouncement: hasExam,
        examDate: r.examDate || (parsed.examDate as string | undefined),
      };
    });

    return { entries, total: entries.length };
  },

  async getUpcomingReminders(): Promise<ExamReminderItem[]> {
    const db = await getOfflineDb();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diaryRows = await db.getAllAsync<{
      id: string;
      subjectName: string | null;
      subjectCode: string | null;
      semester: number | null;
      examDate: string | null;
      rawJson: string;
      subName: string | null;
      subCode: string | null;
    }>(
      `SELECT d.id, d.subjectName, d.subjectCode, d.semester, d.examDate, d.rawJson,
              sub.name AS subName, sub.code AS subCode
       FROM diary_entries d
       LEFT JOIN subjects sub ON sub.id = d.subjectId AND sub.deletedAt IS NULL
       WHERE d.deletedAt IS NULL AND d.hasExam = 1 AND d.examDate IS NOT NULL`
    );

    const reminders: ExamReminderItem[] = [];
    for (const r of diaryRows) {
      if (!r.examDate) continue;
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const examDt = new Date(r.examDate);
      if (Number.isNaN(examDt.getTime())) continue;
      examDt.setHours(0, 0, 0, 0);
      const diffDays = Math.round((examDt.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays < -1) continue;

      reminders.push({
        id: `diary_${r.id}`,
        source: 'DIARY',
        subjectName: r.subName || r.subjectName || 'Subject',
        subjectCode: r.subCode || r.subjectCode || '',
        semester: r.semester ?? undefined,
        examTitle: (parsed.examTitle as string) || 'Class Test / Exam',
        examType: (parsed.examType as string) || 'CLASS_TEST',
        examDate: r.examDate,
        syllabus: (parsed.examSyllabus as string) || (parsed.syllabus as string) || undefined,
        notesUrl: (parsed.classNoteUrl as string) || (parsed.notesUrl as string) || undefined,
        teacherName: (parsed.teacherName as string) || undefined,
        daysRemaining: Math.max(0, diffDays),
        isUrgent: diffDays <= 2,
        status: diffDays === 0 ? 'TODAY' : diffDays > 0 ? 'UPCOMING' : 'PAST',
      });
    }

    reminders.sort((a, b) => a.daysRemaining - b.daysRemaining);
    return reminders;
  },

  async getNotifications(unreadOnly = false): Promise<{ items: AcademicNotification[]; unreadCount: number }> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<{
      id: string;
      recipientUserId: string | null;
      type: string | null;
      title: string | null;
      message: string | null;
      isRead: number;
      readAt: string | null;
      createdAt: string | null;
      rawJson: string;
    }>(
      `SELECT * FROM notifications ${unreadOnly ? 'WHERE isRead = 0' : ''} ORDER BY createdAt DESC`
    );

    const unreadRow = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE isRead = 0'
    );

    const items: AcademicNotification[] = rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      return {
        ...(parsed as unknown as AcademicNotification),
        id: r.id,
        recipientUserId: r.recipientUserId || '',
        senderName: (parsed.senderName as string) || 'System',
        senderRole: (parsed.senderRole as string) || 'SYSTEM',
        type: (r.type as AcademicNotification['type']) || 'SYSTEM_NOTICE',
        title: r.title || '',
        message: r.message || '',
        route: (parsed.route as string) || '',
        isRead: r.isRead === 1,
        readAt: r.readAt,
        createdAt: r.createdAt || new Date().toISOString(),
      };
    });

    return { items, unreadCount: unreadRow?.cnt ?? 0 };
  },

  async getUnreadNotificationCount(): Promise<number> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM notifications WHERE isRead = 0'
    );
    return row?.cnt ?? 0;
  },

  async getProbidhans(): Promise<Probidhan[]> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<{
      id: string;
      name: string | null;
      version: number | null;
      isActive: number;
      semesterWeightsJson: string | null;
      updatedAt: string | null;
      rawJson: string;
    }>('SELECT * FROM probidhans WHERE deletedAt IS NULL');

    const list: Probidhan[] = rows.map((r) => {
      const parsed = safeJsonParse<Record<string, unknown>>(r.rawJson, {});
      const weights = safeJsonParse<Record<string, number>>(r.semesterWeightsJson || '{}', {});
      return {
        id: r.id,
        name: r.name || 'Probidhan',
        isActive: r.isActive === 1,
        version: r.version ?? 1,
        semesterWeights: weights,
        createdAt: (parsed.createdAt as string) || r.updatedAt || '',
        updatedAt: r.updatedAt || '',
      };
    });

    return sortProbidhansLatestFirst(list);
  },

  async getStudentCgpaResults(studentId: string): Promise<StudentSemesterResultRecord[]> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<{
      id: string;
      studentId: string | null;
      departmentId: string | null;
      probidhanId: string | null;
      semester: number | null;
      gpa: number | null;
      isReferred: number;
    }>('SELECT * FROM student_results WHERE studentId = ? ORDER BY semester ASC', [studentId]);

    return rows.map((r) => ({
      id: r.id,
      studentId: r.studentId || studentId,
      departmentId: r.departmentId || '',
      probidhanId: r.probidhanId || '',
      semester: r.semester ?? 1,
      gpa: r.gpa ?? 0,
      isReferred: r.isReferred === 1,
    }));
  },

  async getStudentPerformance(
    studentId: string,
    params?: { simulated8thGpa?: number; probidhanId?: string }
  ): Promise<StudentPerformanceResponse> {
    const probidhans = await this.getProbidhans();
    const results = await this.getStudentCgpaResults(studentId);
    const profile = await this.getUserProfile();
    const stuProfile = profile?.studentProfile;

    const selectedProbidhanId =
      params?.probidhanId ||
      results[0]?.probidhanId ||
      probidhans[0]?.id ||
      '';
    const probidhan =
      probidhans.find((p) => p.id === selectedProbidhanId) ||
      probidhans[0] || {
        id: selectedProbidhanId,
        name: 'Probidhan 2022',
        isActive: true,
        version: 1,
        semesterWeights: { '1': 5, '2': 5, '3': 5, '4': 10, '5': 15, '6': 20, '7': 25, '8': 15 },
        createdAt: '',
        updatedAt: '',
      };

    const weights = probidhan.semesterWeights || {};
    const gpaMap: Record<number, number> = {};
    const breakdown: CgpaBreakdownItem[] = [];
    let totalSubmittedWeight = 0;

    for (const r of results) {
      gpaMap[r.semester] = r.gpa;
      const w = Number(weights[String(r.semester)] ?? 0);
      totalSubmittedWeight += w;
      breakdown.push({
        semester: r.semester,
        gpa: r.gpa,
        weight: w,
        weightedPoints: Math.round(((r.gpa * w) / 100) * 1000) / 1000,
        isReferred: r.isReferred,
        isSimulated: false,
      });
    }

    const actualCgpa = calculateWeightedCgpaFromWeights(gpaMap, weights);
    const has8th = gpaMap[8] != null;
    const simulated8th = params?.simulated8thGpa;
    let projectedCgpa = actualCgpa;
    let projected8thGpaUsed = gpaMap[8] ?? 0;
    let is8thSemesterSimulated = false;
    let totalProjectedWeight = totalSubmittedWeight;

    if (!has8th && simulated8th != null) {
      const projMap = { ...gpaMap, 8: simulated8th };
      projectedCgpa = calculateWeightedCgpaFromWeights(projMap, weights);
      projected8thGpaUsed = simulated8th;
      is8thSemesterSimulated = true;
      const w8 = Number(weights['8'] ?? 0);
      totalProjectedWeight += w8;
      breakdown.push({
        semester: 8,
        gpa: simulated8th,
        weight: w8,
        weightedPoints: Math.round(((simulated8th * w8) / 100) * 1000) / 1000,
        isReferred: false,
        isSimulated: true,
      });
    }

    const sortedResults = [...results].sort((a, b) => a.semester - b.semester);
    let trend = 'stable';
    let gpaChangeFromPrevious: number | null = null;
    if (sortedResults.length >= 2) {
      const last = sortedResults[sortedResults.length - 1].gpa;
      const prev = sortedResults[sortedResults.length - 2].gpa;
      gpaChangeFromPrevious = Math.round((last - prev) * 100) / 100;
      trend = gpaChangeFromPrevious > 0 ? 'improving' : gpaChangeFromPrevious < 0 ? 'declining' : 'stable';
    }

    const highest = sortedResults.length
      ? sortedResults.reduce((max, r) => (r.gpa > max.gpa ? r : max), sortedResults[0])
      : null;
    const lowest = sortedResults.length
      ? sortedResults.reduce((min, r) => (r.gpa < min.gpa ? r : min), sortedResults[0])
      : null;
    const referredSemesters = sortedResults.filter((r) => r.isReferred).map((r) => r.semester);

    return {
      message: 'Offline CGPA performance',
      student: {
        id: studentId,
        name: profile?.name || '',
        rollNo: stuProfile?.rollNo || '',
        registrationNo: stuProfile?.registrationNo || '',
        department: stuProfile?.department?.name || '',
        semester: stuProfile?.semester || 1,
      },
      probidhan: {
        id: probidhan.id,
        name: probidhan.name,
        version: probidhan.version,
      },
      results: sortedResults,
      actualCgpa,
      projectedCgpa,
      projected8thGpaUsed,
      is8thSemesterSimulated,
      totalSubmittedWeight,
      totalProjectedWeight,
      breakdown: breakdown.sort((a, b) => a.semester - b.semester),
      analytics: {
        totalCompletedSemesters: sortedResults.length,
        trend,
        gpaChangeFromPrevious,
        highestSemester: highest ? { semester: highest.semester, gpa: highest.gpa } : null,
        lowestSemester: lowest ? { semester: lowest.semester, gpa: lowest.gpa } : null,
        referredSummary: {
          hasReferred: referredSemesters.length > 0,
          totalReferred: referredSemesters.length,
          referredSemesters,
        },
      },
    };
  },

  async getDepartments(instituteId?: string): Promise<Department[]> {
    const db = await getOfflineDb();
    const where = ['deletedAt IS NULL'];
    const params: string[] = [];
    if (instituteId) {
      where.push('instituteId = ?');
      params.push(instituteId);
    }
    const rows = await db.getAllAsync<{ rawJson: string }>(
      `SELECT rawJson FROM departments WHERE ${where.join(' AND ')} ORDER BY name ASC`,
      params
    );
    return rows
      .map((r) => safeJsonParse<Department | null>(r.rawJson, null))
      .filter((d): d is Department => Boolean(d));
  },

  async getInstitutes(): Promise<Institute[]> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<{ rawJson: string }>(
      'SELECT rawJson FROM institutes WHERE deletedAt IS NULL ORDER BY name ASC'
    );
    return rows
      .map((r) => safeJsonParse<Institute | null>(r.rawJson, null))
      .filter((i): i is Institute => Boolean(i));
  },

  async getTeacherOverview(): Promise<TeacherDashboardOverviewData> {
    const db = await getOfflineDb();
    const profile = await this.getUserProfile();
    const tp = profile?.teacherProfile;

    const stuCountRow = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM students WHERE deletedAt IS NULL'
    );
    const subjCountRow = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) AS cnt FROM subjects WHERE deletedAt IS NULL'
    );
    const draftExamsRow = await db.getFirstAsync<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM exams WHERE deletedAt IS NULL AND status = 'DRAFT'"
    );

    return {
      profile: {
        id: tp?.id || profile?.id || '',
        userId: profile?.id || '',
        name: profile?.name || 'Teacher',
        email: profile?.email || '',
        phone: profile?.phone,
        avatarUrl: profile?.avatarUrl,
        designation: tp?.designation,
        qualification: tp?.qualification,
        bio: tp?.bio,
        approvalStatus: (tp?.approvalStatus as 'PENDING' | 'APPROVED' | 'REJECTED') || 'APPROVED',
        shift: tp?.shift || 'FIRST_SHIFT',
        institute: tp?.institute || null,
        department: tp?.department || null,
      },
      scope: {
        instituteId: tp?.institute?.id || '',
        instituteName: tp?.institute?.name,
        departmentId: tp?.department?.id || '',
        departmentName: tp?.department?.name,
        shift: tp?.shift || 'FIRST_SHIFT',
      },
      overview: {
        totalStudents: stuCountRow?.cnt ?? 0,
        assignedClasses: subjCountRow?.cnt ?? 0,
        todaysClasses: [],
        upcomingClasses: [],
        pendingAssignmentEvaluations: draftExamsRow?.cnt ?? 0,
        pendingTasks: {
          pendingEvaluations: draftExamsRow?.cnt ?? 0,
          pendingAttendanceCount: 0,
          hasPendingProfileApproval: tp?.approvalStatus === 'PENDING',
        },
      },
    };
  },

  async getStudentOverview(
    studentId: string,
    semester?: number
  ): Promise<StudentDashboardOverviewData> {
    const db = await getOfflineDb();
    const profile = await this.getUserProfile();
    const sp = profile?.studentProfile;
    const stuRow = await db.getFirstAsync<{
      id: string;
      name: string;
      rollNo: string;
      registrationNo: string | null;
      semester: number;
      shift: string;
      session: string | null;
      email: string | null;
      phone: string | null;
      avatarUrl: string | null;
    }>('SELECT * FROM students WHERE id = ? AND deletedAt IS NULL', [studentId]);

    const currentSemester = semester || stuRow?.semester || sp?.semester || 1;
    const attStats = await this.getStudentAttendanceStats(studentId);
    const attHist = await this.getStudentAttendanceHistory(studentId, { limit: 5, page: 1 });
    const resData = await this.getStudentResults(studentId, { semester: currentSemester });
    const subjects = await this.getSubjects(sp?.department?.id, currentSemester);

    return {
      student: {
        id: studentId,
        userId: profile?.id,
        name: stuRow?.name || profile?.name || 'Student',
        email: stuRow?.email || profile?.email,
        phone: stuRow?.phone || profile?.phone || undefined,
        avatarUrl: stuRow?.avatarUrl || profile?.avatarUrl,
        rollNo: stuRow?.rollNo || sp?.rollNo || '',
        registrationNo: stuRow?.registrationNo || sp?.registrationNo || '',
        semester: currentSemester,
        shift: stuRow?.shift || sp?.shift || 'FIRST_SHIFT',
        session: stuRow?.session || sp?.session,
        department: sp?.department
          ? {
              id: sp.department.id,
              name: sp.department.name,
              code: sp.department.code || '',
            }
          : null,
        institute: sp?.institute || null,
      },
      currentSemester,
      availableSemesters: [1, 2, 3, 4, 5, 6, 7, 8],
      metrics: {
        attendance: {
          totalClassesHeld: attStats.summary?.totalClassesHeld ?? 0,
          totalPresent: attStats.summary?.totalPresent ?? 0,
          totalAbsent: attStats.summary?.totalAbsent ?? 0,
          attendancePercentage: attStats.summary?.attendancePercentage ?? attStats.overallPercentage ?? 0,
        },
        academics: {
          totalEnrolledSubjects: subjects.length,
          publishedResultsCount: resData.results.length,
          passedCount: resData.stats?.passedCount ?? 0,
          failedCount: resData.stats?.failedCount ?? 0,
          gpa: resData.stats?.gpa ?? 0,
        },
      },
      enrolledSubjects: subjects.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        credit: Number(s.credit) || 0,
      })),
      recentResults: resData.results.slice(0, 5).map((r) => ({
        markId: r.markId,
        examId: r.examId,
        examName: r.examName,
        examType: r.examType,
        subject: r.subject,
        grade: r.grade,
        gradePoint: r.gradePoint,
        obtainedMarks: r.obtainedMarks,
        totalMarks: r.totalMarks,
        publishedAt: r.publishedAt || '',
      })),
      recentAttendance: attHist.data.slice(0, 5).map((a) => ({
        id: a.id,
        status: a.status,
        date: a.session.date,
        sessionType: a.session.type,
        subject: a.session.subject,
      })),
    };
  },

  async getAttendanceRegister(
    subjectId: string,
    semester?: number
  ): Promise<AttendanceRegisterData> {
    const db = await getOfflineDb();
    const profile = await this.getUserProfile();
    const subjRow = await db.getFirstAsync<{ id: string; name: string; code: string; semester: number }>(
      'SELECT id, name, code, semester FROM subjects WHERE id = ? AND deletedAt IS NULL',
      [subjectId]
    );
    const resolvedSem = semester || subjRow?.semester || 1;

    const sessionRows = await db.getAllAsync<{ id: string; date: string; type: string; shift: string }>(
      `SELECT id, date, type, shift FROM attendance_sessions
       WHERE subjectId = ? AND semester = ? AND deletedAt IS NULL
       ORDER BY date ASC`,
      [subjectId, resolvedSem]
    );

    const sessions: AttendanceRegisterSession[] = sessionRows.map((s) => ({
      id: s.id,
      dateStr: s.date,
      type: s.type,
    }));

    const studentRows = await db.getAllAsync<{ id: string; rollNo: string; name: string }>(
      `SELECT id, rollNo, name FROM students WHERE semester = ? AND deletedAt IS NULL ORDER BY rollNo ASC`,
      [resolvedSem]
    );

    const sessionIds = sessionRows.map((s) => s.id);
    const recordMap = new Map<string, Map<string, 'PRESENT' | 'ABSENT'>>();
    if (sessionIds.length > 0) {
      const placeholders = sessionIds.map(() => '?').join(', ');
      const recRows = await db.getAllAsync<{ sessionId: string; studentId: string; status: string }>(
        `SELECT sessionId, studentId, status FROM attendance_records
         WHERE sessionId IN (${placeholders}) AND deletedAt IS NULL`,
        sessionIds
      );
      for (const r of recRows) {
        if (!recordMap.has(r.studentId)) recordMap.set(r.studentId, new Map());
        recordMap.get(r.studentId)!.set(r.sessionId, r.status === 'PRESENT' ? 'PRESENT' : 'ABSENT');
      }
    }

    let rateSum = 0;
    const students: AttendanceRegisterStudent[] = studentRows.map((st) => {
      const stuMap = recordMap.get(st.id) || new Map<string, 'PRESENT' | 'ABSENT'>();
      const statuses: Record<string, 'PRESENT' | 'ABSENT'> = {};
      const attendanceMap: Record<string, 'P' | 'A' | 'L' | '-'> = {};
      let present = 0;
      let absent = 0;
      for (const sess of sessionRows) {
        const stStatus = stuMap.get(sess.id);
        if (stStatus) {
          statuses[sess.id] = stStatus;
          attendanceMap[sess.id] = stStatus === 'PRESENT' ? 'P' : 'A';
          if (stStatus === 'PRESENT') present += 1;
          else absent += 1;
        } else {
          attendanceMap[sess.id] = '-';
        }
      }
      const held = present + absent;
      const pct = held > 0 ? Math.round((present / held) * 100) : 0;
      rateSum += pct;
      return {
        studentId: st.id,
        rollNo: st.rollNo,
        name: st.name,
        statuses,
        attendanceMap,
        totalPresent: present,
        totalAbsent: absent,
        percentage: pct,
      };
    });

    return {
      instituteName: profile?.teacherProfile?.institute?.name || 'Institute',
      departmentName: profile?.teacherProfile?.department?.name || 'Department',
      subjectName: subjRow?.name || 'Subject',
      subjectCode: subjRow?.code || '',
      semester: resolvedSem,
      shift: profile?.teacherProfile?.shift || 'FIRST_SHIFT',
      teacherName: profile?.name || 'Teacher',
      totalHeld: sessions.length,
      sessions,
      dates: sessions.map((s) => s.dateStr),
      students,
      summary: {
        totalStudents: students.length,
        totalClassDays: sessions.length,
        averageAttendanceRate: students.length > 0 ? Math.round(rateSum / students.length) : 0,
      },
    };
  },

  async getMasterSubjectOverview(
    subjectId: string,
    semester?: number
  ): Promise<SubjectMasterOverviewData> {
    const db = await getOfflineDb();
    const reg = await this.getAttendanceRegister(subjectId, semester);
    const examRows = await db.getAllAsync<{ id: string; name: string; examType: string; totalMarks: number }>(
      `SELECT id, name, examType, totalMarks FROM exams WHERE subjectId = ? AND semester = ? AND deletedAt IS NULL`,
      [subjectId, reg.semester]
    );

    const exams = examRows.map((e) => ({
      examId: e.id,
      examName: e.name,
      examType: e.examType,
      totalMarks: e.totalMarks,
    }));

    const examIds = exams.map((e) => e.examId);
    const marksByStudent = new Map<string, Map<string, { obtainedMarks: number; percentage: number; grade: string }>>();
    if (examIds.length > 0) {
      const placeholders = examIds.map(() => '?').join(', ');
      const markRows = await db.getAllAsync<{
        examId: string;
        studentId: string;
        obtainedMarks: number;
        percentage: number | null;
        grade: string | null;
      }>(
        `SELECT examId, studentId, obtainedMarks, percentage, grade FROM student_marks
         WHERE examId IN (${placeholders}) AND deletedAt IS NULL`,
        examIds
      );
      for (const m of markRows) {
        if (!marksByStudent.has(m.studentId)) marksByStudent.set(m.studentId, new Map());
        marksByStudent.get(m.studentId)!.set(m.examId, {
          obtainedMarks: m.obtainedMarks,
          percentage: m.percentage ?? 0,
          grade: m.grade || 'N/A',
        });
      }
    }

    const totalMaxMarks = exams.reduce((s, e) => s + e.totalMarks, 0);
    let marksPctSum = 0;

    const students = reg.students.map((st, idx) => {
      const stuMarksMap = marksByStudent.get(st.studentId) || new Map();
      const examMarks: Record<string, { obtainedMarks: number; percentage: number; grade: string }> = {};
      let totalObtained = 0;
      for (const ex of exams) {
        const mk = stuMarksMap.get(ex.examId);
        if (mk) {
          examMarks[ex.examId] = mk;
          totalObtained += mk.obtainedMarks;
        }
      }
      const overallPct = totalMaxMarks > 0 ? Math.round((totalObtained / totalMaxMarks) * 100) : 0;
      marksPctSum += overallPct;
      return {
        sl: idx + 1,
        studentId: st.studentId,
        rollNo: st.rollNo,
        studentName: st.name,
        theoryClassesHeld: reg.totalHeld || 0,
        theoryPresent: st.totalPresent,
        theoryAbsent: st.totalAbsent,
        theoryAttdPct: st.percentage,
        practicalClassesHeld: 0,
        practicalPresent: 0,
        practicalAbsent: 0,
        practicalAttdPct: 0,
        totalClassesHeld: reg.totalHeld || 0,
        totalPresent: st.totalPresent,
        totalAbsent: st.totalAbsent,
        attendancePercentage: st.percentage,
        examMarks,
        totalMarksObtained: totalObtained,
        totalMaxMarks,
        overallPercentage: overallPct,
        overallGrade: overallPct >= 80 ? 'A+' : overallPct >= 70 ? 'A' : overallPct >= 60 ? 'B' : overallPct >= 50 ? 'C' : overallPct >= 40 ? 'D' : 'F',
        overallGradePoint: overallPct >= 80 ? 4.0 : overallPct >= 40 ? 2.5 : 0,
        remarks: '',
      };
    });

    return {
      instituteName: reg.instituteName,
      departmentName: reg.departmentName,
      semester: reg.semester,
      shift: reg.shift,
      subjectName: reg.subjectName,
      subjectCode: reg.subjectCode,
      teacherName: reg.teacherName || 'Teacher',
      theoryClassesHeld: reg.totalHeld || 0,
      practicalClassesHeld: 0,
      totalClassesHeld: reg.totalHeld || 0,
      classAvgAttendance: reg.summary?.averageAttendanceRate || 0,
      classAvgMarksPct: students.length > 0 ? Math.round(marksPctSum / students.length) : 0,
      exams,
      students,
    };
  },
};
