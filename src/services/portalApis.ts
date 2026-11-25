import { studentService } from './studentService';
import { teacherService } from './teacherService';
import { adminService } from './adminService';
import { commonService } from './commonService';
import { academicFeaturesService } from './academicFeaturesService';
import {
  CreateAttendanceSessionPayload,
  CreateDiaryPayload,
  UpdateDiaryPayload,
  SubmitResultPayload,
  BulkSubmitResultsPayload,
} from '../types';

export const studentApi = {
  ...studentService,
  getDiary: (params?: { semester?: number }) =>
    academicFeaturesService.getStudentDiaryEntries(params?.semester),
  getUpcomingReminders: () => academicFeaturesService.getUpcomingReminders(),
};

export const teacherApi = {
  ...teacherService,
  getEligibleStudents: (params: { subjectId: string; semester?: number; shift?: string }) =>
    teacherService.getEligibleAttendanceStudents(params.subjectId, params.semester, params.shift),
  createAttendanceSession: (payload: CreateAttendanceSessionPayload) =>
    teacherService.createAttendanceSession(payload),
  getDiaryList: (params?: { subjectId?: string; semester?: number; shift?: string }) =>
    academicFeaturesService.getTeacherDiaryEntries(params),
  createDiary: (payload: CreateDiaryPayload) =>
    academicFeaturesService.createDiaryEntry(payload),
  updateDiary: (id: string, payload: UpdateDiaryPayload) =>
    academicFeaturesService.updateDiaryEntry(id, payload),
  deleteDiary: (id: string) => academicFeaturesService.deleteDiaryEntry(id),
  submitResult: (payload: SubmitResultPayload) => teacherService.submitResult(payload),
  submitResults: (payload: BulkSubmitResultsPayload) =>
    teacherService.bulkSubmitResults(payload),
  getMasterSubjectOverview: (subjectId: string, semester?: number) =>
    academicFeaturesService.getMasterSubjectOverview(subjectId, semester),
  getAttendanceRegister: (params: { subjectId: string; semester?: number }) =>
    academicFeaturesService.getAttendanceRegister(params),
};

export const adminApi = adminService;
export { commonService, academicFeaturesService };
