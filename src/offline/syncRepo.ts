import * as Crypto from 'expo-crypto';
import { getOfflineDb } from './db';
import { OutboxMutationRecord, SyncChangesPayload, SyncMutationAction } from './types';

const LAST_SYNC_KEY = 'lastSyncTime';

function toIsoOrNull(val: unknown): string | null {
  if (typeof val === 'string' && val.trim()) return val;
  return null;
}

function toNum(val: unknown, fallback = 0): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function toStr(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : val != null ? String(val) : fallback;
}

export const syncMetadataRepo = {
  async getMeta(key: string): Promise<string | null> {
    const db = await getOfflineDb();
    const row = await db.getFirstAsync<{ value: string | null }>(
      'SELECT value FROM sync_metadata WHERE key = ?',
      [key]
    );
    return row?.value ?? null;
  },

  async setMeta(key: string, value: string | null): Promise<void> {
    const db = await getOfflineDb();
    await db.runAsync(
      'INSERT INTO sync_metadata (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      [key, value]
    );
  },

  async getLastSyncTime(): Promise<string | null> {
    return this.getMeta(LAST_SYNC_KEY);
  },

  async setLastSyncTime(serverTime: string): Promise<void> {
    return this.setMeta(LAST_SYNC_KEY, serverTime);
  },
};

interface RawOutboxRow {
  clientMutationId: string;
  action: string;
  payload: string;
  clientTimestamp: string;
  status: string;
  error: string | null;
  retryCount: number;
  createdAt: number;
}

function mapOutboxRow(row: RawOutboxRow): OutboxMutationRecord {
  let parsedPayload: Record<string, unknown> = {};
  try {
    parsedPayload = JSON.parse(row.payload) as Record<string, unknown>;
  } catch {
    parsedPayload = {};
  }
  return {
    clientMutationId: row.clientMutationId,
    action: row.action as SyncMutationAction,
    payload: parsedPayload,
    clientTimestamp: row.clientTimestamp,
    status: (row.status === 'FAILED' ? 'FAILED' : 'PENDING') as OutboxMutationRecord['status'],
    error: row.error,
    retryCount: row.retryCount ?? 0,
    createdAt: row.createdAt,
  };
}

export const outboxRepo = {
  async enqueue(
    action: SyncMutationAction,
    payload: Record<string, unknown>
  ): Promise<OutboxMutationRecord> {
    const db = await getOfflineDb();
    const clientMutationId = Crypto.randomUUID();
    const clientTimestamp = new Date().toISOString();
    const createdAt = Date.now();
    const payloadJson = JSON.stringify(payload);

    await db.runAsync(
      `INSERT INTO outbox (clientMutationId, action, payload, clientTimestamp, status, error, retryCount, createdAt)
       VALUES (?, ?, ?, ?, 'PENDING', NULL, 0, ?)`,
      [clientMutationId, action, payloadJson, clientTimestamp, createdAt]
    );

    return {
      clientMutationId,
      action,
      payload,
      clientTimestamp,
      status: 'PENDING',
      error: null,
      retryCount: 0,
      createdAt,
    };
  },

  async getPendingBatch(limit = 100): Promise<OutboxMutationRecord[]> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<RawOutboxRow>(
      `SELECT * FROM outbox WHERE status = 'PENDING' ORDER BY createdAt ASC, rowid ASC LIMIT ?`,
      [limit]
    );
    return rows.map(mapOutboxRow);
  },

  async getAllItems(): Promise<OutboxMutationRecord[]> {
    const db = await getOfflineDb();
    const rows = await db.getAllAsync<RawOutboxRow>(
      `SELECT * FROM outbox ORDER BY createdAt ASC, rowid ASC`
    );
    return rows.map(mapOutboxRow);
  },

  async getCounts(): Promise<{ pendingCount: number; failedCount: number }> {
    const db = await getOfflineDb();
    const pendingRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM outbox WHERE status = 'PENDING'`
    );
    const failedRow = await db.getFirstAsync<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM outbox WHERE status = 'FAILED'`
    );
    return {
      pendingCount: pendingRow?.cnt ?? 0,
      failedCount: failedRow?.cnt ?? 0,
    };
  },

  async removeByIds(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const db = await getOfflineDb();
    const placeholders = ids.map(() => '?').join(', ');
    await db.runAsync(`DELETE FROM outbox WHERE clientMutationId IN (${placeholders})`, ids);
  },

  async markFailed(clientMutationId: string, errorMessage: string): Promise<void> {
    const db = await getOfflineDb();
    await db.runAsync(
      `UPDATE outbox SET status = 'FAILED', error = ?, retryCount = retryCount + 1 WHERE clientMutationId = ?`,
      [errorMessage, clientMutationId]
    );
  },

  async retryItem(clientMutationId: string): Promise<void> {
    const db = await getOfflineDb();
    await db.runAsync(
      `UPDATE outbox SET status = 'PENDING', error = NULL WHERE clientMutationId = ?`,
      [clientMutationId]
    );
  },

  async retryAllFailed(): Promise<void> {
    const db = await getOfflineDb();
    await db.runAsync(`UPDATE outbox SET status = 'PENDING', error = NULL WHERE status = 'FAILED'`);
  },

  async discardItem(clientMutationId: string): Promise<void> {
    const db = await getOfflineDb();
    await db.runAsync(`DELETE FROM outbox WHERE clientMutationId = ?`, [clientMutationId]);
  },
};

