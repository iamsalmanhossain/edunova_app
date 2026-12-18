import { AppState, type NativeEventSubscription } from 'react-native';
import * as Network from 'expo-network';
import type { QueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/apiClient';
import { secureStorage } from '../services/secureStorage';
import { useSyncStore } from '../store/syncStore';
import { outboxRepo, syncApplyRepo, syncMetadataRepo } from './syncRepo';
import { OutboxMutationRecord, SyncPullResponse, SyncPushResponse } from './types';

async function pushProfileFallback(mutation: OutboxMutationRecord): Promise<boolean> {
  if (mutation.action !== 'UPDATE_STUDENT_PROFILE' && mutation.action !== 'UPDATE_USER_PROFILE') {
    return false;
  }
  try {
    const { studentId: _sid, userId: _uid, ...restPayload } = mutation.payload;
    await apiClient.patch('/users/profile', restPayload);
    return true;
  } catch {
    return false;
  }
}

let activeSyncPromise: Promise<boolean> | null = null;
let networkSubscription: { remove: () => void } | null = null;
let appStateSubscription: NativeEventSubscription | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let lastKnownOnline: boolean | null = null;
let registeredQueryClient: QueryClient | null = null;

export function setSyncQueryClient(qc: QueryClient): void {
  registeredQueryClient = qc;
}

function unwrapData<T>(res: { data?: T } | T): T {
  if (res && typeof res === 'object' && 'data' in res && (res as { data?: T }).data !== undefined) {
    return (res as { data: T }).data;
  }
  return res as T;
}

function computeIsOnline(state: Network.NetworkState): boolean {
  return Boolean(state.isConnected) && state.isInternetReachable !== false;
}

async function checkConnectivity(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    const online = computeIsOnline(state);
    useSyncStore.getState().setOnline(online);
    lastKnownOnline = online;
    return online;
  } catch {
    return true;
  }
}

function invalidateSyncedQueries(): void {
  if (!registeredQueryClient) return;
  const keysToInvalidate = [
    ['teacher-att-subjects'],
    ['teacher-eligible-students'],
    ['teacher-subject-sessions-check'],
    ['teacher-att-history'],
    ['teacher-attendance-stats'],
    ['teacher-att-register'],
    ['teacher-all-students'],
    ['teacher-marks-subjects'],
    ['teacher-marks-students'],
    ['teacher-results'],
    ['teacher-results-summary'],
    ['teacher-result-detail'],
    ['teacher-overview'],
    ['student-attendance-stats'],
    ['student-attendance-history'],
    ['student-results'],
    ['student-result-detail'],
    ['student-overview'],
    ['student-my-profile'],
    ['student-cgpa-performance'],
    ['student-diary'],
    ['teacher-diary'],
    ['probidhans'],
    ['notifications'],
    ['notifications-unread'],
    ['user-profile'],
    ['reminders'],
  ];
  for (const queryKey of keysToInvalidate) {
    void registeredQueryClient.invalidateQueries({ queryKey });
  }
}

