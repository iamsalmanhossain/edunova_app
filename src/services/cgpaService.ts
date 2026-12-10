import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './apiClient';
import { secureStorage } from './secureStorage';
import { useAuthStore } from '../store/authStore';
import {
  AuthUser,
  CgpaCalculatePayload,
  CgpaCalculateResponse,
  CgpaLookupResponse,
  DeleteStudentSemesterGpaResponse,
  Department,
  Probidhan,
  ProbidhanListResponse,
  ProbidhanSyncResponse,
  StudentPerformanceResponse,
  UpdateStudentProbidhanPayload,
  UpdateStudentProbidhanResponse,
  UpsertStudentSemesterGpaPayload,
  UpsertStudentSemesterGpaResponse,
} from '../types';
import { sortProbidhansLatestFirst } from '../utils/cgpa';

const PROBIDHAN_CACHE_KEY = '@edunova/probidhans_cache_v1';

interface CachedProbidhanStore {
  version: number;
  probidhans: Probidhan[];
  cachedAt: number;
}

function getMaxVersion(probidhans: Probidhan[]): number {
  return probidhans.reduce((max, item) => Math.max(max, item.version || 1), 1);
}

async function readProbidhanCache(): Promise<CachedProbidhanStore | null> {
  try {
    const raw = await AsyncStorage.getItem(PROBIDHAN_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedProbidhanStore;
    if (!parsed || !Array.isArray(parsed.probidhans) || parsed.probidhans.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function writeProbidhanCache(version: number, probidhans: Probidhan[]): Promise<void> {
  try {
    const payload: CachedProbidhanStore = {
      version,
      probidhans,
      cachedAt: Date.now(),
    };
    await AsyncStorage.setItem(PROBIDHAN_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Non-fatal cache write failure
  }
}

export const cgpaService = {
  /**
   * 1) GET /probidhan (Public)
   * 2) GET /probidhan/sync?version=<clientVersion> (Public)
   * Uses AsyncStorage cache and syncs if stale.
   */
  async getProbidhans(forceRefresh = false): Promise<Probidhan[]> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      const local = await localReadRepo.getProbidhans();
      if (local.length > 0) return local;
    }

    const cached = forceRefresh ? null : await readProbidhanCache();

    if (cached) {
      try {
        const syncRes = await apiClient.get<ProbidhanSyncResponse>(
          `/probidhan/sync?version=${cached.version}`,
          { skipAuth: true }
        );
        const syncData = syncRes.data;
        if (syncData?.upToDate) {
          return sortProbidhansLatestFirst(cached.probidhans);
        }
        if (syncData && !syncData.upToDate && Array.isArray(syncData.probidhans)) {
          const sorted = sortProbidhansLatestFirst(syncData.probidhans);
          const nextVersion = syncData.latestVersion ?? getMaxVersion(sorted);
          await writeProbidhanCache(nextVersion, sorted);
          for (const p of sorted) {
            await syncApplyRepo.upsertProbidhan(p as unknown as Record<string, unknown>);
          }
          return sorted;
        }
      } catch {
        const local = await localReadRepo.getProbidhans();
        if (local.length > 0) return local;
        return sortProbidhansLatestFirst(cached.probidhans);
      }
    }

    try {
      const res = await apiClient.get<ProbidhanListResponse>('/probidhan', { skipAuth: true });
      const list = res.data?.probidhans ?? [];
      const sorted = sortProbidhansLatestFirst(list);
      if (sorted.length > 0) {
        await writeProbidhanCache(getMaxVersion(sorted), sorted);
        for (const p of sorted) {
          await syncApplyRepo.upsertProbidhan(p as unknown as Record<string, unknown>);
        }
      }
      return sorted;
    } catch (err) {
      const local = await localReadRepo.getProbidhans();
      if (local.length > 0) return local;
      if (cached) return sortProbidhansLatestFirst(cached.probidhans);
      throw err;
    }
  },

  /**
   * 3) POST /cgpa/calculate (Public — stateless CGPA calculator)
   */
  async calculateCgpa(payload: CgpaCalculatePayload): Promise<CgpaCalculateResponse> {
    const res = await apiClient.post<CgpaCalculateResponse>('/cgpa/calculate', payload, {
      skipAuth: true,
    });
    return res.data!;
  },

  /**
   * 4) GET /cgpa/lookup?rollNo=<trimmedRoll>&probidhanId=<optional_uuid> (Public)
   */
  async lookupByRoll(rollNo: string, probidhanId?: string): Promise<CgpaLookupResponse> {
    const query = new URLSearchParams();
    query.set('rollNo', rollNo.trim());
    if (probidhanId) {
      query.set('probidhanId', probidhanId);
    }
    const res = await apiClient.get<CgpaLookupResponse>(`/cgpa/lookup?${query.toString()}`, {
      skipAuth: true,
    });
    return res.data!;
  },

  /**
   * Protected Student Dashboard CGPA APIs
   * 1) GET /dashboard/student/results/performance
   */
  async getStudentPerformance(params?: {
    simulated8thGpa?: number;
    probidhanId?: string;
  }): Promise<StudentPerformanceResponse> {
    const query = new URLSearchParams();
    if (params?.simulated8thGpa != null) {
      query.set('simulated8thGpa', params.simulated8thGpa.toFixed(2));
    }
    if (params?.probidhanId) {
      query.set('probidhanId', params.probidhanId);
    }
    const qs = query.toString();
    const res = await apiClient.get<StudentPerformanceResponse>(
      `/dashboard/student/results/performance${qs ? `?${qs}` : ''}`
    );
    return res.data!;
  },

  /**
   * 2) PATCH /dashboard/student/results/probidhan
   */
  async updateStudentProbidhan(
    payload: UpdateStudentProbidhanPayload
  ): Promise<UpdateStudentProbidhanResponse> {
    const res = await apiClient.patch<UpdateStudentProbidhanResponse>(
      '/dashboard/student/results/probidhan',
      payload
    );
    return res.data!;
  },

  /**
   * 3) POST /dashboard/student/results (Upsert Semester GPA)
   */
  async upsertStudentSemesterGpa(
    payload: UpsertStudentSemesterGpaPayload
  ): Promise<UpsertStudentSemesterGpaResponse> {
    const res = await apiClient.post<UpsertStudentSemesterGpaResponse>(
      '/dashboard/student/results',
      payload
    );
    return res.data!;
  },

  /**
   * 4) DELETE /dashboard/student/results/:semester
   */
  async deleteStudentSemesterGpa(semester: number): Promise<DeleteStudentSemesterGpaResponse> {
    const res = await apiClient.delete<DeleteStudentSemesterGpaResponse>(
      `/dashboard/student/results/${semester}`
    );
    return res.data!;
  },

  /**
   * Auto-resolve departmentId from logged-in student's profile:
   * 1. authStore user.studentProfile.department.id
   * 2. secureStorage user.studentProfile.department.id
   * 3. GET /users/profile
   * 4. GET /departments matching department code
   */
  async resolveDepartmentId(departmentCodeHint?: string): Promise<string> {
    const storeUser = useAuthStore.getState().user;
    if (storeUser?.studentProfile?.department?.id) {
      return storeUser.studentProfile.department.id;
    }

    const storedUser = await secureStorage.getUser<AuthUser>();
    if (storedUser?.studentProfile?.department?.id) {
      return storedUser.studentProfile.department.id;
    }

    let code =
      departmentCodeHint ||
      storeUser?.studentProfile?.department?.code ||
      storedUser?.studentProfile?.department?.code;

    try {
      const profileRes = await apiClient.get<{
        studentProfile?: { department?: { id?: string; code?: string }; departmentId?: string };
        departmentId?: string;
      }>('/users/profile');
      const profile = profileRes.data;
      const directId =
        profile?.studentProfile?.department?.id ||
        profile?.studentProfile?.departmentId ||
        profile?.departmentId;
      if (directId) return directId;
      if (!code && profile?.studentProfile?.department?.code) {
        code = profile.studentProfile.department.code;
      }
    } catch {
      // Fallback to /departments lookup
    }

    const deptRes = await apiClient.get<Department[] | { departments?: Department[]; data?: Department[] }>(
      '/departments'
    );
    const raw = deptRes.data;
    const departments: Department[] = Array.isArray(raw)
      ? raw
      : raw?.departments || raw?.data || [];

    if (code) {
      const normalized = code.trim().toLowerCase();
      const matched = departments.find(
        (d) => d.code?.trim().toLowerCase() === normalized || d.name?.trim().toLowerCase() === normalized
      );
      if (matched?.id) return matched.id;
    }

    if (departments.length > 0 && departments[0].id) {
      return departments[0].id;
    }

    throw new Error('Could not resolve student department ID.');
  },
};
