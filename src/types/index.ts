export * from './user';
export * from './auth';
export * from './student';
export * from './teacher';
export * from './admin';
export * from './academic-features';
export * from './department';
export * from './institute';
export * from './notification';
export * from './cgpa';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type UserStatus = 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'DEACTIVATED';

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode?: number;
  message?: string;
  data?: T;
  meta?: Record<string, unknown>;
}

export interface UploadResponse {
  url: string;
  secureUrl?: string;
  publicId?: string;
  format?: string;
  resourceType?: string;
  bytes?: number;
  filename?: string;
  size?: number;
}
