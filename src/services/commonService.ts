import { Platform } from 'react-native';
import { apiClient, API_BASE_URL } from './apiClient';
import { secureStorage } from './secureStorage';
import { localReadRepo } from '../offline/readRepo';
import { optimisticWrites } from '../offline/optimisticWrites';
import { outboxRepo, syncApplyRepo } from '../offline/syncRepo';
import { syncEngine } from '../offline/syncEngine';
import { useSyncStore } from '../store/syncStore';
import {
  AcademicNotification,
  AuthUser,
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
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getNotifications(params?.unreadOnly);
    }

    const query = new URLSearchParams();
    if (params?.unreadOnly != null) query.set('unreadOnly', String(params.unreadOnly));
    if (params?.limit) query.set('limit', params.limit.toString());
    const qs = query.toString() ? `?${query.toString()}` : '';
    try {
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
        const obj = raw as {
          data?:
            | AcademicNotification[]
            | {
                data?: AcademicNotification[];
                notifications?: AcademicNotification[];
                unreadCount?: number;
              };
          notifications?: AcademicNotification[];
          unreadCount?: number;
        };
        if (Array.isArray(obj.data)) {
          items = obj.data;
          unreadCount =
            typeof obj.unreadCount === 'number'
              ? obj.unreadCount
              : items.filter((n) => !n.isRead).length;
        } else if (obj.data && typeof obj.data === 'object') {
          items = obj.data.data || obj.data.notifications || [];
          unreadCount =
            typeof obj.data.unreadCount === 'number'
              ? obj.data.unreadCount
              : typeof obj.unreadCount === 'number'
                ? obj.unreadCount
                : items.filter((n) => !n.isRead).length;
        } else {
          items = obj.notifications || [];
          unreadCount =
            typeof obj.unreadCount === 'number'
              ? obj.unreadCount
              : items.filter((n) => !n.isRead).length;
        }
      }

      for (const n of items) {
        await syncApplyRepo.upsertNotification(n as unknown as Record<string, unknown>);
      }
      return { items, unreadCount };
    } catch {
      return localReadRepo.getNotifications(params?.unreadOnly);
    }
  },

  async getUnreadCount(): Promise<number> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getUnreadNotificationCount();
    }
    try {
      const res = await apiClient.get<
        | number
        | {
            unreadCount?: number;
            count?: number;
            data?: number | { unreadCount?: number; count?: number };
          }
      >('/dashboard/notifications/unread-count');
      const raw = res.data as unknown;
      if (typeof raw === 'number') return raw;
      if (raw && typeof raw === 'object') {
        const obj = raw as {
          unreadCount?: number;
          count?: number;
          data?: number | { unreadCount?: number; count?: number };
        };
        if (typeof obj.unreadCount === 'number') return obj.unreadCount;
        if (typeof obj.count === 'number') return obj.count;
        if (typeof obj.data === 'number') return obj.data;
        if (obj.data && typeof obj.data === 'object') {
          return obj.data.unreadCount ?? obj.data.count ?? 0;
        }
      }
      return 0;
    } catch {
      return localReadRepo.getUnreadNotificationCount();
    }
  },

  async markNotificationAsRead(id: string): Promise<AcademicNotification> {
    await optimisticWrites.markNotificationRead(id);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    const { items } = await localReadRepo.getNotifications();
    return (
      items.find((n) => n.id === id) || {
        id,
        recipientUserId: '',
        senderName: 'System',
        senderRole: 'SYSTEM',
        type: 'SYSTEM_NOTICE',
        title: '',
        message: '',
        route: '',
        isRead: true,
        readAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      }
    );
  },

  async markAllNotificationsAsRead(): Promise<{ success: boolean; updatedCount: number }> {
    const { updatedCount } = await optimisticWrites.markAllNotificationsRead();
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return { success: true, updatedCount };
  },

  async deleteNotification(id: string): Promise<{ success: boolean }> {
    await optimisticWrites.deleteNotification(id);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return { success: true };
  },

  // B. User Profile (/users/profile)
  async getMyProfile(): Promise<UserProfile> {
    const isOnline = useSyncStore.getState().isOnline;
    const cached = await secureStorage.getUser<AuthUser>();
    const localProfile = await localReadRepo.getUserProfile();
    if (!isOnline) {
      if (localProfile) return localProfile;
      if (cached) return cached as unknown as UserProfile;
    }

    const outboxBefore = await outboxRepo.getAllItems();
    const hasProfileMutation = outboxBefore.some(
      (m) => m.action === 'UPDATE_STUDENT_PROFILE' || m.action === 'UPDATE_USER_PROFILE'
    );
    if (hasProfileMutation) {
      await syncEngine.syncNow({ silent: true });
      const outboxAfter = await outboxRepo.getAllItems();
      const stillPending = outboxAfter.some(
        (m) => m.action === 'UPDATE_STUDENT_PROFILE' || m.action === 'UPDATE_USER_PROFILE'
      );
      if (stillPending) {
        if (localProfile) return localProfile;
        if (cached) return cached as unknown as UserProfile;
      }
    }

    try {
      const res = await apiClient.get<UserProfile | { data?: UserProfile }>('/users/profile');
      const raw = res.data as unknown;
      const profile =
        raw &&
        typeof raw === 'object' &&
        'data' in raw &&
        (raw as { data?: UserProfile }).data &&
        !('email' in raw)
          ? (raw as { data: UserProfile }).data
          : (raw as UserProfile);

      if (profile) {
        await syncApplyRepo.upsertUserProfile(profile as unknown as Record<string, unknown>);
        if (cached) {
          await secureStorage.setUser({ ...cached, ...profile });
        }
      }
      return profile;
    } catch (err) {
      if (localProfile) return localProfile;
      if (cached) return cached as unknown as UserProfile;
      throw err;
    }
  },

  async updateMyProfile(payload: UpdateUserProfilePayload): Promise<UserProfile> {
    const cached = await secureStorage.getUser<AuthUser>();
    const isOnline = useSyncStore.getState().isOnline;

    const applyLocalProfileCache = async (profileObj?: UserProfile) => {
      if (profileObj) {
        await syncApplyRepo.upsertUserProfile(profileObj as unknown as Record<string, unknown>);
      }
      if (!cached) return profileObj as UserProfile;

      const spPatch = payload.studentProfile || {};
      const nextStudentProfile = cached.studentProfile
        ? {
            ...cached.studentProfile,
            ...(spPatch.gender !== undefined ? { gender: spPatch.gender } : {}),
            ...(spPatch.bloodGroup !== undefined ? { bloodGroup: spPatch.bloodGroup } : {}),
            ...(spPatch.guardianName !== undefined ? { guardianName: spPatch.guardianName } : {}),
            ...(spPatch.guardianPhone !== undefined ? { guardianPhone: spPatch.guardianPhone } : {}),
            ...(spPatch.address !== undefined ? { address: spPatch.address } : {}),
          }
        : undefined;

      const tpPatch = payload.teacherProfile || {};
      const nextTeacherProfile = cached.teacherProfile
        ? {
            ...cached.teacherProfile,
            ...tpPatch,
          }
        : undefined;

      const updatedUser: AuthUser = {
        ...cached,
        ...(profileObj || {}),
        ...(payload.name !== undefined ? { name: payload.name } : {}),
        ...(payload.phone !== undefined ? { phone: payload.phone } : {}),
        ...(payload.avatarUrl !== undefined ? { avatarUrl: payload.avatarUrl } : {}),
        studentProfile: profileObj?.studentProfile ?? nextStudentProfile,
        teacherProfile: profileObj?.teacherProfile ?? nextTeacherProfile,
      };
      await secureStorage.setUser(updatedUser);
      await syncApplyRepo.upsertUserProfile(updatedUser as unknown as Record<string, unknown>);
      return updatedUser as unknown as UserProfile;
    };

    // If online, update server directly so no unnecessary pending outbox item remains
    if (isOnline) {
      try {
        const res = await apiClient.patch<UserProfile | { data?: UserProfile }>(
          '/users/profile',
          payload
        );
        const raw = res.data as unknown;
        const serverProfile =
          raw &&
          typeof raw === 'object' &&
          'data' in raw &&
          (raw as { data?: UserProfile }).data &&
          !('email' in raw)
            ? (raw as { data: UserProfile }).data
            : (raw as UserProfile);

        return await applyLocalProfileCache(serverProfile);
      } catch (err) {
        // Only queue offline mutation if network failed (not 4xx validation error)
        const status = (err as { status?: number })?.status;
        if (status && status >= 400 && status < 500) {
          throw err;
        }
      }
    }

    if (cached) {
      if (cached.role === 'STUDENT' || cached.studentProfile?.id) {
        await optimisticWrites.updateStudentProfile(
          cached.studentProfile?.id,
          cached.id,
          payload
        );
      } else {
        await optimisticWrites.updateUserProfile(
          cached.id,
          payload,
          cached.studentProfile?.id
        );
      }
      const updatedUser = await applyLocalProfileCache();
      await useSyncStore.getState().refreshOutboxState();
      if (useSyncStore.getState().isOnline) {
        void syncEngine.syncNow({ silent: true });
      }
      return updatedUser;
    }

    const res = await apiClient.patch<UserProfile | { data?: UserProfile }>(
      '/users/profile',
      payload
    );
    const raw = res.data as unknown;
    if (
      raw &&
      typeof raw === 'object' &&
      'data' in raw &&
      (raw as { data?: UserProfile }).data &&
      !('email' in raw)
    ) {
      return (raw as { data: UserProfile }).data;
    }
    return raw as UserProfile;
  },

  // C. File / Media Upload (/uploader/upload)
  async uploadFile(formData: FormData): Promise<UploadResponse> {
    const token = await secureStorage.getAccessToken();
    const targetUrl = `${API_BASE_URL.replace(/\/+$/, '')}/uploader/upload`;

    const json = await new Promise<Record<string, unknown>>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', targetUrl);
      xhr.setRequestHeader('Accept', 'application/json');
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as Record<string, unknown>;
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsed);
          } else {
            const msg = Array.isArray(parsed.message)
              ? parsed.message.join(', ')
              : (parsed.message as string) || `Upload failed with status ${xhr.status}`;
            reject(new Error(msg));
          }
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      };

      xhr.onerror = () => {
        reject(new Error('Network error while uploading file. Please check your connection.'));
      };

      xhr.ontimeout = () => {
        reject(new Error('File upload timed out. Please try again.'));
      };

      xhr.timeout = 60000;
      xhr.send(formData);
    });

    const raw = (json.data ?? json) as Record<string, unknown>;
    const nested =
      raw && typeof raw === 'object' && 'data' in raw && raw.data && !('url' in raw)
        ? (raw.data as UploadResponse)
        : (raw as unknown as UploadResponse);

    return {
      ...nested,
      url: nested?.secureUrl || nested?.url,
    };
  },

  async uploadAsset(asset: {
    uri: string;
    name?: string;
    mimeType?: string;
    file?: File | Blob;
  }): Promise<UploadResponse> {
    const formData = new FormData();
    const fallbackName = asset.name || asset.uri.split('/').pop() || `upload-${Date.now()}.jpg`;
    const mimeType =
      asset.mimeType ||
      (fallbackName.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');

    if (Platform.OS === 'web') {
      if (asset.file) {
        formData.append('file', asset.file, fallbackName);
      } else {
        const blob = await fetch(asset.uri).then((r) => r.blob());
        formData.append('file', blob, fallbackName);
      }
    } else {
      formData.append('file', {
        uri: asset.uri,
        name: fallbackName,
        type: mimeType,
      } as unknown as Blob);
    }

    return this.uploadFile(formData);
  },

  // D. Institutes & Departments (Public, Offline-first fallback)
  async getInstitutes(): Promise<Institute[]> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getInstitutes();
    }
    try {
      const res = await apiClient.get<Institute[] | { data?: Institute[] }>('/institutes?limit=100', {
        skipAuth: true,
      });
      const raw = res.data;
      const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.data) ? raw.data : [];
      for (const inst of list) {
        await syncApplyRepo.upsertInstitute(inst as unknown as Record<string, unknown>);
      }
      return list;
    } catch {
      return localReadRepo.getInstitutes();
    }
  },

  async getDepartments(instituteId?: string): Promise<Department[]> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getDepartments(instituteId);
    }
    const qs = instituteId ? `?instituteId=${encodeURIComponent(instituteId)}&limit=100` : '?limit=100';
    try {
      const res = await apiClient.get<Department[] | { data?: Department[] }>(`/departments${qs}`, {
        skipAuth: true,
      });
      const raw = res.data;
      const list = Array.isArray(raw) ? raw : raw && Array.isArray(raw.data) ? raw.data : [];
      for (const dept of list) {
        await syncApplyRepo.upsertDepartment(dept as unknown as Record<string, unknown>);
      }
      return list;
    } catch {
      return localReadRepo.getDepartments(instituteId);
    }
  },
};
