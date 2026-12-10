import { apiClient, API_BASE_URL } from './apiClient';
import { secureStorage } from './secureStorage';
import { localReadRepo } from '../offline/readRepo';
import { optimisticWrites } from '../offline/optimisticWrites';
import { syncApplyRepo } from '../offline/syncRepo';
import { syncEngine } from '../offline/syncEngine';
import { useSyncStore } from '../store/syncStore';
import {
  TeacherDashboardOverviewData,
  TeacherStudentItem,
  TeacherSubject,
  EligibleAttendanceResponse,
  CreateAttendanceSessionPayload,
  AttendanceSessionHistoryItem,
  AttendanceSessionDetailData,
  TeacherAttendanceStatsData,
  PreEnrollStudentsPayload,
  SubmitResultPayload,
  BulkSubmitResultsPayload,
  QueryResultsParams,
  TeacherResultListItem,
  TeacherResultDetailData,
  UpdateSingleMarkPayload,
  MarksSubjectItem,
  MarksStudentItem,
  PasteJsonPayload,
  ResultGuideData,
  QueryTeacherStudentsParams,
} from '../types';

export const teacherService = {
  /**
   * GET /api/v1/dashboard/teacher/overview (Offline-first with SQLite fallback)
   */
  async getOverview(): Promise<TeacherDashboardOverviewData> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getTeacherOverview();
    }
    try {
      const res = await apiClient.get<TeacherDashboardOverviewData>(
        '/dashboard/teacher/overview'
      );
      return res.data!;
    } catch {
      return localReadRepo.getTeacherOverview();
    }
  },

  /**
   * GET /api/v1/dashboard/teacher/students (Offline-first via SQLite)
   */
  async getStudents(params?: QueryTeacherStudentsParams): Promise<{
    data: TeacherStudentItem[];
    meta?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (hasLocal || !isOnline) {
      return localReadRepo.getStudents(params);
    }

    const query = new URLSearchParams();
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.search) query.set('search', params.search.trim());
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    try {
      const res = await apiClient.get<unknown>(`/dashboard/teacher/students${qs}`);
      const raw = res.data as Record<string, unknown> | unknown[];
      if (Array.isArray(raw)) {
        for (const st of raw as Array<Record<string, unknown>>) {
          await syncApplyRepo.upsertStudent(st);
        }
        return {
          data: raw as TeacherStudentItem[],
          meta: (res.meta as { total: number; page: number; limit: number; totalPages: number } | undefined) || {
            total: raw.length,
            page: 1,
            limit: raw.length,
            totalPages: 1,
          },
        };
      }
      if (raw && typeof raw === 'object') {
        const items = (raw as { data?: TeacherStudentItem[] }).data || [];
        for (const st of items as unknown as Array<Record<string, unknown>>) {
          await syncApplyRepo.upsertStudent(st);
        }
        const meta = (raw as { meta?: { total: number; page: number; limit: number; totalPages: number } }).meta;
        return {
          data: Array.isArray(items) ? items : [],
          meta,
        };
      }
      return { data: [] };
    } catch {
      return localReadRepo.getStudents(params);
    }
  },

  /**
   * GET /api/v1/subjects?departmentId=X&semester=Y&limit=100 (Offline-first via SQLite)
   */
  async getSubjects(departmentId: string, semester?: number): Promise<TeacherSubject[]> {
    const localSubjects = await localReadRepo.getSubjects(departmentId || undefined, semester);
    const isOnline = useSyncStore.getState().isOnline;
    if (localSubjects.length > 0 || !isOnline) {
      return localSubjects;
    }

    const query = new URLSearchParams();
    if (departmentId) query.set('departmentId', departmentId);
    if (semester) query.set('semester', semester.toString());
    query.set('limit', '100');

    try {
      const res = await apiClient.get<{ data?: TeacherSubject[]; subjects?: TeacherSubject[] }>(
        `/subjects?${query.toString()}`
      );

      let list: TeacherSubject[] = [];
      if (Array.isArray(res.data)) list = res.data;
      else if (res.data && Array.isArray(res.data.data)) list = res.data.data;
      else if (res.data && Array.isArray(res.data.subjects)) list = res.data.subjects;

      for (const s of list as unknown as Array<Record<string, unknown>>) {
        await syncApplyRepo.upsertSubject(s);
      }
      return list;
    } catch {
      return localSubjects;
    }
  },

  /**
   * GET /api/v1/dashboard/teacher/attendance/students (Offline-first via SQLite)
   */
  async getEligibleAttendanceStudents(
    subjectId: string,
    semester?: number,
    shift?: string
  ): Promise<EligibleAttendanceResponse> {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(subjectId);
    if (!subjectId || !isUuid) {
      return {
        subject: { id: subjectId, name: '', code: '', semester: semester || 1 },
        semester: semester || 1,
        shift: 'FIRST_SHIFT',
        students: [],
        totalEligible: 0,
      };
    }

    const localEligible = await localReadRepo.getEligibleAttendanceStudents(subjectId, semester, shift);
    const isOnline = useSyncStore.getState().isOnline;
    if (localEligible.students.length > 0 || !isOnline) {
      return localEligible;
    }

    const query = new URLSearchParams();
    query.set('subjectId', subjectId);
    if (semester) query.set('semester', semester.toString());
    if (shift) {
      const normalizedShift =
        shift === 'FIRST' ? 'FIRST_SHIFT' : shift === 'SECOND' ? 'SECOND_SHIFT' : shift;
      query.set('shift', normalizedShift);
    }

    try {
      const res = await apiClient.get<EligibleAttendanceResponse>(
        `/dashboard/teacher/attendance/students?${query.toString()}`
      );
      if (res.data?.students) {
        for (const st of res.data.students as unknown as Array<Record<string, unknown>>) {
          await syncApplyRepo.upsertStudent(st);
        }
      }
      return res.data!;
    } catch {
      return localEligible;
    }
  },

  async createAttendanceSession(
    payload: CreateAttendanceSessionPayload
  ): Promise<AttendanceSessionHistoryItem> {
    const { session } = await optimisticWrites.markAttendance(payload);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return session;
  },

  async getAttendanceHistory(params?: {
    subjectId?: string;
    type?: string;
    semester?: number;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    sessions: AttendanceSessionHistoryItem[];
    meta?: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (hasLocal || !isOnline) {
      return localReadRepo.getTeacherAttendanceHistory(params);
    }

    const query = new URLSearchParams();
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.type && params.type !== 'ALL') query.set('type', params.type);
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    try {
      const res = await apiClient.get<{
        sessions: AttendanceSessionHistoryItem[];
        meta?: { total: number; page: number; limit: number; totalPages: number };
      }>(`/dashboard/teacher/attendance/sessions${qs}`);

      if (Array.isArray(res.data)) {
        return { sessions: res.data };
      }
      return res.data || { sessions: [] };
    } catch {
      return localReadRepo.getTeacherAttendanceHistory(params);
    }
  },

  async updateAttendanceSession(
    sessionId: string,
    payload: {
      remarks?: string;
      records: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT'; remarks?: string }>;
    }
  ): Promise<AttendanceSessionDetailData> {
    const existing = await localReadRepo.getSessionDetails(sessionId);
    await optimisticWrites.markAttendance({
      sessionId,
      subjectId: existing?.session.subject.id || '',
      semester: existing?.session.semester || 1,
      shift: existing?.session.shift || 'FIRST_SHIFT',
      type: existing?.session.type || 'THEORY',
      date: existing?.session.date || new Date().toISOString().split('T')[0],
      remarks: payload.remarks,
      records: payload.records,
    });
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return (await localReadRepo.getSessionDetails(sessionId))!;
  },

  async getSessionDetails(sessionId: string): Promise<AttendanceSessionDetailData> {
    const local = await localReadRepo.getSessionDetails(sessionId);
    if (local || !useSyncStore.getState().isOnline) {
      return (
        local || {
          session: {
            id: sessionId,
            date: '',
            type: 'THEORY',
            semester: 1,
            shift: 'FIRST_SHIFT',
            status: 'FINALIZED',
            createdAt: '',
            subject: { id: '', name: '', code: '', semester: 1 },
            records: [],
          },
          summary: { total: 0, presentCount: 0, absentCount: 0, attendanceRate: 0 },
        }
      );
    }
    const res = await apiClient.get<AttendanceSessionDetailData>(
      `/dashboard/teacher/attendance/sessions/${sessionId}`
    );
    return res.data!;
  },

  async getAttendanceStats(): Promise<TeacherAttendanceStatsData> {
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (hasLocal || !isOnline) {
      return localReadRepo.getTeacherAttendanceStats();
    }
    try {
      const res = await apiClient.get<TeacherAttendanceStatsData>(
        '/dashboard/teacher/attendance/stats'
      );
      return res.data!;
    } catch {
      return localReadRepo.getTeacherAttendanceStats();
    }
  },

  async preEnrollStudents(payload: PreEnrollStudentsPayload): Promise<{
    enrolledCount: number;
    skippedCount: number;
    message?: string;
  }> {
    const profile = await localReadRepo.getUserProfile();
    const tp = profile?.teacherProfile;
    const res = await optimisticWrites.preEnrollStudents({
      ...payload,
      shift: tp?.shift || undefined,
      departmentId: tp?.department?.id,
      instituteId: tp?.institute?.id,
    });
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return {
      enrolledCount: res.enrolledCount,
      skippedCount: res.skippedCount,
      message: `Enrolled ${res.enrolledCount} student(s) locally`,
    };
  },

  async submitResult(payload: SubmitResultPayload): Promise<unknown> {
    const result = await optimisticWrites.createExamAndSaveMarks(payload);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return result;
  },

  async bulkSubmitResults(payload: BulkSubmitResultsPayload): Promise<unknown> {
    const results = [];
    for (const item of payload.results) {
      results.push(await optimisticWrites.createExamAndSaveMarks(item));
    }
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return results;
  },

  async importResultsFromExcel(formData: FormData): Promise<unknown> {
    const res = await apiClient.post<unknown>('/dashboard/teacher/results/import-excel', formData);
    return res.data;
  },

  async getResults(params?: QueryResultsParams): Promise<{
    results: TeacherResultListItem[];
    meta?: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (hasLocal || !isOnline) {
      return localReadRepo.getTeacherResults(params);
    }

    const query = new URLSearchParams();
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.session) query.set('session', params.session);
    if (params?.shift) query.set('shift', params.shift);
    if (params?.status) query.set('status', params.status);
    if (params?.examType) query.set('examType', params.examType);
    if (params?.search) query.set('search', params.search);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<unknown>(`/dashboard/teacher/results${qs}`);

    const normalizeResultItem = (item: Record<string, unknown>): TeacherResultListItem => {
      const base = item as unknown as TeacherResultListItem & {
        examName?: string;
        title?: string;
        _count?: { marks?: number; entries?: number; results?: number; students?: number };
        marks?: Array<{ obtainedMarks?: number; isPassed?: boolean }>;
        stats?: Record<string, unknown>;
      };
      const rawStats = (base.stats || {}) as Record<string, unknown>;
      const marksArr = Array.isArray(base.marks) ? base.marks : null;
      const totalMarksNum = Number(base.totalMarks) || 100;
      const passMarksNum = Number(base.passMarks) || Math.round(totalMarksNum * 0.4);

      const enteredCount =
        (rawStats.marksEnteredCount as number | undefined) ??
        (rawStats.enteredCount as number | undefined) ??
        (rawStats.submittedCount as number | undefined) ??
        base._count?.marks ??
        base._count?.entries ??
        base._count?.results ??
        (marksArr ? marksArr.length : undefined);

      const eligibleCount =
        (rawStats.totalEligibleStudents as number | undefined) ??
        (rawStats.totalStudents as number | undefined) ??
        (rawStats.eligibleCount as number | undefined) ??
        base._count?.students;

      let avgMarks =
        (rawStats.averageMarks as number | undefined) ??
        (rawStats.avgMarks as number | undefined) ??
        (rawStats.average as number | undefined);
      if (avgMarks === undefined && marksArr && marksArr.length > 0) {
        const sum = marksArr.reduce((acc, m) => acc + (Number(m.obtainedMarks) || 0), 0);
        avgMarks = Number((sum / marksArr.length).toFixed(1));
      }

      let passRate =
        (rawStats.passRate as number | undefined) ??
        (rawStats.passPercentage as number | undefined);
      if (passRate === undefined && marksArr && marksArr.length > 0) {
        const passed = marksArr.filter(
          (m) => m.isPassed ?? (Number(m.obtainedMarks) || 0) >= passMarksNum
        ).length;
        passRate = Math.round((passed / marksArr.length) * 100);
      }

      const hasAnyStats =
        enteredCount !== undefined ||
        eligibleCount !== undefined ||
        avgMarks !== undefined ||
        passRate !== undefined;

      return {
        ...base,
        name: base.name || base.examName || base.title || 'Assessment',
        stats: hasAnyStats
          ? {
              totalEligibleStudents: eligibleCount,
              marksEnteredCount: enteredCount,
              averageMarks: avgMarks,
              passRate,
            }
          : undefined,
      };
    };

    const raw = res.data as Record<string, unknown> | unknown[];
    if (Array.isArray(raw)) {
      return {
        results: raw.map((r) => normalizeResultItem(r as Record<string, unknown>)),
      };
    }
    if (raw && typeof raw === 'object') {
      const items =
        (raw as { results?: unknown[]; data?: unknown[] }).results ||
        (raw as { data?: unknown[] }).data ||
        [];
      const meta = (raw as { meta?: { total: number; page: number; limit: number; totalPages: number } }).meta;
      return {
        results: Array.isArray(items)
          ? items.map((r) => normalizeResultItem(r as Record<string, unknown>))
          : [],
        meta,
      };
    }
    return { results: [] };
  },

  async getResultDetails(id: string): Promise<TeacherResultDetailData> {
    const local = await localReadRepo.getTeacherResultDetails(id);
    if (local || !useSyncStore.getState().isOnline) {
      return (
        local || {
          exam: {
            id,
            name: 'Assessment',
            examType: 'CLASS_TEST',
            semester: 1,
            shift: 'FIRST_SHIFT',
            session: '',
            totalMarks: 100,
            passMarks: 40,
            status: 'DRAFT',
            subject: { id: '', name: '', code: '' },
            department: { id: '', name: '', code: '' },
            institute: { id: '', name: '', code: '' },
          },
          stats: { totalEligibleStudents: 0, marksEnteredCount: 0, pendingMarksCount: 0 },
          students: [],
        }
      );
    }
    const res = await apiClient.get<TeacherResultDetailData>(`/dashboard/teacher/results/${id}`);
    return res.data!;
  },

  async updatePublicationStatus(id: string, status: 'PUBLISHED' | 'DRAFT'): Promise<unknown> {
    const res = await optimisticWrites.publishResult(id, status);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return res;
  },

  async updateSingleMark(
    resultId: string,
    studentId: string,
    payload: UpdateSingleMarkPayload
  ): Promise<unknown> {
    const res = await optimisticWrites.saveMarks(
      resultId,
      [{ studentId, obtainedMarks: payload.obtainedMarks, remarks: payload.remarks }],
      payload
    );
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return res;
  },

  async deleteResult(id: string): Promise<unknown> {
    const res = await optimisticWrites.deleteExam(id);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return res;
  },

  async getMarksSubjects(
    semester?: number,
    search?: string
  ): Promise<{ data: MarksSubjectItem[]; total: number }> {
    const local = await localReadRepo.getMarksSubjects(semester, search);
    const isOnline = useSyncStore.getState().isOnline;
    if (local.data.length > 0 || !isOnline) {
      return local;
    }

    const query = new URLSearchParams();
    if (semester != null && semester > 0) query.set('semester', semester.toString());
    if (search) query.set('search', search);
    const qs = query.toString();
    try {
      const res = await apiClient.get<MarksSubjectItem[] | { data?: MarksSubjectItem[]; total?: number }>(
        `/dashboard/teacher/marks/subjects${qs ? `?${qs}` : ''}`
      );
      const raw = res.data;
      if (Array.isArray(raw)) {
        return { data: raw, total: raw.length };
      }
      return {
        data: raw?.data || [],
        total: raw?.total || (raw?.data ? raw.data.length : 0),
      };
    } catch {
      return local;
    }
  },

  async getMarksStudents(params: {
    semester: number;
    session?: string;
    shift?: string;
    search?: string;
    subjectId?: string;
  }): Promise<{ students: MarksStudentItem[]; total: number }> {
    const local = await localReadRepo.getMarksStudents({
      semester: params.semester,
      shift: params.shift,
      search: params.search,
    });
    const isOnline = useSyncStore.getState().isOnline;
    if (local.students.length > 0 || !isOnline) {
      return local;
    }

    const query = new URLSearchParams();
    query.set('semester', params.semester.toString());
    if (params.session) query.set('session', params.session);
    if (params.shift) {
      const s =
        params.shift === 'FIRST_SHIFT'
          ? 'FIRST'
          : params.shift === 'SECOND_SHIFT'
          ? 'SECOND'
          : params.shift;
      query.set('shift', s);
    }
    if (params.search) query.set('search', params.search);
    if (
      params.subjectId &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.subjectId)
    ) {
      query.set('subjectId', params.subjectId);
    }

    const res = await apiClient.get<{
      students?: MarksStudentItem[];
      data?: MarksStudentItem[];
      total?: number;
    }>(`/dashboard/teacher/marks/students?${query.toString()}`);
    const raw = res.data;
    return {
      students: raw?.students || raw?.data || [],
      total: raw?.total || (raw?.students ? raw.students.length : 0),
    };
  },

  async pasteJsonResult(payload: PasteJsonPayload): Promise<unknown> {
    const res = await apiClient.post<unknown>('/dashboard/teacher/marks/paste-json', payload);
    return res.data;
  },

  async getResultGuide(): Promise<ResultGuideData> {
    const res = await apiClient.get<ResultGuideData>('/dashboard/teacher/marks/guide');
    return res.data!;
  },

  async getAttendanceRegisterPdfUrl(subjectId: string, semester?: number): Promise<string> {
    const token = await secureStorage.getAccessToken();
    const query = new URLSearchParams({ subjectId, token: token || '' });
    if (semester) query.set('semester', semester.toString());
    return `${API_BASE_URL}/dashboard/teacher/attendance/register/pdf?${query.toString()}`;
  },

  async getAttendanceRegisterExcelUrl(subjectId: string, semester?: number): Promise<string> {
    const token = await secureStorage.getAccessToken();
    const query = new URLSearchParams({ subjectId, token: token || '' });
    if (semester) query.set('semester', semester.toString());
    return `${API_BASE_URL}/dashboard/teacher/attendance/register/excel?${query.toString()}`;
  },

  async getSubjectMasterOverviewPdfUrl(subjectId: string, semester?: number): Promise<string> {
    const token = await secureStorage.getAccessToken();
    const query = new URLSearchParams({ subjectId, download: 'true', token: token || '' });
    if (semester) query.set('semester', semester.toString());
    return `${API_BASE_URL}/dashboard/teacher/marks/subject-overview/pdf?${query.toString()}`;
  },

  async getResultPdfUrl(resultId: string): Promise<string> {
    const token = await secureStorage.getAccessToken();
    const query = new URLSearchParams({ download: 'true', token: token || '' });
    return `${API_BASE_URL}/dashboard/teacher/results/${resultId}/pdf?${query.toString()}`;
  },

  async getResultExcelUrl(resultId: string): Promise<string> {
    const token = await secureStorage.getAccessToken();
    const query = new URLSearchParams({ token: token || '' });
    return `${API_BASE_URL}/dashboard/teacher/results/${resultId}/excel?${query.toString()}`;
  },
};
