import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { useAuthStore } from '@/store/authStore';
import { TeacherDiarySkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import { EditDiaryModal } from '@/components/dashboard/teacher/diary/EditDiaryModal';
import { CreateDiaryModal } from '@/components/dashboard/teacher/diary/CreateDiaryModal';
import { downloadPdfDirectly } from '@/utils/downloadPdf';
import { ClassDiaryEntry } from '@/types';
import {
  Plus,
  Edit2,
  Trash2,
  FileText,
  Bell,
  Search,
  X,
  ChevronDown,
  Check,
  Filter,
  Layers,
  BookOpen,
  Calendar,
  RotateCcw,
  AlertCircle,
} from 'lucide-react-native';

const DIARY_PAGE_SIZE = 15;

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function formatDateLabel(raw?: string): string {
  if (!raw) return '—';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw.split('T')[0];
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TeacherDiaryIndex() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(undefined);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ClassDiaryEntry | null>(null);
  const [feedbackAlert, setFeedbackAlert] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'success' | 'error';
  }>({ visible: false, title: '', message: '', variant: 'success' });
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const { data: overview } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const departmentId =
    overview?.scope?.departmentId ||
    overview?.profile?.department?.id ||
    user?.teacherProfile?.department?.id ||
    '';

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['teacher-diary', selectedSemester, selectedSubjectId],
    queryFn: () =>
      teacherApi.getDiaryList({
        semester: selectedSemester,
        subjectId: selectedSubjectId,
      }),
  });

  const { data: deptSubjects = [] } = useQuery({
    queryKey: ['teacher-diary-subjects', departmentId, selectedSemester],
    queryFn: () => teacherApi.getSubjects(departmentId, selectedSemester),
    enabled: Boolean(departmentId),
  });

  const entries = data?.entries || [];

  const subjectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const sub of deptSubjects) {
      map.set(sub.id, { id: sub.id, name: sub.name, code: sub.code });
    }
    for (const e of entries) {
      const id = e.subject?.id || e.subjectId;
      const name = e.subject?.name || e.subjectName;
      const code = e.subject?.code || e.subjectCode;
      if (id && name && !map.has(id)) {
        map.set(id, { id, name, code: code || 'SUB' });
      }
    }
    return Array.from(map.values());
  }, [deptSubjects, entries]);

  const notesCount = useMemo(
    () => entries.filter((e) => Boolean(e.notesUrl || e.classNoteUrl)).length,
    [entries]
  );
  const examAlertsCount = useMemo(
    () => entries.filter((e) => Boolean(e.hasExamAnnouncement || e.hasExam)).length,
    [entries]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => {
      const hay = [
        entry.chapter,
        entry.topicsCovered,
        entry.topicsTaught,
        entry.nextClassPlan,
        entry.subject?.name,
        entry.subject?.code,
        entry.subjectName,
        entry.subjectCode,
        entry.examTitle,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [entries, searchQuery]);

  const totalItems = filteredEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / DIARY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * DIARY_PAGE_SIZE;
    return filteredEntries.slice(start, start + DIARY_PAGE_SIZE);
  }, [filteredEntries, safePage]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => teacherApi.deleteDiary(id),
    onSuccess: (_res, deletedId) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDeleteTargetId(null);
      queryClient.setQueriesData<{ entries: ClassDiaryEntry[]; total: number }>(
        { queryKey: ['teacher-diary'] },
        (old) => {
          if (!old) return old;
          const nextEntries = old.entries.filter(
            (e) => e.id !== deletedId && e.logId !== deletedId
          );
          return {
            ...old,
            entries: nextEntries,
            total: Math.max(0, (old.total ?? old.entries.length) - 1),
          };
        }
      );
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary'] });
      void queryClient.refetchQueries({ queryKey: ['teacher-diary'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary-recent'] });
      void refetch();
    },
    onError: (err) => {
      setDeleteTargetId(null);
      Alert.alert('Delete Failed', err instanceof Error ? err.message : 'Unable to delete entry.');
    },
  });

  const hasActiveFilters =
    selectedSemester !== undefined || Boolean(selectedSubjectId) || searchQuery.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 6,
          paddingBottom: 110,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {isLoading && entries.length === 0 ? (
          <TeacherDiarySkeleton />
        ) : (
          <>
            {/* Hero Summary Card */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 22,
                padding: 18,
                marginBottom: 16,
                shadowColor: '#0a4b32',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.18,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#a7f3d0', letterSpacing: 0.8 }}>
                    FACULTY CLASS DIARY
                  </Text>
                  <Text style={{ fontSize: 21, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                    Class Diary &amp; Notes
                  </Text>
                  <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                    Publish lecture summaries, PDFs &amp; exam announcements
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setCreateModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: '#d19225',
                    borderWidth: 1,
                    borderColor: '#eab308',
                    paddingHorizontal: 13,
                    paddingVertical: 9,
                    borderRadius: 12,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Plus size={15} color="#ffffff" />
                  <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#ffffff' }}>
                    New Entry
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    borderRadius: 12,
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#a7f3d0' }}>
                    Total Logs
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {entries.length}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(16,185,129,0.16)',
                    borderRadius: 12,
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#6ee7b7' }}>
                    Notes Attached
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {notesCount}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(196,139,40,0.24)',
                    borderRadius: 12,
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#fde68a' }}>
                    Exam Alerts
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {examAlertsCount}
                  </Text>
                </View>
              </View>
            </View>

            {/* Filters + Search */}
            <View style={{ gap: 10, marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setSemesterModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: selectedSemester ? '#0a4b32' : '#dce3df',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 11,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <Filter size={14} color="#0a4b32" />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: selectedSemester ? '#0a4b32' : '#0f1f17',
                        flex: 1,
                      }}
                    >
                      {selectedSemester ? `${getOrdinal(selectedSemester)} Sem` : 'All Semesters'}
                    </Text>
                  </View>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setSubjectModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1.3,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: selectedSubjectId ? '#0a4b32' : '#dce3df',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 11,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <Layers size={14} color="#0a4b32" />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: selectedSubjectId ? '#0a4b32' : '#0f1f17',
                        flex: 1,
                      }}
                    >
                      {selectedSubjectId
                        ? (() => {
                            const f = subjectOptions.find((s) => s.id === selectedSubjectId);
                            return f ? `${f.code} • ${f.name}` : 'Selected Subject';
                          })()
                        : 'All Subjects'}
                    </Text>
                  </View>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: searchQuery ? '#0a4b32' : '#dce3df',
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  height: 44,
                  gap: 8,
                }}
              >
                <Search size={16} color="#5a6b62" />
                <TextInput
                  value={searchQuery}
                  onChangeText={(txt) => {
                    setSearchQuery(txt);
                    setPage(1);
                  }}
                  placeholder="Search chapter, topic or subject..."
                  placeholderTextColor="#94a3b8"
                  style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#0f1f17' }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                  >
                    <X size={16} color="#5a6b62" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {isError && (
              <View
                style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: '#fecaca',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <AlertCircle size={18} color="#dc2626" />
                <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
                  {error instanceof Error ? error.message : 'Unable to load diary entries.'}
                </Text>
              </View>
            )}

            {filteredEntries.length === 0 ? (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 28,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <BookOpen size={34} color="#94a3b8" />
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
                  No Diary Entries Found
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    color: '#5a6b62',
                    marginTop: 4,
                    textAlign: 'center',
                    lineHeight: 17,
                  }}
                >
                  {hasActiveFilters
                    ? 'No diary posts match your selected filter or search.'
                    : 'Tap New Entry above to publish your first lecture log and study notes.'}
                </Text>
                {hasActiveFilters && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedSemester(undefined);
                      setSelectedSubjectId(undefined);
                      setSearchQuery('');
                      setPage(1);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 12,
                      backgroundColor: '#ecfdf5',
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    <RotateCcw size={13} color="#0a4b32" />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                      Reset Filters
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                    paddingHorizontal: 2,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
                    Showing {paginatedEntries.length} of {totalItems} entries
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                    Page {safePage} of {totalPages}
                  </Text>
                </View>

                {paginatedEntries.map((entry) => {
                  const noteLink = entry.notesUrl || entry.classNoteUrl;
                  const subCode = entry.subject?.code || entry.subjectCode || 'SUB';
                  const subName = entry.subject?.name || entry.subjectName || 'Subject';
                  const topicsText = entry.topicsCovered || entry.topicsTaught || '';
                  const isLongTopics = topicsText.length > 130;
                  const isExpanded = Boolean(expandedIds[entry.id]);
                  const hasExamAlert = Boolean(entry.hasExamAnnouncement || entry.hasExam);
                  const examSyllabusText = entry.syllabus || entry.examSyllabus;

                  return (
                    <View
                      key={entry.id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 18,
                        marginBottom: 14,
                        borderWidth: 1,
                        borderColor: hasExamAlert ? '#fde68a' : '#e2e8e4',
                        borderLeftWidth: 4,
                        borderLeftColor: hasExamAlert ? '#d97706' : '#0a4b32',
                        padding: 15,
                        shadowColor: '#0f1f17',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.04,
                        shadowRadius: 6,
                        elevation: 1,
                      }}
                    >
                      {/* Top Meta Row */}
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <View
                          style={{
                            flex: 1,
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            flexWrap: 'wrap',
                          }}
                        >
                          <View
                            style={{
                              backgroundColor: '#ecfdf5',
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                              {subCode} • {getOrdinal(entry.semester)} Sem
                            </Text>
                          </View>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 12.5, fontWeight: '800', color: '#0a4b32', flexShrink: 1 }}
                          >
                            {subName}
                          </Text>
                        </View>

                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#f4f7f5',
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                          }}
                        >
                          <Calendar size={11.5} color="#0a4b32" />
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>
                            {formatDateLabel(entry.entryDate || entry.date)}
                          </Text>
                        </View>
                      </View>

                      {/* Chapter Title */}
                      {!!entry.chapter && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                          <BookOpen size={15} color="#0a4b32" />
                          <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17', flex: 1 }}>
                            {entry.chapter}
                          </Text>
                        </View>
                      )}

                      {/* Topics Covered */}
                      <View style={{ marginTop: 2 }}>
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: '#64748b',
                            letterSpacing: 0.5,
                            marginBottom: 3,
                          }}
                        >
                          TOPICS COVERED
                        </Text>
                        <Text
                          numberOfLines={isLongTopics && !isExpanded ? 3 : undefined}
                          style={{ fontSize: 13, color: '#334155', lineHeight: 19 }}
                        >
                          {topicsText}
                        </Text>
                        {isLongTopics && (
                          <TouchableOpacity
                            onPress={() => toggleExpanded(entry.id)}
                            style={{ alignSelf: 'flex-start', marginTop: 4 }}
                          >
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                              {isExpanded ? 'Show less' : 'Read more'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      {/* Next Class Plan */}
                      {!!entry.nextClassPlan && (
                        <View
                          style={{
                            marginTop: 10,
                            backgroundColor: '#f8faf9',
                            borderRadius: 10,
                            padding: 10,
                            borderLeftWidth: 3,
                            borderLeftColor: '#0a4b32',
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32', letterSpacing: 0.4 }}>
                            NEXT CLASS PLAN
                          </Text>
                          <Text style={{ fontSize: 12, color: '#475569', marginTop: 2, lineHeight: 17 }}>
                            {entry.nextClassPlan}
                          </Text>
                        </View>
                      )}

                      {/* Exam Alert */}
                      {hasExamAlert && (
                        <View
                          style={{
                            marginTop: 10,
                            backgroundColor: '#fef8ec',
                            padding: 10,
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: '#fde68a',
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            gap: 8,
                          }}
                        >
                          <Bell size={14} color="#b45309" style={{ marginTop: 2 }} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#b45309' }}>
                              Exam Alert: {entry.examTitle || 'Assessment'} •{' '}
                              {formatDateLabel(entry.examDate)}
                            </Text>
                            {!!examSyllabusText && (
                              <Text style={{ fontSize: 11, color: '#92400e', marginTop: 2 }}>
                                Syllabus: {examSyllabusText}
                              </Text>
                            )}
                          </View>
                        </View>
                      )}

                      {/* Action Footer */}
                      <View
                        style={{
                          marginTop: 12,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: '#f1f5f9',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <View>
                          {!!noteLink && (
                            <TouchableOpacity
                              onPress={() =>
                                void downloadPdfDirectly(noteLink, entry.chapter || subName)
                              }
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                backgroundColor: '#ecfdf5',
                                borderWidth: 1,
                                borderColor: '#cce5d8',
                                paddingHorizontal: 11,
                                paddingVertical: 6.5,
                                borderRadius: 9,
                                gap: 5,
                              }}
                            >
                              <FileText size={13} color="#0a4b32" />
                              <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                                Download Note
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>

                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => setEditingEntry(entry)}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#f8faf9',
                              borderWidth: 1,
                              borderColor: '#dce3df',
                              paddingHorizontal: 11,
                              paddingVertical: 6.5,
                              borderRadius: 9,
                              gap: 4,
                            }}
                          >
                            <Edit2 size={13} color="#0f1f17" />
                            <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#0f1f17' }}>
                              Edit
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => setDeleteTargetId(entry.logId || entry.id)}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#fff1f2',
                              borderWidth: 1,
                              borderColor: '#fecdd3',
                              paddingHorizontal: 11,
                              paddingVertical: 6.5,
                              borderRadius: 9,
                              gap: 4,
                            }}
                          >
                            <Trash2 size={13} color="#be123c" />
                            <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#be123c' }}>
                              Delete
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}

                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Semester Dropdown Modal */}
      <Modal
        visible={semesterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemesterModalOpen(false)}
      >
        <Pressable
          onPress={() => setSemesterModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Semester
            </Text>
            {[undefined, 1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const active = selectedSemester === sem;
              return (
                <TouchableOpacity
                  key={sem ?? 'all'}
                  onPress={() => {
                    setSelectedSemester(sem);
                    setSelectedSubjectId(undefined);
                    setPage(1);
                    setSemesterModalOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    padding: 11,
                    borderRadius: 10,
                    backgroundColor: active ? '#ecfdf5' : '#ffffff',
                    borderWidth: 1,
                    borderColor: active ? '#0a4b32' : '#e2e8e4',
                    marginBottom: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: active ? '#0a4b32' : '#0f1f17',
                    }}
                  >
                    {sem ? `${getOrdinal(sem)} Semester` : 'All Semesters'}
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Subject Dropdown Modal */}
      <Modal
        visible={subjectModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubjectModalOpen(false)}
      >
        <Pressable
          onPress={() => setSubjectModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 400,
              maxHeight: '75%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Filter by Subject
            </Text>
            <ScrollView showsVerticalScrollIndicator>
              <TouchableOpacity
                onPress={() => {
                  setSelectedSubjectId(undefined);
                  setPage(1);
                  setSubjectModalOpen(false);
                }}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  padding: 11,
                  borderRadius: 10,
                  backgroundColor: !selectedSubjectId ? '#ecfdf5' : '#ffffff',
                  borderWidth: 1,
                  borderColor: !selectedSubjectId ? '#0a4b32' : '#e2e8e4',
                  marginBottom: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                  All Subjects
                </Text>
                {!selectedSubjectId && <Check size={16} color="#0a4b32" />}
              </TouchableOpacity>

              {subjectOptions.map((sub) => {
                const active = selectedSubjectId === sub.id;
                return (
                  <TouchableOpacity
                    key={sub.id}
                    onPress={() => {
                      setSelectedSubjectId(sub.id);
                      setPage(1);
                      setSubjectModalOpen(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 11,
                      borderRadius: 10,
                      backgroundColor: active ? '#ecfdf5' : '#ffffff',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                        {sub.code}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                        {sub.name}
                      </Text>
                    </View>
                    {active && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      <CustomAlertModal
        visible={Boolean(deleteTargetId)}
        title="Delete Diary Entry"
        message="Are you sure you want to delete this class diary post? Students will no longer see it."
        variant="error"
        cancelText="Cancel"
        buttonText={deleteMutation.isPending ? 'Deleting...' : 'Delete'}
        onConfirm={() => {
          if (deleteTargetId) deleteMutation.mutate(deleteTargetId);
        }}
        onClose={() => setDeleteTargetId(null)}
      />

      <CreateDiaryModal
        visible={createModalOpen}
        departmentId={departmentId}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => {
          setPage(1);
          void refetch();
          setFeedbackAlert({
            visible: true,
            title: 'Diary Published',
            message: 'Class diary entry and notes have been shared with students.',
            variant: 'success',
          });
        }}
        onError={(msg) =>
          setFeedbackAlert({
            visible: true,
            title: 'Publish Failed',
            message: msg,
            variant: 'error',
          })
        }
      />

      <EditDiaryModal
        entry={editingEntry}
        onClose={() => setEditingEntry(null)}
        onSuccess={() => {
          void refetch();
          setFeedbackAlert({
            visible: true,
            title: 'Diary Updated',
            message: 'Your class diary entry and attachment have been updated.',
            variant: 'success',
          });
        }}
        onError={(msg) =>
          setFeedbackAlert({
            visible: true,
            title: 'Update Failed',
            message: msg,
            variant: 'error',
          })
        }
      />

      <CustomAlertModal
        visible={feedbackAlert.visible}
        title={feedbackAlert.title}
        message={feedbackAlert.message}
        variant={feedbackAlert.variant}
        buttonText="OK"
        onClose={() => setFeedbackAlert((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}
