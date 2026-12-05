import { create } from 'zustand';
import { OutboxMutationRecord } from '../offline/types';
import { outboxRepo, syncMetadataRepo } from '../offline/syncRepo';

interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  lastSyncTime: string | null;
  pendingCount: number;
  failedCount: number;
  outboxItems: OutboxMutationRecord[];
  lastError: string | null;

  setOnline: (online: boolean) => void;
  setSyncing: (syncing: boolean) => void;
  setLastSyncTime: (iso: string | null) => void;
  setLastError: (err: string | null) => void;
  refreshOutboxState: () => Promise<void>;
  reset: () => void;
}

export const useSyncStore = create<SyncState>((set) => ({
  isOnline: true,
  isSyncing: false,
  lastSyncTime: null,
  pendingCount: 0,
  failedCount: 0,
  outboxItems: [],
  lastError: null,

  setOnline: (isOnline) => set({ isOnline }),
  setSyncing: (isSyncing) => set({ isSyncing }),
  setLastSyncTime: (lastSyncTime) => set({ lastSyncTime }),
  setLastError: (lastError) => set({ lastError }),

  refreshOutboxState: async () => {
    try {
      const [items, lastSyncTime] = await Promise.all([
        outboxRepo.getAllItems(),
        syncMetadataRepo.getLastSyncTime(),
      ]);
      const pendingCount = items.filter((i) => i.status === 'PENDING').length;
      const failedCount = items.filter((i) => i.status === 'FAILED').length;
      set({
        outboxItems: items,
        pendingCount,
        failedCount,
        lastSyncTime,
      });
    } catch (err) {
      console.warn('[SyncStore] Failed to refresh outbox state:', err);
    }
  },

  reset: () =>
    set({
      isSyncing: false,
      lastSyncTime: null,
      pendingCount: 0,
      failedCount: 0,
      outboxItems: [],
      lastError: null,
    }),
}));
