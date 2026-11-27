import { Platform } from 'react-native';
import { apiClient, API_BASE_URL } from './apiClient';
import { secureStorage } from './secureStorage';
import {
  AcademicNotification,
  Department,
  Institute,
  UpdateUserProfilePayload,
  UploadResponse,
  UserProfile,
} from '../types';

export const commonService = {
  // A. Notifications (/dashboard/notifications)
  async getNotifications(params?: {
    unreadOnly?: boolean;
    limit?: number;
  }): Promise<{ items: AcademicNotification[]; unreadCount: number }> {
    const query = new URLSearchParams();
    if (params?.unreadOnly != null) query.set('unreadOnly', String(params.unreadOnly));
    if (params?.limit) query.set('limit', params.limit.toString());
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<
      | AcademicNotification[]
      | {
          data?:
            | AcademicNotification[]
            | {
                data?: AcademicNotification[];
                notifications?: AcademicNotification[];
                unreadCount?: number;
              };
          notifications?: AcademicNotification[];
          unreadCount?: number;
        }
    >(`/dashboard/notifications${qs}`);

    const raw = res.data as unknown;
    let items: AcademicNotification[] = [];
    let unreadCount = 0;

    if (Array.isArray(raw)) {
      items = raw;
      unreadCount = items.filter((n) => !n.isRead).length;
    } else if (raw && typeof raw === 'object') {
      items = raw.data || raw.notifications || [];
      unreadCount =
        typeof raw.unreadCount === 'number'
          ? raw.unreadCount
          : items.filter((n) => !n.isRead).length;
    }

    return { items, unreadCount };
  },

  async getUnreadCount(): Promise<number> {
    try {
      const res = await apiClient.get<number | { unreadCount?: number; count?: number }>(
        '/dashboard/notifications/unread-count'
      );
      const raw = res.data;
      if (typeof raw === 'number') return raw;
      if (raw && typeof raw === 'object') {
        return raw.unreadCount ?? raw.count ?? 0;
      }
      return 0;
    } catch {
      return 0;
    }
  },

  async markNotificationAsRead(id: string): Promise<AcademicNotification> {
    const res = await apiClient.patch<AcademicNotification>(
      `/dashboard/notifications/${id}/read`,
      {}
    );
    return res.data!;
  },

  async markAllNotificationsAsRead(): Promise<{ success: boolean; updatedCount: number }> {
    const res = await apiClient.patch<{ success: boolean; updatedCount: number }>(
      '/dashboard/notifications/mark-all-read',
      {}
    );
    return res.data ?? { success: true, updatedCount: 0 };
  },

  async deleteNotification(id: string): Promise<{ success: boolean }> {
    const res = await apiClient.delete<{ success: boolean }>(`/dashboard/notifications/${id}`);
    return res.data ?? { success: true };
  },

  // B. User Profile (/users/profile)
  async getMyProfile(): Promise<UserProfile> {
    const res = await apiClient.get<UserProfile>('/users/profile');
    return res.data!;
  },

  async updateMyProfile(payload: UpdateUserProfilePayload): Promise<UserProfile> {
    const res = await apiClient.patch<UserProfile>('/users/profile', payload);
    return res.data!;
  },

  // C. File / Media Upload (/uploader)
  async uploadFile(formData: FormData): Promise<UploadResponse> {
    const res = await apiClient.post<UploadResponse>('/uploader/upload', formData);
    return res.data!;
  },

  // D. Institutes & Departments (Public)
  async getInstitutes(): Promise<Institute[]> {
    const res = await apiClient.get<Institute[] | { data?: Institute[] }>('/institutes?limit=100', {
      skipAuth: true,
    });
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.data)) return raw.data;
    return [];
  },

  async getDepartments(instituteId?: string): Promise<Department[]> {
    const qs = instituteId ? `?instituteId=${encodeURIComponent(instituteId)}&limit=100` : '?limit=100';
    const res = await apiClient.get<Department[] | { data?: Department[] }>(`/departments${qs}`, {
      skipAuth: true,
    });
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.data)) return raw.data;
    return [];
  },
};
