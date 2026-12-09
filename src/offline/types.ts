export type SyncMutationAction =
  | 'MARK_ATTENDANCE'
  | 'PRE_ENROLL_STUDENTS'
  | 'CREATE_EXAM'
  | 'SAVE_MARKS'
  | 'PUBLISH_RESULT'
  | 'DELETE_EXAM'
  | 'CREATE_DIARY_ENTRY'
  | 'UPDATE_DIARY_ENTRY'
  | 'DELETE_DIARY_ENTRY'
  | 'SELECT_STUDENT_PROBIDHAN'
  | 'UPSERT_STUDENT_RESULT'
  | 'DELETE_STUDENT_RESULT'
  | 'UPDATE_STUDENT_PROFILE'
  | 'UPDATE_USER_PROFILE'
  | 'MARK_NOTIFICATION_READ'
  | 'MARK_ALL_NOTIFICATIONS_READ'
  | 'DELETE_NOTIFICATION';

export type OutboxStatus = 'PENDING' | 'FAILED';

export interface OutboxMutationRecord {
  clientMutationId: string;
  action: SyncMutationAction;
  payload: Record<string, unknown>;
  clientTimestamp: string;
  status: OutboxStatus;
  error?: string | null;
  retryCount: number;
  createdAt: number;
}

export interface SyncPushMutationPayload {
  clientMutationId: string;
  action: SyncMutationAction;
  payload: Record<string, unknown>;
  clientTimestamp: string;
}

export interface SyncPushRequest {
  mutations: SyncPushMutationPayload[];
}

export type SyncPushItemStatus = 'APPLIED' | 'ALREADY_PROCESSED' | 'FAILED';

export interface SyncPushResultItem {
  clientMutationId: string;
  action: SyncMutationAction | string;
  status: SyncPushItemStatus;
  error?: string;
}

export interface SyncPushResponse {
  serverTime: string;
  results: SyncPushResultItem[];
}

export interface SyncChangesPayload {
  subjects?: Array<Record<string, unknown>>;
  students?: Array<Record<string, unknown>>;
  attendanceSessions?: Array<Record<string, unknown>>;
  attendanceRecords?: Array<Record<string, unknown>>;
  exams?: Array<Record<string, unknown>>;
  studentMarks?: Array<Record<string, unknown>>;
  profile?: Record<string, unknown> | null;
  diaryEntries?: Array<Record<string, unknown>>;
  notifications?: Array<Record<string, unknown>>;
  probidhans?: Array<Record<string, unknown>>;
  studentResults?: Array<Record<string, unknown>>;
  departments?: Array<Record<string, unknown>>;
  institutes?: Array<Record<string, unknown>>;
}

export interface SyncPullResponse {
  serverTime: string;
  since?: string | null;
  changes: SyncChangesPayload;
}
