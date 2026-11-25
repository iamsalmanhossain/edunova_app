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