export interface Institute {
  id: string;
  name: string;
  shortName: string;
  code: string;
  logoUrl?: string;
  address?: string;
  departments: Department[];
}

export interface Department {
  id: string;
  name: string;
  code: 'CST' | 'FOOD' | 'ENT' | 'RAC' | string;
  totalStudents?: number;
  totalTeachers?: number;
  status?: 'ACTIVE' | 'INACTIVE';
}

export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type ShiftType = 'FIRST_SHIFT' | 'SECOND_SHIFT';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  instituteId: string;
  instituteName?: string;
  department: string; // e.g. CST
  shift?: ShiftType;
  studentId?: string;
  rollNo?: string;
  registrationNo?: string;
  semester?: number;
  phone?: string;
  designation?: string;
  avatarUrl?: string;
}

export interface AuthTokens {
  token: string;
  refreshToken: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: User;
}

// Student Overview
export interface ClassScheduleItem {
  id: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  roomNo: string;
  startTime: string;
  endTime: string;
  shift: ShiftType;
}

export interface NoticeItem {
  id: string;
  title: string;
  date: string;
  category: 'EXAM' | 'ACADEMIC' | 'ADMIN' | 'GENERAL';
  content?: string;
}

export interface StudentOverview {
  overallAttendancePercentage: number;
  classesToday: ClassScheduleItem[];
  recentNotices: NoticeItem[];
  upcomingExamsCount: number;
  currentSemester: number;
}

// Student Attendance
export interface SubjectAttendance {
  subjectCode: string;
  subjectName: string;
  totalClasses: number;
  attended: number;
  percentage: number;
  absentCount?: number;
  lateCount?: number;
}

// Diary
export interface DiaryEntry {
  id: string;
  subjectId?: string;
  subjectCode?: string;
  subjectName?: string;
  semester: number;
  entryDate: string;
  chapter: string;
  topicsCovered: string;
  nextClassPlan?: string;
  notesUrl?: string;
  hasExamAnnouncement?: boolean;
  examTitle?: string;
  examDate?: string;
  examType?: 'CLASS_TEST' | 'MID_TERM' | 'SEMESTER_FINAL' | 'QUIZ';
  syllabus?: string;
  teacherName?: string;
}

// Student Results
export interface SubjectGrade {
  subjectCode: string;
  subjectName: string;
  credit: number;
  grade: string;
  gradePoint: number;
  continuousScore?: number;
  practicalScore?: number;
  finalScore?: number;
}

export interface SemesterResult {
  semester: number;
  sgpa: number;
  cgpa: number;
  totalCredits: number;
  status: 'PASSED' | 'FAILED' | 'REFERRED';
  subjects: SubjectGrade[];
}

export interface StudentResultsResponse {
  overallCgpa: number;
  currentSemester: number;
  semesters: SemesterResult[];
}

// Teacher Portal
export interface TeacherOverview {
  activeShift: ShiftType;
  assignedSubjects: Array<{
    id: string;
    name: string;
    code: string;
    semester: number;
    shift: ShiftType;
    totalEnrolled: number;
  }>;
  todayClasses: ClassScheduleItem[];
  quickStats: {
    classesConductedToday: number;
    pendingDiaryEntries: number;
    activeStudentsCount: number;
  };
}

export interface StudentRollItem {
  id: string;
  studentId: string;
  rollNo: string;
  name: string;
  avatarUrl?: string;
  department: string;
  semester: number;
  shift: ShiftType;
  previousAttendanceRate?: number;
}

export interface AttendanceRecordPayload {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

export interface SubmitAttendancePayload {
  subjectId: string;
  semester: number;
  shift: ShiftType;
  date: string;
  records: AttendanceRecordPayload[];
}

// Admin Portal
export interface CampusMetrics {
  totalStudents: number;
  totalTeachers: number;
  dailyAttendancePercentage: number;
  departmentCounts: Record<string, number>;
  activeShifts: {
    firstShiftCount: number;
    secondShiftCount: number;
  };
}

export interface AuditLog {
  id: string;
  action: string;
  actorName: string;
  actorRole: UserRole;
  target: string;
  timestamp: string;
  ipAddress?: string;
  status: 'SUCCESS' | 'FAILED' | 'WARNING';
}