export const syncEngine = {
  /**
   * Runs a full Push-first then Pull-second sync cycle.
   * Safe to call repeatedly; concurrent calls share the in-flight promise.
   */
  async syncNow(options?: { silent?: boolean }): Promise<boolean> {
    if (activeSyncPromise) {
      return activeSyncPromise;
    }

    activeSyncPromise = (async () => {
      const store = useSyncStore.getState();
      try {
        const token = await secureStorage.getAccessToken();
        const refresh = await secureStorage.getRefreshToken();
        if (!token && !refresh) {
          return false;
        }

        const online = await checkConnectivity();
        if (!online) {
          await store.refreshOutboxState();
          return false;
        }

        store.setSyncing(true);
        if (!options?.silent) {
          store.setLastError(null);
        }

        // 1. PUSH FIRST (FIFO batches of up to 100)
        while (true) {
          const batch = await outboxRepo.getPendingBatch(100);
          if (batch.length === 0) break;

          let results: SyncPushResponse['results'] = [];
          try {
            const pushRes = await apiClient.post<SyncPushResponse>('/sync/push', {
              mutations: batch.map((m) => ({
                clientMutationId: m.clientMutationId,
                action: m.action,
                payload: m.payload,
                clientTimestamp: m.clientTimestamp,
              })),
            });

            const payload = unwrapData<SyncPushResponse>(pushRes);
            results = payload?.results || [];
          } catch (pushErr) {
            // If /sync/push rejects a batch containing profile updates (e.g. 400/422),
            // attempt direct PATCH /users/profile fallback for those profile mutations.
            const recoveredIds: string[] = [];
            for (const m of batch) {
              if (await pushProfileFallback(m)) {
                recoveredIds.push(m.clientMutationId);
              }
            }
            if (recoveredIds.length > 0) {
              await outboxRepo.removeByIds(recoveredIds);
              if (recoveredIds.length === batch.length) {
                continue;
              }
            }
            throw pushErr;
          }
          const appliedIds: string[] = [];

          for (const item of results) {
            if (item.status === 'APPLIED' || item.status === 'ALREADY_PROCESSED') {
              appliedIds.push(item.clientMutationId);
            } else if (item.status === 'FAILED') {
              const matched = batch.find((m) => m.clientMutationId === item.clientMutationId);
              const recovered = matched ? await pushProfileFallback(matched) : false;
              if (recovered) {
                appliedIds.push(item.clientMutationId);
              } else {
                await outboxRepo.markFailed(
                  item.clientMutationId,
                  item.error || 'Server rejected this change.'
                );
              }
            }
          }

          if (appliedIds.length > 0) {
            await outboxRepo.removeByIds(appliedIds);
          }

          // If backend returned fewer results than batch size without marking them,
          // break to avoid an infinite loop.
          if (results.length === 0 || batch.length < 100) {
            break;
          }
        }

        // 2. PULL SECOND (only if no pending local mutations remain)
        const remainingCounts = await outboxRepo.getCounts();
        if (remainingCounts.pendingCount === 0) {
          const lastSyncTime = await syncMetadataRepo.getLastSyncTime();
          const pullUrl = lastSyncTime
            ? `/sync/pull?since=${encodeURIComponent(lastSyncTime)}`
            : '/sync/pull';
          const pullRes = await apiClient.get<SyncPullResponse>(pullUrl);
          const pullData = unwrapData<SyncPullResponse>(pullRes);

          if (pullData && pullData.changes) {
            await syncApplyRepo.applyPullChanges(
              pullData.changes,
              pullData.serverTime || new Date().toISOString()
            );
          }
        }

        await store.refreshOutboxState();
        store.setLastError(null);
        invalidateSyncedQueries();
        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Sync failed. Will retry later.';
        store.setLastError(message);
        await store.refreshOutboxState();
        return false;
      } finally {
        store.setSyncing(false);
        activeSyncPromise = null;
      }
    })();

    return activeSyncPromise;
  },

  /**
   * Starts listening for network transitions (offline -> online) to auto-sync.
   */
  startNetworkListener(): void {
    if (networkSubscription) return;

    void checkConnectivity().then((online) => {
      if (online) {
        void syncEngine.syncNow({ silent: true });
      }
    });

    networkSubscription = Network.addNetworkStateListener((state) => {
      const isNowOnline = computeIsOnline(state);
      const wasOffline = lastKnownOnline === false;
      lastKnownOnline = isNowOnline;
      useSyncStore.getState().setOnline(isNowOnline);

      if (isNowOnline) {
        void (async () => {
          if (wasOffline) {
            await outboxRepo.retryAllFailed();
          }
          const pending = await outboxRepo.getPendingBatch(1);
          if (wasOffline || pending.length > 0) {
            const ok = await syncEngine.syncNow({ silent: true });
            if (!ok && pending.length > 0) {
              if (retryTimer) clearTimeout(retryTimer);
              retryTimer = setTimeout(() => {
                void syncEngine.syncNow({ silent: true });
              }, 2000);
            }
          }
        })();
      }
    });

    appStateSubscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void checkConnectivity().then((online) => {
          if (online) {
            void outboxRepo.getPendingBatch(1).then((pending) => {
              if (pending.length > 0) {
                void syncEngine.syncNow({ silent: true });
              }
            });
          }
        });
      }
    });
  },

  stopNetworkListener(): void {
    if (networkSubscription) {
      networkSubscription.remove();
      networkSubscription = null;
    }
    if (appStateSubscription) {
      appStateSubscription.remove();
      appStateSubscription = null;
    }
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  },

  async retryMutation(clientMutationId: string): Promise<void> {
    await outboxRepo.retryItem(clientMutationId);
    await useSyncStore.getState().refreshOutboxState();
    await this.syncNow();
  },

  async retryAllFailed(): Promise<void> {
    await outboxRepo.retryAllFailed();
    await useSyncStore.getState().refreshOutboxState();
    await this.syncNow();
  },

  async discardMutation(clientMutationId: string): Promise<void> {
    await outboxRepo.discardItem(clientMutationId);
    await useSyncStore.getState().refreshOutboxState();
  },
};
