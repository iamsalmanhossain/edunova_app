import { apiClient } from './apiClient';
import { localReadRepo } from '../offline/readRepo';
import { optimisticWrites } from '../offline/optimisticWrites';
import { syncEngine } from '../offline/syncEngine';
import { useSyncStore } from '../store/syncStore';
import {
  SubjectMasterOverviewData,
  CreateDiaryPayload,
  UpdateDiaryPayload,
  ClassDiaryEntry,
  ExamReminderItem,
  AttendanceRegisterData,
} from '../types';

function normalizeDiaryEntry(item: ClassDiaryEntry): ClassDiaryEntry {
  return {
    ...item,
    id: item.logId || item.id,
    logId: item.logId || item.id,
    entryDate: item.entryDate || item.date,
    topicsCovered: item.topicsCovered || item.topicsTaught,
    notesUrl: item.notesUrl || item.classNoteUrl,
    hasExamAnnouncement: item.hasExamAnnouncement ?? item.hasExam,
    syllabus: item.syllabus || item.examSyllabus,
    subject: item.subject || {
      id: item.subjectId,
      name: item.subjectName || 'Subject',
      code: item.subjectCode || 'SUB',
    },
  };
}

export const academicFeaturesService = {
  async getMasterSubjectOverview(
    subjectId: string,
    semester?: number
  ): Promise<SubjectMasterOverviewData> {
    const isOnline = useSyncStore.getState().isOnline;
    if (!isOnline) {
      return localReadRepo.getMasterSubjectOverview(subjectId, semester);
    }

    const query = new URLSearchParams();
    query.set('subjectId', subjectId);
    if (semester) query.set('semester', semester.toString());

    try {
      const res = await apiClient.get<SubjectMasterOverviewData>(
        `/dashboard/teacher/marks/subject-overview?${query.toString()}`
      );
      return res.data!;
    } catch {
      return localReadRepo.getMasterSubjectOverview(subjectId, semester);
    }
  },

  async createDiaryEntry(payload: CreateDiaryPayload): Promise<ClassDiaryEntry> {
    const profile = await localReadRepo.getUserProfile();
    const tp = profile?.teacherProfile;
    const { entry } = await optimisticWrites.createDiaryEntry({
      ...payload,
      shift: tp?.shift || undefined,
      departmentId: tp?.department?.id,
      teacherId: tp?.id,
    });
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return normalizeDiaryEntry(entry);
  },

  async getTeacherDiaryEntries(params?: {
    subjectId?: string;
    semester?: number;
    shift?: string;
  }): Promise<{ entries: ClassDiaryEntry[]; total: number }> {
    const query = new URLSearchParams();
    if (params?.subjectId) query.set('subjectId', params.subjectId);
    if (params?.semester) query.set('semester', params.semester.toString());
    if (params?.shift) query.set('shift', params.shift);

    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await apiClient.get<{ entries?: ClassDiaryEntry[]; total?: number } | ClassDiaryEntry[]>(
      `/dashboard/teacher/diary${qs}`
    );
    const raw = res.data;
    const list = Array.isArray(raw) ? raw : raw?.entries || [];
    return {
      entries: list.map(normalizeDiaryEntry),
      total: (!Array.isArray(raw) && raw?.total) || list.length,
    };
  },

  async updateDiaryEntry(id: string, payload: UpdateDiaryPayload): Promise<ClassDiaryEntry> {
    const { entry } = await optimisticWrites.updateDiaryEntry(id, payload);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return normalizeDiaryEntry(entry);
  },

  async deleteDiaryEntry(id: string): Promise<boolean> {
    await optimisticWrites.deleteDiaryEntry(id);
    await useSyncStore.getState().refreshOutboxState();
    void syncEngine.syncNow({ silent: true });
    return true;
  },

  async getStudentDiaryEntries(
    semester?: number
  ): Promise<{ entries: ClassDiaryEntry[]; total: number; currentSemester?: number }> {
    const qs = semester ? `?semester=${semester}` : '';
    const res = await apiClient.get<{ entries?: ClassDiaryEntry[]; total?: number; currentSemester?: number } | ClassDiaryEntry[]>(
      `/dashboard/student/diary${qs}`
    );
    const fullRes = res as unknown as {
      data?: unknown;
      total?: number;
      currentSemester?: number;
    };
    const raw = res.data;
    const list = Array.isArray(raw)
      ? raw
      : (raw as { entries?: ClassDiaryEntry[]; data?: ClassDiaryEntry[] })?.entries ||
        (raw as { data?: ClassDiaryEntry[] })?.data ||
        [];
    return {
      entries: list.map(normalizeDiaryEntry),
      total:
        (!Array.isArray(raw) && (raw as { total?: number })?.total) ||
        fullRes.total ||
        list.length,
      currentSemester:
        (!Array.isArray(raw) && (raw as { currentSemester?: number })?.currentSemester) ||
        fullRes.currentSemester,
    };
  },

  async getUpcomingReminders(): Promise<ExamReminderItem[]> {
    const res = await apiClient.get<ExamReminderItem[] | { reminders?: ExamReminderItem[] }>(
      '/dashboard/reminders'
    );
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.reminders)) return raw.reminders;
    return [];
  },

  async getAttendanceRegister(params: {
    subjectId: string;
    semester?: number;
  }): Promise<AttendanceRegisterData> {
    const query = new URLSearchParams({ subjectId: params.subjectId });
    if (params.semester) query.set('semester', params.semester.toString());
    const res = await apiClient.get<AttendanceRegisterData>(
      `/dashboard/teacher/attendance/register?${query.toString()}`
    );
    return res.data!;
  },
};
