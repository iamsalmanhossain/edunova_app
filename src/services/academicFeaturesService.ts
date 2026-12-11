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
    const res = await apiClient.post<ClassDiaryEntry>('/dashboard/teacher/diary', payload);
    return normalizeDiaryEntry(res.data!);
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
    try {
      const res = await apiClient.patch<ClassDiaryEntry>(`/dashboard/teacher/diary/${id}`, payload);
      return normalizeDiaryEntry(res.data!);
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (
        status === 404 &&
        payload.subjectId &&
        payload.semester &&
        (payload.date || payload.entryDate) &&
        (payload.topicsTaught || payload.topicsCovered)
      ) {
        // Fallback when PATCH /dashboard/teacher/diary/:id is not deployed:
        // create the updated entry first, then remove the old entry.
        const created = await this.createDiaryEntry({
          subjectId: payload.subjectId,
          semester: payload.semester,
          date: (payload.date || payload.entryDate)!,
          chapter: payload.chapter,
          topicsTaught: (payload.topicsTaught || payload.topicsCovered)!,
          nextClassPlan: payload.nextClassPlan,
          classNoteUrl: payload.classNoteUrl || payload.notesUrl,
          classNoteTitle: payload.classNoteTitle || payload.chapter,
          hasExam: payload.hasExam ?? payload.hasExamAnnouncement,
          examTitle: payload.examTitle,
          examDate: payload.examDate,
          examType: payload.examType,
          examSyllabus: payload.examSyllabus || payload.syllabus,
        });
        await this.deleteDiaryEntry(id).catch(() => false);
        return created;
      }
      throw err;
    }
  },

  async deleteDiaryEntry(id: string): Promise<boolean> {
    await apiClient.delete(`/dashboard/teacher/diary/${id}`);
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
