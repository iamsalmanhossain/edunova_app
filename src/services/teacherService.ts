import { apiClient, API_BASE_URL } from './apiClient';
import { secureStorage } from './secureStorage';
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
   * GET /api/v1/dashboard/teacher/overview
   */
  async getOverview(): Promise<TeacherDashboardOverviewData> {
    const res = await apiClient.get<TeacherDashboardOverviewData>(
      '/dashboard/teacher/overview'
    );
    return res.data!;
  },

  /**
   * GET /api/v1/dashboard/teacher/students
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
    const query = new URLSearchParams();
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.search) query.set('search', params.search.trim());
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<unknown>(`/dashboard/teacher/students${qs}`);

    const raw = res.data as Record<string, unknown> | unknown[];
    if (Array.isArray(raw)) {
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
      const meta = (raw as { meta?: { total: number; page: number; limit: number; totalPages: number } }).meta;
      return {
        data: Array.isArray(items) ? items : [],
        meta,
      };
    }
    return { data: [] };
  },

  /**
   * GET /api/v1/subjects?departmentId=X&semester=Y&limit=100
   */
  async getSubjects(departmentId: string, semester?: number): Promise<TeacherSubject[]> {
    const query = new URLSearchParams();
    if (departmentId) query.set('departmentId', departmentId);
    if (semester) query.set('semester', semester.toString());
    query.set('limit', '100');

    const res = await apiClient.get<{ data?: TeacherSubject[]; subjects?: TeacherSubject[] }>(
      `/subjects?${query.toString()}`
    );

    if (Array.isArray(res.data)) return res.data;
    if (res.data && Array.isArray(res.data.data)) return res.data.data;
    if (res.data && Array.isArray(res.data.subjects)) return res.data.subjects;
    return [];
  },

  /**
   * GET /api/v1/dashboard/teacher/attendance/students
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

    const query = new URLSearchParams();
    query.set('subjectId', subjectId);
    if (semester) query.set('semester', semester.toString());
    if (shift) {
      const normalizedShift =
        shift === 'FIRST' ? 'FIRST_SHIFT' : shift === 'SECOND' ? 'SECOND_SHIFT' : shift;
      query.set('shift', normalizedShift);
    }

    const res = await apiClient.get<EligibleAttendanceResponse>(
      `/dashboard/teacher/attendance/students?${query.toString()}`
    );
    return res.data!;
  },

  async createAttendanceSession(
    payload: CreateAttendanceSessionPayload
  ): Promise<AttendanceSessionHistoryItem> {
    const res = await apiClient.post<AttendanceSessionHistoryItem>(
      '/dashboard/teacher/attendance/sessions',
      payload
    );
    return res.data!;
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
    const query = new URLSearchParams();
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.type && params.type !== 'ALL') query.set('type', params.type);
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<{
      sessions: AttendanceSessionHistoryItem[];
      meta?: { total: number; page: number; limit: number; totalPages: number };
    }>(`/dashboard/teacher/attendance/sessions${qs}`);

    if (Array.isArray(res.data)) {
      return { sessions: res.data };
    }
    return res.data || { sessions: [] };
  },

  async updateAttendanceSession(
    sessionId: string,
    payload: {
      remarks?: string;
      records: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT'; remarks?: string }>;
    }
  ): Promise<AttendanceSessionDetailData> {
    const res = await apiClient.patch<AttendanceSessionDetailData>(
      `/dashboard/teacher/attendance/sessions/${sessionId}`,
      payload
    );
    return res.data!;
  },

  async getSessionDetails(sessionId: string): Promise<AttendanceSessionDetailData> {
    const res = await apiClient.get<AttendanceSessionDetailData>(
      `/dashboard/teacher/attendance/sessions/${sessionId}`
    );
    return res.data!;
  },

  async getAttendanceStats(): Promise<TeacherAttendanceStatsData> {
    const res = await apiClient.get<TeacherAttendanceStatsData>(
      '/dashboard/teacher/attendance/stats'
    );
    return res.data!;
  },

  async preEnrollStudents(payload: PreEnrollStudentsPayload): Promise<{
    enrolledCount: number;
    skippedCount: number;
    message?: string;
  }> {
    const res = await apiClient.post<{
      enrolledCount: number;
      skippedCount: number;
      message?: string;
    }>('/dashboard/teacher/attendance/students/pre-enroll', payload);
    return res.data!;
  },

  async submitResult(payload: SubmitResultPayload): Promise<unknown> {
    const shiftStr = payload.shift as string | undefined;
    const normalizedPayload = {
      ...payload,
      shift:
        shiftStr === 'FIRST'
          ? ('FIRST_SHIFT' as const)
          : shiftStr === 'SECOND'
          ? ('SECOND_SHIFT' as const)
          : payload.shift,
    };
    const res = await apiClient.post<unknown>('/dashboard/teacher/results', normalizedPayload);
    return res.data;
  },

  async bulkSubmitResults(payload: BulkSubmitResultsPayload): Promise<unknown> {
    const res = await apiClient.post<unknown>('/dashboard/teacher/results/bulk', payload);
    return res.data;
  },

  async importResultsFromExcel(formData: FormData): Promise<unknown> {
    const res = await apiClient.post<unknown>('/dashboard/teacher/results/import-excel', formData);
    return res.data;
  },

  async getResults(params?: QueryResultsParams): Promise<{
    results: TeacherResultListItem[];
    meta?: { total: number; page: number; limit: number; totalPages: number };
  }> {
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
    const res = await apiClient.get<TeacherResultDetailData>(`/dashboard/teacher/results/${id}`);
    return res.data!;
  },

  async updatePublicationStatus(id: string, status: 'PUBLISHED' | 'DRAFT'): Promise<unknown> {
    const res = await apiClient.patch<unknown>(`/dashboard/teacher/results/${id}/publish`, {
      status,
    });
    return res.data;
  },

  async updateSingleMark(
    resultId: string,
    studentId: string,
    payload: UpdateSingleMarkPayload
  ): Promise<unknown> {
    const res = await apiClient.patch<unknown>(
      `/dashboard/teacher/results/${resultId}/students/${studentId}`,
      payload
    );
    return res.data;
  },

  async deleteResult(id: string): Promise<unknown> {
    const res = await apiClient.delete<unknown>(`/dashboard/teacher/results/${id}`);
    return res.data;
  },

  async getMarksSubjects(
    semester?: number,
    search?: string
  ): Promise<{ data: MarksSubjectItem[]; total: number }> {
    const query = new URLSearchParams();
    if (semester != null && semester > 0) query.set('semester', semester.toString());
    if (search) query.set('search', search);
    const qs = query.toString();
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
  },

  async getMarksStudents(params: {
    semester: number;
    session?: string;
    shift?: string;
    search?: string;
    subjectId?: string;
  }): Promise<{ students: MarksStudentItem[]; total: number }> {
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
