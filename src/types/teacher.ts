export interface TeacherUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: string;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  instituteId: string;
  departmentId?: string | null;
  shift?: 'FIRST_SHIFT' | 'SECOND_SHIFT' | null;
  designation?: string | null;
  qualification?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  bloodGroup?: string | null;
  bio?: string | null;
  approvalStatus?: string;
  user: TeacherUser;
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

export interface TeacherResponse {
  success: boolean;
  data: TeacherProfile[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface TeacherScope {
  instituteId: string;
  instituteName?: string;
  departmentId: string;
  departmentName?: string;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
}

export interface TeacherOverviewProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  designation?: string | null;
  qualification?: string | null;
  bio?: string | null;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  institute?: {
    id: string;
    name: string;
    code?: string;
  } | null;
  department?: {
    id: string;
    name: string;
    code?: string;
  } | null;
}

export interface TeacherDashboardOverviewData {
  profile: TeacherOverviewProfile;
  scope: TeacherScope;
  overview: {
    totalStudents: number;
    assignedClasses: number;
    todaysClasses: Array<{
      time: string;
      subject: string;
      semester: string;
      department: string;
      room: string;
      studentsCount: number;
    }>;
    upcomingClasses: unknown[];
    pendingAssignmentEvaluations: number;
    pendingTasks: {
      pendingEvaluations: number;
      pendingAttendanceCount: number;
      hasPendingProfileApproval: boolean;
    };
  };
}

export interface TeacherStudentItem {
  id: string;
  rollNo: string;
  registrationNo?: string | null;
  semester: number;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  session?: string | null;
  gender?: string | null;
  bloodGroup?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  address?: string | null;
  createdAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    avatarUrl?: string | null;
    status: string;
  };
  department?: {
    id: string;
    name: string;
    code?: string;
  };
  institute?: {
    id: string;
    name: string;
    code?: string;
  };
}

export interface QueryTeacherStudentsParams {
  semester?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface TeacherStudentsResponse {
  data: TeacherStudentItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    scope: TeacherScope;
  };
}

export interface TeacherSubject {
  id: string;
  name: string;
  code: string;
  semester: number;
  credit?: string | number;
  departmentId?: string;
}

export interface AttendanceEligibleStudent {
  id: string;
  userId: string;
  instituteId: string;
  departmentId: string;
  rollNo: string;
  registrationNo?: string | null;
  semester: number;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  session?: string | null;
  isClaimed?: boolean;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    avatarUrl?: string | null;
  };
}

export interface EligibleAttendanceResponse {
  subject: {
    id: string;
    name: string;
    code: string;
    semester: number;
  };
  semester: number;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  students: AttendanceEligibleStudent[];
  totalEligible: number;
}

export interface AttendanceRecordItem {
  studentId: string;
  status: 'PRESENT' | 'ABSENT';
  remarks?: string;
}

export interface CreateAttendanceSessionPayload {
  subjectId: string;
  semester: number;
  date: string;
  type?: 'THEORY' | 'PRACTICAL' | 'LAB';
  remarks?: string;
  records: AttendanceRecordItem[];
}

export interface AttendanceSessionHistoryItem {
  id: string;
  date: string;
  type: 'THEORY' | 'PRACTICAL';
  semester: number;
  shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';
  status: 'FINALIZED' | 'PENDING';
  remarks?: string | null;
  createdAt: string;
  presentCount?: number;
  totalCount?: number;
  subject: {
    id: string;
    name: string;
    code: string;
    semester: number;
  };
  teacher?: {
    id: string;
    designation?: string | null;
    user: {
      id: string;
      name: string;
    };
  };
  _count: {
    records: number;
  };
}

export interface AttendanceSessionDetailRecord {
  id: string;
  status: 'PRESENT' | 'ABSENT';
  remarks?: string | null;
  student: {
    id: string;
    rollNo: string;
    registrationNo?: string | null;
    semester: number;
    shift: string;
    user: {
      id: string;
      name: string;
      email: string;
      phone?: string | null;
    };
  };
}

export interface AttendanceSessionDetailData {
  session: {
    id: string;
    date: string;
    type: 'THEORY' | 'PRACTICAL';
    semester: number;
    shift: 'FIRST_SHIFT' | 'SECOND_SHIFT';