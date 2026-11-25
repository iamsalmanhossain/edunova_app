export interface AdminInstituteInfo {
  id: string;
  name: string;
  code: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export interface AdminStudentMetrics {
  total: number;
  active: number;
  pending: number;
  suspended: number;
}

export interface AdminTeacherMetrics {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
}

export interface AdminAcademicMetrics {
  departmentsCount: number;
  subjectsCount: number;
}

export interface PendingTeacherRegistration {
  teacherId: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  shift: string;
  department: string;
  submittedAt: string;
}

export interface RecentAuditActivity {
  id: string;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  performedBy: string;
  role: string;
  timestamp: string;
}

export interface AdminOverviewData {
  institute: AdminInstituteInfo;
  metrics: {
    students: AdminStudentMetrics;
    teachers: AdminTeacherMetrics;
    academics: AdminAcademicMetrics;
  };
  pendingApprovals: PendingTeacherRegistration[];
  recentActivity: RecentAuditActivity[];
}

export type UserAccountStatus = 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'DEACTIVATED';
export type TeacherApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AdminTeacherProfile {
  id: string;
  designation: string;
  shift: string;
  qualification?: string | null;
  bio?: string | null;
  approvalStatus: TeacherApprovalStatus;
  rejectionReason?: string | null;
  approvedAt?: string | null;
  department?: {
    id: string;
    name: string;
    code: string;
  } | null;
  institute?: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export interface AdminTeacherItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  status: UserAccountStatus;
  createdAt: string;
  emailVerifiedAt?: string | null;
  teacherProfile?: AdminTeacherProfile | null;
}

export interface AdminTeachersResponse {
  success: boolean;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  data: AdminTeacherItem[];
}

export interface QueryAdminTeachersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UserAccountStatus;
  approvalStatus?: TeacherApprovalStatus;
  departmentId?: string;
  shift?: 'FIRST' | 'SECOND' | 'FIRST_SHIFT' | 'SECOND_SHIFT';
}

export interface PendingTeacherQueueItem {
  id: string;
  designation: string;
  shift: string;
  approvalStatus: TeacherApprovalStatus;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    createdAt: string;
  };
  institute?: {
    id: string;
    name: string;
    code: string;
  } | null;
  department?: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export interface PendingTeachersResponse {
  teachers: PendingTeacherQueueItem[];
}