import { apiClient, API_BASE_URL } from './apiClient';
import { secureStorage } from './secureStorage';
import { localReadRepo } from '../offline/readRepo';
import { useSyncStore } from '../store/syncStore';
import {
  AuthUser,
  StudentDashboardOverviewData,
  StudentAttendanceStatsData,
  StudentAttendanceHistoryResponse,
  QueryStudentAttendanceParams,
  StudentResultsResponse,
  StudentExamDetailData,
  QueryStudentResultsParams,
} from '../types';

async function getCurrentStudentId(): Promise<string | undefined> {
  const user = await secureStorage.getUser<AuthUser>();
  return user?.studentProfile?.id;
}

export const studentService = {
  /**
   * 1. Student Dashboard Overview (Offline-first with SQLite fallback)
   * GET /dashboard/student/overview
   */
  async getOverview(semester?: number): Promise<StudentDashboardOverviewData> {
    const studentId = await getCurrentStudentId();
    const isOnline = useSyncStore.getState().isOnline;
    if (studentId && !isOnline) {
      return localReadRepo.getStudentOverview(studentId, semester);
    }
    const qs = semester ? `?semester=${semester}` : '';
    try {
      const res = await apiClient.get<StudentDashboardOverviewData>(
        `/dashboard/student/overview${qs}`
      );
      return res.data!;
    } catch (err) {
      if (studentId) return localReadRepo.getStudentOverview(studentId, semester);
      throw err;
    }
  },

  /**
   * 2. Student Personal Attendance Stats & Breakdown (Offline-first via SQLite)
   * GET /dashboard/student/attendance/my-stats
   */
  async getAttendanceStats(): Promise<StudentAttendanceStatsData> {
    const studentId = await getCurrentStudentId();
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (studentId && (hasLocal || !isOnline)) {
      return localReadRepo.getStudentAttendanceStats(studentId);
    }

    try {
      const res = await apiClient.get<
        StudentAttendanceStatsData | { data?: StudentAttendanceStatsData }
      >('/dashboard/student/attendance/my-stats');
      const raw = res.data as unknown;
      if (
        raw &&
        typeof raw === 'object' &&
        'data' in raw &&
        (raw as { data?: StudentAttendanceStatsData }).data &&
        !('subjects' in raw)
      ) {
        return (raw as { data: StudentAttendanceStatsData }).data;
      }
      return raw as StudentAttendanceStatsData;
    } catch (err) {
      if (studentId) return localReadRepo.getStudentAttendanceStats(studentId);
      throw err;
    }
  },

  /**
   * 3. Student Personal Attendance History Log (Offline-first via SQLite)
   * GET /dashboard/student/attendance/my-history
   */
  async getAttendanceHistory(
    params?: QueryStudentAttendanceParams
  ): Promise<StudentAttendanceHistoryResponse> {
    const studentId = await getCurrentStudentId();
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (studentId && (hasLocal || !isOnline)) {
      return localReadRepo.getStudentAttendanceHistory(studentId, params);
    }

    const query = new URLSearchParams();
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.type && params.type !== 'ALL') query.set('type', params.type);
    if (params?.startDate) query.set('startDate', params.startDate);
    if (params?.endDate) query.set('endDate', params.endDate);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());

    const qs = query.toString();
    const endpoint = `/dashboard/student/attendance/my-history${qs ? `?${qs}` : ''}`;
    try {
      const res = await apiClient.get<unknown>(endpoint);
      const fullRes = res as unknown as {
        data?: unknown;
        meta?: StudentAttendanceHistoryResponse['meta'];
      };

      const page = params?.page || 1;
      const limit = params?.limit || 20;
      const defaultMeta: StudentAttendanceHistoryResponse['meta'] = {
        total: 0,
        page,
        limit,
        totalPages: 1,
      };

      if (Array.isArray(fullRes.data)) {
        return {
          data: fullRes.data,
          meta: fullRes.meta || {
            total: fullRes.data.length,
            page,
            limit,
            totalPages: 1,
          },
        };
      }

      if (fullRes.data && typeof fullRes.data === 'object') {
        const nested = fullRes.data as {
          data?: StudentAttendanceHistoryResponse['data'];
          meta?: StudentAttendanceHistoryResponse['meta'];
        };
        const items = Array.isArray(nested.data) ? nested.data : [];
        return {
          data: items,
          meta: nested.meta || fullRes.meta || defaultMeta,
        };
      }

      return { data: [], meta: defaultMeta };
    } catch (err) {
      if (studentId) return localReadRepo.getStudentAttendanceHistory(studentId, params);
      throw err;
    }
  },

  /**
   * 4. View My Published Results (Offline-first via SQLite)
   * GET /dashboard/student/results
   */
  async getResults(params?: QueryStudentResultsParams): Promise<StudentResultsResponse> {
    const studentId = await getCurrentStudentId();
    const hasLocal = await localReadRepo.hasAnyLocalData();
    const isOnline = useSyncStore.getState().isOnline;
    if (studentId && (hasLocal || !isOnline)) {
      return localReadRepo.getStudentResults(studentId, params);
    }

    const query = new URLSearchParams();
    if (params?.semester != null) query.set('semester', params.semester.toString());
    if (params?.session) query.set('session', params.session);
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.examType && params.examType !== 'ALL') query.set('examType', params.examType);

    const qs = query.toString();
    const endpoint = `/dashboard/student/results${qs ? `?${qs}` : ''}`;
    try {
      const res = await apiClient.get<
        StudentResultsResponse | { data?: StudentResultsResponse }
      >(endpoint);
      const raw = res.data as unknown;
      if (
        raw &&
        typeof raw === 'object' &&
        'data' in raw &&
        (raw as { data?: StudentResultsResponse }).data &&
        !('results' in raw)
      ) {
        return (raw as { data: StudentResultsResponse }).data;
      }
      return raw as StudentResultsResponse;
    } catch (err) {
      if (studentId) return localReadRepo.getStudentResults(studentId, params);
      throw err;
    }
  },

  /**
   * 5. View Individual Result Details (Offline-first via SQLite)
   * GET /dashboard/student/results/:examId
   */
  async getResultDetails(examId: string): Promise<StudentExamDetailData> {
    const studentId = await getCurrentStudentId();
    if (studentId) {
      const local = await localReadRepo.getStudentResultDetails(studentId, examId);
      if (local || !useSyncStore.getState().isOnline) {
        if (local) return local;
      }
    }

    const res = await apiClient.get<
      StudentExamDetailData | { data?: StudentExamDetailData }
    >(`/dashboard/student/results/${examId}`);
    const raw = res.data as unknown;
    if (
      raw &&
      typeof raw === 'object' &&
      'data' in raw &&
      (raw as { data?: StudentExamDetailData }).data &&
      !('examId' in raw)
    ) {
      return (raw as { data: StudentExamDetailData }).data;
    }
    return raw as StudentExamDetailData;
  },

  /**
   * 6. Download / View My Result PDF (Blob)
   * GET /dashboard/student/results/:examId/pdf
   */
  async downloadResultPdf(examId: string, download = true): Promise<Blob> {
    return apiClient.getBlob(
      `/dashboard/student/results/${examId}/pdf${download ? '?download=true' : ''}`
    );
  },

  /**
   * Helper for WebView / PDF Viewer URL
   */
  async getResultPdfUrl(examId: string): Promise<string> {
    const token = await secureStorage.getAccessToken();
    return `${API_BASE_URL}/dashboard/student/results/${examId}/pdf?download=true&token=${token || ''}`;
  },
};
