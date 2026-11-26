import { StudentProfileData, TeacherProfileData, ShiftType, GenderType, UserRole } from './user';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface StudentRegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  instituteId: string;
  departmentId: string;
  rollNo: string;
  registrationNo?: string;
  semester: number;
  shift: ShiftType;
  session?: string;
  gender?: GenderType;
}

export interface TeacherRegisterPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  instituteId: string;
  departmentId: string;
  shift: ShiftType;
  designation?: string;
  qualification?: string;
  gender?: GenderType;
}

export interface ClaimStudentAccountPayload {
  departmentId: string;
  shift: 'FIRST' | 'SECOND' | 'FIRST_SHIFT' | 'SECOND_SHIFT';
  rollNo: string;
  name?: string;
  email: string;
  password: string;
  phone?: string;
  registrationNo?: string;
}

export interface ClaimStudentAccountResponse {
  success: boolean;
  message: string;
  data: {
    student: {
      id: string;
      userId: string;
      rollNo: string;
      registrationNo?: string;
      semester: number;
      shift: string;
      isClaimed: boolean;
      user: {
        id: string;
        name: string;
        email: string;
        phone?: string;
        role: 'STUDENT';
        status: string;
      };
      department: {
        id: string;
        name: string;
        code: string;
      };
      institute: {
        id: string;
        name: string;
        code: string;
// step 1/2
