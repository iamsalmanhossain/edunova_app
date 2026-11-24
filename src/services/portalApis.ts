import { apiClient } from './apiClient';
import {
  StudentOverview,
  SubjectAttendance,
  DiaryEntry,
  StudentResultsResponse,
  TeacherOverview,
  StudentRollItem,
  SubmitAttendancePayload,
  CampusMetrics,
  AuditLog,
  User,
} from '../types';

export const studentApi = {
  getOverview: async (semester?: number): Promise<StudentOverview> => {
    const qs = semester ? `?semester=${semester}` : '';
    const res = await apiClient.get<any>(`/dashboard/student/overview${qs}`);
    const data = res.data?.data || res.data;
    return data;
  },

  getAttendanceStats: async (): Promise<any> => {
    const res = await apiClient.get<any>('/dashboard/student/attendance/my-stats');
    return res.data?.data || res.data;
  },

  getAttendanceHistory: async (params?: { subjectId?: string; type?: string; page?: number; limit?: number }) => {
    const query = new URLSearchParams();
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.type && params.type !== 'ALL') query.set('type', params.type);
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/student/attendance/my-history${qs}`);
    return res.data?.data || res.data;
  },

  getDiary: async (params?: { semester?: number; subjectId?: string; shift?: string }): Promise<DiaryEntry[]> => {
    const query = new URLSearchParams();
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.shift) query.set('shift', params.shift);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/teacher/diary${qs}`);
    const raw = res.data?.data || res.data;
    const list = Array.isArray(raw?.entries) ? raw.entries : Array.isArray(raw) ? raw : [];
    return list.map((item: any) => ({
      id: item.logId || item.id,
      subjectId: item.subjectId,
      subjectCode: item.subject?.code || item.subjectCode || 'SUB',
      subjectName: item.subject?.name || item.subjectName || 'Subject',
      semester: item.semester || 1,
      entryDate: item.entryDate || item.date,
      chapter: item.chapter || '',
      topicsCovered: item.topicsCovered || item.topicsTaught || '',
      nextClassPlan: item.nextClassPlan,
      notesUrl: item.notesUrl || item.classNoteUrl,
      hasExamAnnouncement: item.hasExamAnnouncement ?? item.hasExam,
      examTitle: item.examTitle,
      examDate: item.examDate,
      examType: item.examType,
      syllabus: item.syllabus || item.examSyllabus,
      teacherName: item.teacher?.user?.name || item.teacherName || 'Faculty',
    }));
  },

  getResults: async (params?: { semester?: number; session?: string; subjectId?: string }): Promise<any> => {
    const query = new URLSearchParams();
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.session) query.set('session', params.session);
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/student/results${qs}`);
    return res.data?.data || res.data;
  },
};

export const teacherApi = {
  getOverview: async (semester?: number): Promise<TeacherOverview> => {
    const qs = semester ? `?semester=${semester}` : '';
    const res = await apiClient.get<any>(`/dashboard/teacher/overview${qs}`);
    return res.data?.data || res.data;
  },

  getEligibleStudents: async (params: { subjectId: string; semester: number; shift: string }) => {
    const query = new URLSearchParams({
      subjectId: params.subjectId,
      semester: params.semester.toString(),
      shift: params.shift,
    });
    const res = await apiClient.get<any>(`/dashboard/teacher/attendance/eligible-students?${query.toString()}`);
    return res.data?.data || res.data;
  },

  createAttendanceSession: async (payload: {
    subjectId: string;
    semester: number;
    shift: string;
    date: string;
    type: 'THEORY' | 'PRACTICAL';
    records: Array<{ studentId: string; status: 'PRESENT' | 'ABSENT' | 'LATE'; remarks?: string }>;
  }) => {
    const res = await apiClient.post<any>('/dashboard/teacher/attendance/session', payload);
    return res.data?.data || res.data;
  },

  getDiaryList: async (params?: { semester?: number; subjectId?: string; shift?: string }): Promise<DiaryEntry[]> => {
    return studentApi.getDiary(params);
  },

  createDiary: async (payload: any): Promise<any> => {
    const formatted = {
      subjectId: payload.subjectId,
      semester: Number(payload.semester),
      date: payload.entryDate || payload.date || new Date().toISOString().split('T')[0],
      chapter: payload.chapter,
      topicsTaught: payload.topicsCovered || payload.topicsTaught || '',
      nextClassPlan: payload.nextClassPlan,
      classNoteUrl: payload.notesUrl || payload.classNoteUrl,
      classNoteTitle: payload.chapter,
      hasExam: payload.hasExamAnnouncement ?? payload.hasExam,
      examTitle: payload.examTitle,
      examDate: payload.examDate,
      examType: payload.examType,
      examSyllabus: payload.syllabus || payload.examSyllabus,
    };
    const res = await apiClient.post<any>('/dashboard/teacher/diary', formatted);
    return res.data?.data || res.data;
  },

  updateDiary: async (id: string, payload: any): Promise<any> => {
    const res = await apiClient.patch<any>(`/dashboard/teacher/diary/${id}`, payload);
    return res.data?.data || res.data;
  },

  deleteDiary: async (id: string): Promise<any> => {
    const res = await apiClient.delete<any>(`/dashboard/teacher/diary/${id}`);
    return res.data?.data || res.data;
  },

  submitResults: async (payload: any): Promise<any> => {
    const res = await apiClient.post<any>('/dashboard/teacher/marks/bulk', payload);
    return res.data?.data || res.data;
  },
};

export const adminApi = {
  getOverview: async (instituteId?: string): Promise<CampusMetrics> => {
    const qs = instituteId ? `?instituteId=${instituteId}` : '';
    const res = await apiClient.get<any>(`/dashboard/admin/overview${qs}`);
    const raw = res.data?.data || res.data;
    return raw;
  },

  getStudents: async (params?: { page?: number; limit?: number; search?: string; departmentId?: string; shift?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.search) query.set('search', params.search);
    if (params?.departmentId) query.set('departmentId', params.departmentId);
    if (params?.shift) query.set('shift', params.shift);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/admin/students${qs}`);
    return res.data?.data || res.data;
  },

  getTeachers: async (params?: { page?: number; limit?: number; search?: string; departmentId?: string; shift?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.search) query.set('search', params.search);
    if (params?.departmentId) query.set('departmentId', params.departmentId);
    if (params?.shift) query.set('shift', params.shift);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/admin/teachers${qs}`);
    return res.data?.data || res.data;
  },

  getAuditLogs: async (params?: { page?: number; limit?: number; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.search) query.set('search', params.search);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<any>(`/dashboard/admin/audit-logs${qs}`);
    return res.data?.data || res.data;
  },

  getInstitutes: async () => {
    const res = await apiClient.get<any>('/institutes');
    return res.data?.data || res.data;
  },

  getDepartments: async (instituteId?: string) => {
    const qs = instituteId ? `?instituteId=${instituteId}` : '';
    const res = await apiClient.get<any>(`/departments${qs}`);
    return res.data?.data || res.data;
  },
};
