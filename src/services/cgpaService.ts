import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiClient } from './apiClient';
import { secureStorage } from './secureStorage';
import { useAuthStore } from '../store/authStore';
import { useSyncStore } from '../store/syncStore';
import { localReadRepo } from '../offline/readRepo';
import { optimisticWrites } from '../offline/optimisticWrites';
import { syncApplyRepo } from '../offline/syncRepo';
import { syncEngine } from '../offline/syncEngine';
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
    const storedUser = useAuthStore.getState().user || (await secureStorage.getUser<AuthUser>());
    const studentId = storedUser?.studentProfile?.id || '';
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline && studentId) {
      return localReadRepo.getStudentPerformance(studentId, params);
    }

    const query = new URLSearchParams();
    if (params?.simulated8thGpa != null) {
      query.set('simulated8thGpa', params.simulated8thGpa.toFixed(2));
    }
    if (params?.probidhanId) {
      query.set('probidhanId', params.probidhanId);
    }
    const qs = query.toString();
    try {
      const res = await apiClient.get<StudentPerformanceResponse>(
        `/dashboard/student/results/performance${qs ? `?${qs}` : ''}`
      );
      return res.data!;
    } catch (err) {
      if (studentId) {
        return localReadRepo.getStudentPerformance(studentId, params);
      }
      throw err;
    }
  },

  /**
   * 2) PATCH /dashboard/student/results/probidhan (Offline-first optimistic)
   */
  async updateStudentProbidhan(
    payload: UpdateStudentProbidhanPayload
  ): Promise<UpdateStudentProbidhanResponse> {
    const storedUser = useAuthStore.getState().user || (await secureStorage.getUser<AuthUser>());
    const studentId = storedUser?.studentProfile?.id || '';
    await optimisticWrites.selectStudentProbidhan(studentId, payload);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });

    const perf = await localReadRepo.getStudentPerformance(studentId, {
      probidhanId: payload.probidhanId,
      simulated8thGpa: payload.simulated8thGpa,
    });
    return {
      message: 'Probidhan updated',
      probidhan: perf.probidhan,
      actualCgpa: perf.actualCgpa,
      projectedCgpa: perf.projectedCgpa,
      projected8thGpaUsed: perf.projected8thGpaUsed,
      is8thSemesterSimulated: perf.is8thSemesterSimulated,
      totalSubmittedWeight: perf.totalSubmittedWeight,
      totalProjectedWeight: perf.totalProjectedWeight,
      breakdown: perf.breakdown,
      analytics: perf.analytics,
    };
  },

  /**
   * 3) POST /dashboard/student/results (Upsert Semester GPA - Offline-first optimistic)
   */
  async upsertStudentSemesterGpa(
    payload: UpsertStudentSemesterGpaPayload
  ): Promise<UpsertStudentSemesterGpaResponse> {
    const storedUser = useAuthStore.getState().user || (await secureStorage.getUser<AuthUser>());
    const studentId = storedUser?.studentProfile?.id || '';
    const { id } = await optimisticWrites.upsertStudentResult(studentId, payload);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });

    const perf = await localReadRepo.getStudentPerformance(studentId, {
      probidhanId: payload.probidhanId,
    });
    return {
      message: 'Semester GPA saved',
      result: {
        id,
        studentId,
        departmentId: payload.departmentId,
        probidhanId: payload.probidhanId || perf.probidhan.id,
        semester: payload.semester,
        gpa: payload.gpa,
        isReferred: payload.isReferred,
      },
      probidhan: perf.probidhan,
      actualCgpa: perf.actualCgpa,
      projectedCgpa: perf.projectedCgpa,
      breakdown: perf.breakdown,
      analytics: perf.analytics,
    };
  },

  /**
   * 4) DELETE /dashboard/student/results/:semester (Offline-first optimistic)
   */
  async deleteStudentSemesterGpa(semester: number): Promise<DeleteStudentSemesterGpaResponse> {
    const storedUser = useAuthStore.getState().user || (await secureStorage.getUser<AuthUser>());
    const studentId = storedUser?.studentProfile?.id || '';
    await optimisticWrites.deleteStudentResult(studentId, semester);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return {
      message: 'Semester GPA deleted',
      semester,
    };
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

    const localDepts = await localReadRepo.getDepartments();
    if (localDepts.length > 0) {
      if (code) {
        const normalized = code.trim().toLowerCase();
        const matched = localDepts.find(
          (d) => d.code?.trim().toLowerCase() === normalized || d.name?.trim().toLowerCase() === normalized
        );
        if (matched?.id) return matched.id;
      }
      if (localDepts[0].id) return localDepts[0].id;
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