export const syncApplyRepo = {
  async upsertSubject(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM subjects WHERE id = ?', [id]);
      return;
    }
    await db.runAsync(
      `INSERT INTO subjects (id, name, code, semester, credit, departmentId, instituteId, updatedAt, deletedAt, rawJson)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         code = excluded.code,
         semester = excluded.semester,
         credit = excluded.credit,
         departmentId = excluded.departmentId,
         instituteId = excluded.instituteId,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.name),
        toStr(rec.code),
        toNum(rec.semester, 1),
        toNum(rec.credit, 0),
        toIsoOrNull(rec.departmentId),
        toIsoOrNull(rec.instituteId),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertStudent(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM students WHERE id = ?', [id]);
      return;
    }
    const userObj = (rec.user as Record<string, unknown> | undefined) || {};
    const name = toStr(rec.name || userObj.name);
    const email = toIsoOrNull(rec.email ?? userObj.email);
    const phone = toIsoOrNull(rec.phone ?? userObj.phone);
    const avatarUrl = toIsoOrNull(rec.avatarUrl ?? userObj.avatarUrl);
    const status = toStr(rec.status || userObj.status, 'ACTIVE');

    await db.runAsync(
      `INSERT INTO students (
         id, userId, rollNo, registrationNo, name, email, phone, avatarUrl,
         semester, shift, session, departmentId, instituteId, status, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         userId = excluded.userId,
         rollNo = excluded.rollNo,
         registrationNo = excluded.registrationNo,
         name = excluded.name,
         email = excluded.email,
         phone = excluded.phone,
         avatarUrl = excluded.avatarUrl,
         semester = excluded.semester,
         shift = excluded.shift,
         session = excluded.session,
         departmentId = excluded.departmentId,
         instituteId = excluded.instituteId,
         status = excluded.status,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toIsoOrNull(rec.userId ?? userObj.id),
        toStr(rec.rollNo),
        toIsoOrNull(rec.registrationNo),
        name,
        email,
        phone,
        avatarUrl,
        toNum(rec.semester, 1),
        toStr(rec.shift, 'FIRST_SHIFT'),
        toIsoOrNull(rec.session),
        toIsoOrNull(rec.departmentId),
        toIsoOrNull(rec.instituteId),
        status,
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertAttendanceSession(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM attendance_sessions WHERE id = ?', [id]);
      return;
    }
    const subjectObj = rec.subject as Record<string, unknown> | undefined;
    const subjectId = toStr(rec.subjectId || subjectObj?.id);
    await db.runAsync(
      `INSERT INTO attendance_sessions (
         id, subjectId, teacherId, semester, shift, type, date, remarks, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         subjectId = excluded.subjectId,
         teacherId = excluded.teacherId,
         semester = excluded.semester,
         shift = excluded.shift,
         type = excluded.type,
         date = excluded.date,
         remarks = excluded.remarks,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        subjectId,
        toIsoOrNull(rec.teacherId),
        toNum(rec.semester, 1),
        toStr(rec.shift, 'FIRST_SHIFT'),
        toStr(rec.type, 'THEORY'),
        toStr(rec.date),
        toIsoOrNull(rec.remarks),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertAttendanceRecord(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM attendance_records WHERE id = ?', [id]);
      return;
    }
    await db.runAsync(
      `INSERT INTO attendance_records (
         id, sessionId, studentId, status, remarks, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         sessionId = excluded.sessionId,
         studentId = excluded.studentId,
         status = excluded.status,
         remarks = excluded.remarks,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.sessionId),
        toStr(rec.studentId),
        toStr(rec.status, 'PRESENT'),
        toIsoOrNull(rec.remarks),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertExam(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM exams WHERE id = ?', [id]);
      return;
    }
    const subjectObj = rec.subject as Record<string, unknown> | undefined;
    const subjectId = toStr(rec.subjectId || subjectObj?.id);
    const name = toStr(rec.name || rec.examName || rec.title, 'Assessment');
    await db.runAsync(
      `INSERT INTO exams (
         id, subjectId, name, examType, semester, shift, session,
         totalMarks, passMarks, status, publishedAt, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         subjectId = excluded.subjectId,
         name = excluded.name,
         examType = excluded.examType,
         semester = excluded.semester,
         shift = excluded.shift,
         session = excluded.session,
         totalMarks = excluded.totalMarks,
         passMarks = excluded.passMarks,
         status = excluded.status,
         publishedAt = excluded.publishedAt,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        subjectId,
        name,
        toStr(rec.examType, 'CLASS_TEST'),
        toNum(rec.semester, 1),
        toStr(rec.shift, 'FIRST_SHIFT'),
        toIsoOrNull(rec.session),
        toNum(rec.totalMarks, 100),
        toNum(rec.passMarks, 40),
        toStr(rec.status, 'DRAFT'),
        toIsoOrNull(rec.publishedAt),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertStudentMark(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id || rec.markId);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM student_marks WHERE id = ?', [id]);
      return;
    }
    await db.runAsync(
      `INSERT INTO student_marks (
         id, examId, studentId, obtainedMarks, grade, gradePoint, percentage, isPassed, remarks, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         examId = excluded.examId,
         studentId = excluded.studentId,
         obtainedMarks = excluded.obtainedMarks,
         grade = excluded.grade,
         gradePoint = excluded.gradePoint,
         percentage = excluded.percentage,
         isPassed = excluded.isPassed,
         remarks = excluded.remarks,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.examId),
        toStr(rec.studentId),
        toNum(rec.obtainedMarks, 0),
        toIsoOrNull(rec.grade),
        rec.gradePoint != null ? toNum(rec.gradePoint, 0) : null,
        rec.percentage != null ? toNum(rec.percentage, 0) : null,
        rec.isPassed === false || rec.isPassed === 0 ? 0 : 1,
        toIsoOrNull(rec.remarks),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertUserProfile(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    await db.runAsync(
      `INSERT INTO user_profile (id, role, updatedAt, rawJson)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         role = excluded.role,
         updatedAt = excluded.updatedAt,
         rawJson = excluded.rawJson`,
      [id, toStr(rec.role), toIsoOrNull(rec.updatedAt), JSON.stringify(rec)]
    );
  },

  async upsertDiaryEntry(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id || rec.logId);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM diary_entries WHERE id = ?', [id]);
      return;
    }
    const subjectObj = rec.subject as Record<string, unknown> | undefined;
    const subjectId = toStr(rec.subjectId || subjectObj?.id);
    const subjectName = toStr(rec.subjectName || subjectObj?.name);
    const subjectCode = toStr(rec.subjectCode || subjectObj?.code);
    const date = toStr(rec.date || rec.entryDate);
    const topicsTaught = toStr(rec.topicsTaught || rec.topicsCovered);
    const hasExam = rec.hasExam === true || rec.hasExam === 1 || rec.hasExamAnnouncement === true ? 1 : 0;

    await db.runAsync(
      `INSERT INTO diary_entries (
         id, subjectId, subjectName, subjectCode, semester, shift, departmentId, teacherId,
         date, topicsTaught, hasExam, examDate, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         subjectId = excluded.subjectId,
         subjectName = excluded.subjectName,
         subjectCode = excluded.subjectCode,
         semester = excluded.semester,
         shift = excluded.shift,
         departmentId = excluded.departmentId,
         teacherId = excluded.teacherId,
         date = excluded.date,
         topicsTaught = excluded.topicsTaught,
         hasExam = excluded.hasExam,
         examDate = excluded.examDate,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        subjectId || null,
        subjectName || null,
        subjectCode || null,
        toNum(rec.semester, 1),
        toStr(rec.shift, 'FIRST_SHIFT'),
        toIsoOrNull(rec.departmentId),
        toIsoOrNull(rec.teacherId),
        date || null,
        topicsTaught || null,
        hasExam,
        toIsoOrNull(rec.examDate),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertNotification(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const isRead = rec.isRead === true || rec.isRead === 1 ? 1 : 0;
    await db.runAsync(
      `INSERT INTO notifications (
         id, recipientUserId, type, title, message, isRead, readAt, createdAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         recipientUserId = excluded.recipientUserId,
         type = excluded.type,
         title = excluded.title,
         message = excluded.message,
         isRead = excluded.isRead,
         readAt = excluded.readAt,
         createdAt = excluded.createdAt,
         rawJson = excluded.rawJson`,
      [
        id,
        toIsoOrNull(rec.recipientUserId),
        toStr(rec.type, 'SYSTEM_NOTICE'),
        toStr(rec.title),
        toStr(rec.message),
        isRead,
        toIsoOrNull(rec.readAt),
        toIsoOrNull(rec.createdAt) || new Date().toISOString(),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertProbidhan(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM probidhans WHERE id = ?', [id]);
      return;
    }
    const weightsJson =
      typeof rec.semesterWeights === 'string'
        ? rec.semesterWeights
        : JSON.stringify(rec.semesterWeights || {});
    await db.runAsync(
      `INSERT INTO probidhans (
         id, name, version, isActive, semesterWeightsJson, updatedAt, deletedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         version = excluded.version,
         isActive = excluded.isActive,
         semesterWeightsJson = excluded.semesterWeightsJson,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.name),
        toNum(rec.version, 1),
        rec.isActive === false || rec.isActive === 0 ? 0 : 1,
        weightsJson,
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertStudentResult(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    const studentId = toStr(rec.studentId);
    const semester = toNum(rec.semester, 0);
    if (!id || !studentId || !semester) return;
    const isReferred = rec.isReferred === true || rec.isReferred === 1 ? 1 : 0;
    await db.runAsync(
      `INSERT INTO student_results (
         id, studentId, departmentId, probidhanId, semester, gpa, isReferred, updatedAt, rawJson
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(studentId, semester) DO UPDATE SET
         id = excluded.id,
         departmentId = excluded.departmentId,
         probidhanId = excluded.probidhanId,
         gpa = excluded.gpa,
         isReferred = excluded.isReferred,
         updatedAt = excluded.updatedAt,
         rawJson = excluded.rawJson`,
      [
        id,
        studentId,
        toIsoOrNull(rec.departmentId),
        toIsoOrNull(rec.probidhanId),
        semester,
        toNum(rec.gpa, 0),
        isReferred,
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertDepartment(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM departments WHERE id = ?', [id]);
      return;
    }
    await db.runAsync(
      `INSERT INTO departments (id, name, code, instituteId, updatedAt, deletedAt, rawJson)
       VALUES (?, ?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         code = excluded.code,
         instituteId = excluded.instituteId,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.name),
        toIsoOrNull(rec.code),
        toIsoOrNull(rec.instituteId),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async upsertInstitute(rec: Record<string, unknown>): Promise<void> {
    const db = await getOfflineDb();
    const id = toStr(rec.id);
    if (!id) return;
    const deletedAt = toIsoOrNull(rec.deletedAt);
    if (deletedAt) {
      await db.runAsync('DELETE FROM institutes WHERE id = ?', [id]);
      return;
    }
    await db.runAsync(
      `INSERT INTO institutes (id, name, code, updatedAt, deletedAt, rawJson)
       VALUES (?, ?, ?, ?, NULL, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         code = excluded.code,
         updatedAt = excluded.updatedAt,
         deletedAt = NULL,
         rawJson = excluded.rawJson`,
      [
        id,
        toStr(rec.name),
        toIsoOrNull(rec.code),
        toIsoOrNull(rec.updatedAt),
        JSON.stringify(rec),
      ]
    );
  },

  async applyPullChanges(changes: SyncChangesPayload, serverTime: string): Promise<void> {
    const db = await getOfflineDb();
    await db.withTransactionAsync(async () => {
      if (changes.profile) {
        await this.upsertUserProfile(changes.profile);
      }
      for (const s of changes.subjects || []) {
        await this.upsertSubject(s);
      }
      for (const st of changes.students || []) {
        await this.upsertStudent(st);
      }
      for (const sess of changes.attendanceSessions || []) {
        await this.upsertAttendanceSession(sess);
      }
      for (const rec of changes.attendanceRecords || []) {
        await this.upsertAttendanceRecord(rec);
      }
      for (const ex of changes.exams || []) {
        await this.upsertExam(ex);
      }
      for (const mk of changes.studentMarks || []) {
        await this.upsertStudentMark(mk);
      }
      for (const d of changes.probidhans || []) {
        await this.upsertProbidhan(d);
      }
      for (const sr of changes.studentResults || []) {
        await this.upsertStudentResult(sr);
      }
      for (const dept of changes.departments || []) {
        await this.upsertDepartment(dept);
      }
      for (const inst of changes.institutes || []) {
        await this.upsertInstitute(inst);
      }

      if (Array.isArray(changes.diaryEntries)) {
        for (const entry of changes.diaryEntries) {
          await this.upsertDiaryEntry(entry);
        }
        const serverDiaryIds = new Set(
          changes.diaryEntries.map((d) => toStr(d.id || d.logId)).filter(Boolean)
        );
        const outboxRows = await db.getAllAsync<{ payload: string }>(
          `SELECT payload FROM outbox WHERE action IN ('CREATE_DIARY_ENTRY', 'UPDATE_DIARY_ENTRY', 'DELETE_DIARY_ENTRY')`
        );
        const pendingDiaryIds = new Set<string>();
        for (const row of outboxRows) {
          try {
            const p = JSON.parse(row.payload) as Record<string, unknown>;
            const pid = toStr(p.id || p.diaryId || p.entryId);
            if (pid) pendingDiaryIds.add(pid);
          } catch {
            // ignore
          }
        }
        const localDiaryRows = await db.getAllAsync<{ id: string }>(
          'SELECT id FROM diary_entries WHERE deletedAt IS NULL'
        );
        for (const localRow of localDiaryRows) {
          if (!serverDiaryIds.has(localRow.id) && !pendingDiaryIds.has(localRow.id)) {
            await db.runAsync('DELETE FROM diary_entries WHERE id = ?', [localRow.id]);
          }
        }
      }

      if (Array.isArray(changes.notifications)) {
        for (const notif of changes.notifications) {
          await this.upsertNotification(notif);
        }
        const serverNotifIds = new Set(
          changes.notifications.map((n) => toStr(n.id)).filter(Boolean)
        );
        const outboxRows = await db.getAllAsync<{ payload: string }>(
          `SELECT payload FROM outbox WHERE action IN ('MARK_NOTIFICATION_READ', 'MARK_ALL_NOTIFICATIONS_READ', 'DELETE_NOTIFICATION')`
        );
        const pendingNotifIds = new Set<string>();
        for (const row of outboxRows) {
          try {
            const p = JSON.parse(row.payload) as Record<string, unknown>;
            const pid = toStr(p.id || p.notificationId);
            if (pid) pendingNotifIds.add(pid);
          } catch {
            // ignore
          }
        }
        const localNotifRows = await db.getAllAsync<{ id: string }>(
          'SELECT id FROM notifications'
        );
        for (const localRow of localNotifRows) {
          if (!serverNotifIds.has(localRow.id) && !pendingNotifIds.has(localRow.id)) {
            await db.runAsync('DELETE FROM notifications WHERE id = ?', [localRow.id]);
          }
        }
      }

      if (serverTime) {
        await syncMetadataRepo.setLastSyncTime(serverTime);
      }
    });
  },
};
