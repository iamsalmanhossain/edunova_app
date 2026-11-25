import { apiClient } from './apiClient';
import {
  AdminOverviewData,
  AdminTeachersResponse,
  QueryAdminTeachersParams,
  PendingTeachersResponse,
  UpdateTeacherPayload,
  AdminTeacherItem,
  AdminStudentsResponse,
  QueryAdminStudentsParams,
  AdminStudentItem,
  UpdateStudentPayload,
  UserAccountStatus,
  AuditLogsResponse,
  QueryAuditLogsParams,
  AuditLogItem,
  MasterDepartment,
  MasterSubject,
} from '../types';

export const adminService = {
  /**
   * 1. Admin Dashboard Overview
   * GET /dashboard/admin/overview
   */
  async getOverview(instituteId?: string): Promise<AdminOverviewData> {
    const qs = instituteId ? `?instituteId=${instituteId}` : '';
    const res = await apiClient.get<AdminOverviewData | { data: AdminOverviewData }>(
      `/dashboard/admin/overview${qs}`
    );
    const raw = res.data;
    if (raw && 'data' in raw && !('metrics' in raw)) {
      return raw.data;
    }
    return raw as AdminOverviewData;
  },

  /**
   * 2. List All Teachers
   * GET /dashboard/admin/teachers
   */
  async getTeachers(params?: QueryAdminTeachersParams): Promise<AdminTeachersResponse> {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', params.page.toString());
    if (params?.limit) query.set('limit', params.limit.toString());
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.approvalStatus) query.set('approvalStatus', params.approvalStatus);
    if (params?.departmentId) query.set('departmentId', params.departmentId);
    if (params?.shift && (params.shift as string) !== 'ALL') {
      const s =
        (params.shift as string) === 'FIRST'
          ? 'FIRST_SHIFT'
          : (params.shift as string) === 'SECOND'
          ? 'SECOND_SHIFT'
          : params.shift;
      query.set('shift', s);
    }

    const qs = query.toString();
    const res = await apiClient.get<AdminTeacherItem[] | { data?: AdminTeacherItem[]; meta?: AdminTeachersResponse['meta'] }>(
      `/dashboard/admin/teachers${qs ? `?${qs}` : ''}`
    );

    const rawData = res.data;
    let items: AdminTeacherItem[] = [];
    if (Array.isArray(rawData)) {
      items = rawData;
    } else if (rawData && Array.isArray(rawData.data)) {
      items = rawData.data;
    }

    const rawMeta =
      (res.meta as AdminTeachersResponse['meta'] | undefined) ??
      (!Array.isArray(rawData) ? rawData?.meta : undefined) ?? {
        page: 1,
        limit: 20,
        total: items.length,
        totalPages: 1,
      };

    return {
      success: true,
      data: items,
      meta: rawMeta,
    };
  },

  /**
   * 3. Get Pending Teachers Queue
   * GET /dashboard/admin/teachers/pending
   */
  async getPendingTeachers(): Promise<PendingTeachersResponse> {
    const res = await apiClient.get<PendingTeachersResponse | PendingTeachersResponse['teachers'] | { data?: PendingTeachersResponse['teachers'] }>(
      '/dashboard/admin/teachers/pending'
    );
    const raw = res.data;
    if (raw && !Array.isArray(raw) && 'teachers' in raw && Array.isArray(raw.teachers)) {
      return { teachers: raw.teachers };
    }
    if (Array.isArray(raw)) {
      return { teachers: raw };
    }
    if (raw && !Array.isArray(raw) && 'data' in raw && Array.isArray(raw.data)) {
      return { teachers: raw.data };
    }
    return { teachers: [] };
  },

  /**
   * 4. Approve Teacher Registration
   * PATCH /dashboard/admin/teachers/:teacherId/approve
   */
  async approveTeacher(teacherId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.patch<{ success: boolean; message: string }>(
      `/dashboard/admin/teachers/${teacherId}/approve`
    );
    return res.data ?? { success: true, message: res.message || 'Teacher approved' };
  },

  /**
   * 5. Reject Teacher Registration
   * PATCH /dashboard/admin/teachers/:teacherId/reject
   */
  async rejectTeacher(
    teacherId: string,
    rejectionReason: string
  ): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.patch<{ success: boolean; message: string }>(
      `/dashboard/admin/teachers/${teacherId}/reject`,
      { rejectionReason }
    );
    return res.data ?? { success: true, message: res.message || 'Teacher rejected' };
  },

  /**
   * 6. Get Single Teacher Details
   * GET /dashboard/admin/teachers/:id
   */
  async getTeacherById(id: string): Promise<AdminTeacherItem> {
    const res = await apiClient.get<AdminTeacherItem>(`/dashboard/admin/teachers/${id}`);
    return res.data!;
  },

  /**
   * 7. Update Teacher Profile
   * PATCH /dashboard/admin/teachers/:id
   */
  async updateTeacher(id: string, payload: UpdateTeacherPayload): Promise<AdminTeacherItem> {
    const res = await apiClient.patch<AdminTeacherItem>(
      `/dashboard/admin/teachers/${id}`,
      payload
    );
    return res.data!;
  },

  /**