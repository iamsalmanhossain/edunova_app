export type NotificationType =
  | 'RESULT_PUBLISHED'
  | 'LECTURE_NOTE_ADDED'
  | 'EXAM_ANNOUNCED'
  | 'DIARY_ENTRY_ADDED'
  | 'SYSTEM_NOTICE';

export interface AcademicNotification {
  id: string;
  recipientUserId: string;
  senderUserId?: string;
  senderName: string;
  senderRole: string;
  type: NotificationType;
  title: string;
  message: string;
  route: string;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}
