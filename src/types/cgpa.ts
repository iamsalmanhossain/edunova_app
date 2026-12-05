export interface Probidhan {
  id: string;
  name: string;
  isActive: boolean;
  version: number;
  semesterWeights: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface ProbidhanListResponse {
  message: string;
  probidhans: Probidhan[];
}

export interface ProbidhanSyncResponse {
  upToDate: boolean;
  latestVersion?: number;
  probidhans?: Probidhan[];
}

export interface CgpaSemesterInput {
  semester: number;
  gpa: number;
  isReferred?: boolean;
}

export interface CgpaCalculatePayload {
  probidhanId: string;
  semesters: CgpaSemesterInput[];
  simulated8thGpa?: number;
}

export interface CgpaBreakdownItem {
  semester: number;
  gpa: number;
  weight: number;
  weightedPoints: number;
  isReferred: boolean;
  isSimulated: boolean;
}

export interface CgpaSemesterExtreme {
  semester: number;
  gpa: number;
}

export interface CgpaReferredSummary {
  hasReferred: boolean;
  totalReferred: number;
  referredSemesters: number[];
}

export interface CgpaAnalytics {
  totalCompletedSemesters: number;
  trend: 'improving' | 'declining' | 'stable' | string;
  gpaChangeFromPrevious: number | null;
  highestSemester: CgpaSemesterExtreme | null;
  lowestSemester: CgpaSemesterExtreme | null;
  referredSummary: CgpaReferredSummary;
}

export interface CgpaProbidhanSummary {
  id: string;
  name: string;
  version?: number;
}

export interface CgpaCalculateResponse {
  probidhan: CgpaProbidhanSummary;
  actualCgpa: number;
  projectedCgpa: number;
  projected8thGpaUsed: number;
  is8thSemesterSimulated: boolean;
  totalSubmittedWeight: number;
  totalProjectedWeight: number;
  breakdown: CgpaBreakdownItem[];
  analytics: CgpaAnalytics;
}

export interface CgpaLookupSemester {
  semester: number;
  gpa: number;
  isReferred: boolean;
}

export interface CgpaLookupResponse {
  message: string;
  rollNo: string;
  studentName: string;
  department: string;
  probidhan: {
    id: string;
    name: string;
  };
  semesters: CgpaLookupSemester[];
}

export interface StudentSemesterResultRecord {
  id: string;
  studentId: string;
  departmentId: string;
  probidhanId: string;
  semester: number;
  gpa: number;
  isReferred: boolean;
}

export interface StudentPerformanceStudentInfo {
  id: string;
  name: string;
  rollNo: string;
  registrationNo: string;
  department: string;
  semester: number;
}

export interface StudentPerformanceResponse {
  message: string;
  student: StudentPerformanceStudentInfo;
  probidhan: CgpaProbidhanSummary;
  results: StudentSemesterResultRecord[];
  actualCgpa: number;
  projectedCgpa: number;
  projected8thGpaUsed: number;
  is8thSemesterSimulated: boolean;
  totalSubmittedWeight: number;
  totalProjectedWeight: number;
  breakdown: CgpaBreakdownItem[];
  analytics: CgpaAnalytics;
}

export interface UpdateStudentProbidhanPayload {
  probidhanId: string;
  simulated8thGpa?: number;
}

export interface UpdateStudentProbidhanResponse {
  message: string;
  probidhan: CgpaProbidhanSummary;
  actualCgpa: number;
  projectedCgpa: number;
  projected8thGpaUsed: number;
  is8thSemesterSimulated: boolean;
  totalSubmittedWeight: number;
  totalProjectedWeight: number;
  breakdown: CgpaBreakdownItem[];
  analytics: CgpaAnalytics;
}

export interface UpsertStudentSemesterGpaPayload {
  departmentId: string;
  probidhanId?: string;
  semester: number;
  gpa: number;
  isReferred: boolean;
}

export interface UpsertStudentSemesterGpaResponse {
  message: string;
  result: StudentSemesterResultRecord;
  probidhan: CgpaProbidhanSummary;
  actualCgpa: number;
  projectedCgpa: number;
  breakdown: CgpaBreakdownItem[];
  analytics: CgpaAnalytics;
}

export interface DeleteStudentSemesterGpaResponse {
  message: string;
  semester: number;
}
