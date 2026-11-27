import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Modal,
  Pressable,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import { downloadPdfDirectly } from '../../utils/downloadPdf';
import { StudentDiarySkeleton } from '../../components/ui/Skeleton';
import { Pagination } from '../../components/ui/Pagination';
import {
  BookOpen,
  Bell,
  FileText,
  Search,
  X,
  ChevronDown,
  Check,
  Layers,
  Filter,
  AlertCircle,
  RotateCcw,
  User,
  Calendar,
} from 'lucide-react-native';

const DIARY_PAGE_SIZE = 15;

type EntryCategory = 'ALL' | 'NOTES' | 'EXAMS';

const CATEGORY_OPTIONS: Array<{ value: EntryCategory; label: string }> = [
  { value: 'ALL', label: 'All Entries' },
  { value: 'NOTES', label: 'With Lecture Notes' },
  { value: 'EXAMS', label: 'Exam Alerts' },
];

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

export default function StudentDiary() {
  const { user } = useAuthStore();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | undefined>(undefined);
  const [selectedCategory, setSelectedCategory] = useState<EntryCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  // Fetch current semester diary (backend scopes to student's active semester automatically)
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-diary-current'],
    queryFn: () => studentApi.getDiary(),
  });

  // Fetch current semester overview so enrolled subjects update automatically when semester changes
  const { data: overviewData, refetch: refetchOverview } = useQuery({
    queryKey: ['student-overview-current'],
    queryFn: () => studentApi.getOverview(),
  });

  const currentSemester =
    data?.currentSemester ??
    overviewData?.currentSemester ??
    user?.studentProfile?.semester ??
    1;

  const diaryList = data?.entries || [];

  const subjectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const sub of overviewData?.enrolledSubjects || []) {
      map.set(sub.id, { id: sub.id, name: sub.name, code: sub.code });
    }
    for (const entry of diaryList) {
      const id = entry.subject?.id || entry.subjectId;
      const name = entry.subject?.name || entry.subjectName;
      const code = entry.subject?.code || entry.subjectCode;
      if (id && name && !map.has(id)) {
        map.set(id, { id, name, code: code || 'SUB' });
      }
    }
    return Array.from(map.values());
  }, [overviewData?.enrolledSubjects, diaryList]);

  const notesCount = useMemo(
    () => diaryList.filter((e) => Boolean(e.notesUrl || e.classNoteUrl)).length,
    [diaryList]
  );

  const examAlertsCount = useMemo(
    () => diaryList.filter((e) => Boolean(e.hasExamAnnouncement || e.hasExam)).length,
    [diaryList]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return diaryList.filter((entry) => {
      const entrySubId = entry.subject?.id || entry.subjectId;
      if (selectedSubjectId && entrySubId !== selectedSubjectId) return false;

      if (selectedCategory === 'NOTES' && !(entry.notesUrl || entry.classNoteUrl)) {
        return false;
      }
      if (selectedCategory === 'EXAMS' && !(entry.hasExamAnnouncement || entry.hasExam)) {
        return false;
      }

      if (!q) return true;
      const hay = [
        entry.chapter,
        entry.topicsCovered,
        entry.topicsTaught,
        entry.nextClassPlan,
        entry.subject?.name,
        entry.subject?.code,
        entry.subjectName,
        entry.subjectCode,
        entry.teacherName,
        entry.examTitle,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [diaryList, selectedSubjectId, selectedCategory, searchQuery]);

  const totalItems = filteredEntries.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / DIARY_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedEntries = useMemo(() => {
    const start = (safePage - 1) * DIARY_PAGE_SIZE;
    return filteredEntries.slice(start, start + DIARY_PAGE_SIZE);
  }, [filteredEntries, safePage]);

  const hasActiveFilters =
    Boolean(selectedSubjectId) ||
    selectedCategory !== 'ALL' ||
    searchQuery.trim().length > 0;

  const handleDownloadNotes = async (notesUrl?: string, title?: string) => {
    if (!notesUrl) {
      Alert.alert('Notice', 'No attached lecture notes for this class log.');
      return;
    }
    try {
      await downloadPdfDirectly(notesUrl, title || 'Lecture_Notes');
    } catch (err) {
      Alert.alert(
        'Download Failed',
        err instanceof Error ? err.message : 'Unable to download lecture notes.'
      );
    }
  };

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 12,
          paddingBottom: 105,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
              refetchOverview();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
              Class Diary & Notes
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, lineHeight: 17 }}>
              Daily lecture summaries, topics covered & downloadable notes
            </Text>
          </View>

          <View
            style={{
              backgroundColor: '#ecfdf5',
              borderWidth: 1,
              borderColor: '#cce5d8',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              marginTop: 2,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
              {getOrdinal(currentSemester)} Sem
            </Text>
          </View>
        </View>

        {isLoading ? (
          <StudentDiarySkeleton />
        ) : (
          <>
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
                  {error instanceof Error ? error.message : 'Unable to fetch diary entries.'}
                </Text>
                <TouchableOpacity
                  onPress={() => refetch()}
                  style={{
                    backgroundColor: '#fee2e2',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#991b1b' }}>Retry</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Hero Summary Card */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 22,
                padding: 18,
                marginBottom: 16,
                shadowColor: '#0a4b32',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.16,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '800',
                  color: '#a7f3d0',
                  letterSpacing: 0.8,
                }}
              >
                {getOrdinal(currentSemester).toUpperCase()} SEMESTER STUDY HUB
              </Text>
              <Text
                style={{
                  fontSize: 30,
                  fontWeight: '900',
                  color: '#ffffff',
                  marginTop: 4,
                }}
              >
                {diaryList.length}{' '}
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#a7f3d0' }}>
                  {diaryList.length === 1 ? 'Class Log' : 'Class Logs'}
                </Text>
              </Text>
              <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                {subjectOptions.length} active {subjectOptions.length === 1 ? 'subject' : 'subjects'} in your current semester
              </Text>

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
                    {diaryList.length}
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
                    Notes PDF
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {notesCount}
                  </Text>
                </View>

                <View
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(196, 139, 40, 0.24)',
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

            {/* Dropdown Filters + Search Bar */}
            <View style={{ gap: 10, marginBottom: 16 }}>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setSubjectModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1.2,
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
                            const found = subjectOptions.find((s) => s.id === selectedSubjectId);
                            return found ? `${found.code} • ${found.name}` : 'Selected Subject';
                          })()
                        : 'All Subjects'}
                    </Text>
                  </View>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setCategoryModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: selectedCategory !== 'ALL' ? '#0a4b32' : '#dce3df',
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
                        color: selectedCategory !== 'ALL' ? '#0a4b32' : '#0f1f17',
                        flex: 1,
                      }}
                    >
                      {CATEGORY_OPTIONS.find((c) => c.value === selectedCategory)?.label ||
                        'All Entries'}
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
                  onChangeText={(text) => {
                    setSearchQuery(text);
                    setPage(1);
                  }}
                  placeholder="Search chapter, topic, subject or teacher..."
                  placeholderTextColor="#94a3b8"
                  style={{
                    flex: 1,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                    paddingVertical: 0,
                  }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={16} color="#5a6b62" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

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
                    ? 'No notes or class logs match your current search or filter.'
                    : `Teachers will publish ${getOrdinal(currentSemester)} semester class notes and topics here.`}
                </Text>
                {hasActiveFilters && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedSubjectId(undefined);
                      setSelectedCategory('ALL');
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
                  return (
                    <View
                      key={entry.id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 18,
                        padding: 16,
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: '#e2e8e4',
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                          marginBottom: 8,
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
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32' }}>
                              {subCode}
                            </Text>
                          </View>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32', flexShrink: 1 }}
                          >
                            {subName}
                          </Text>
                        </View>

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Calendar size={12} color="#64748b" />
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#5a6b62' }}>
                            {formatDateLabel(entry.entryDate || entry.date)}
                          </Text>
                        </View>
                      </View>

                      {!!entry.chapter && (
                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
                          {entry.chapter}
                        </Text>
                      )}

                      <Text style={{ fontSize: 13, color: '#3c4e45', marginTop: 4, lineHeight: 19 }}>
                        {entry.topicsCovered || entry.topicsTaught}
                      </Text>

                      {!!entry.nextClassPlan && (
                        <View
                          style={{
                            marginTop: 8,
                            backgroundColor: '#f8faf9',
                            borderRadius: 10,
                            padding: 9,
                            borderWidth: 1,
                            borderColor: '#edf2ef',
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>
                            Next Class Plan:{' '}
                            <Text style={{ fontWeight: '500', color: '#5a6b62' }}>
                              {entry.nextClassPlan}
                            </Text>
                          </Text>
                        </View>
                      )}

                      {(entry.hasExamAnnouncement || entry.hasExam) && (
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
                            gap: 7,
                          }}
                        >
                          <Bell size={14} color="#b45309" style={{ marginTop: 1 }} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 11, fontWeight: '800', color: '#b45309' }}>
                              Exam Alert: {entry.examTitle || 'Upcoming Assessment'} (
                              {formatDateLabel(entry.examDate)})
                            </Text>
                            {!!entry.syllabus && (
                              <Text style={{ fontSize: 11, color: '#92400e', marginTop: 2 }}>
                                Syllabus: {entry.syllabus}
                              </Text>
                            )}
                          </View>
                        </View>
                      )}

                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: 12,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: '#f1f5f9',
                          gap: 8,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
                          <User size={12} color="#64748b" />
                          <Text numberOfLines={1} style={{ fontSize: 11, color: '#64748b', flex: 1 }}>
                            {entry.teacherName || 'Faculty Instructor'}
                          </Text>
                        </View>

                        {!!noteLink && (
                          <TouchableOpacity
                            onPress={() => handleDownloadNotes(noteLink, entry.chapter || subName)}
                            activeOpacity={0.85}
                            style={{
                              backgroundColor: '#0a4b32',
                              paddingVertical: 8,
                              paddingHorizontal: 12,
                              borderRadius: 10,
                              flexDirection: 'row',
                              alignItems: 'center',
                            }}
                          >
                            <FileText size={13} color="#fde68a" />
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: '800',
                                color: '#ffffff',
                                marginLeft: 5,
                              }}
                            >
                              View Lecture Notes
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })}

                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={totalItems}
                  pageSize={DIARY_PAGE_SIZE}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Subject Filter Dropdown Modal */}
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
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 420,
              maxHeight: '75%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              Filter by Subject
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              {getOrdinal(currentSemester)} semester subjects
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                onPress={() => {
                  setSelectedSubjectId(undefined);
                  setPage(1);
                  setSubjectModalOpen(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  backgroundColor: !selectedSubjectId ? '#ecfdf5' : '#f8faf9',
                  borderWidth: 1,
                  borderColor: !selectedSubjectId ? '#0a4b32' : '#edf2ef',
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: !selectedSubjectId ? '#0a4b32' : '#0f1f17',
                  }}
                >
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
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: active ? '#ecfdf5' : '#ffffff',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                      marginBottom: 8,
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: '#0a4b32',
                          marginBottom: 2,
                        }}
                      >
                        {sub.code}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: active ? '#0a4b32' : '#0f1f17',
                        }}
                      >
                        {sub.name}
                      </Text>
                    </View>
                    {active && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Category Filter Dropdown Modal */}
      <Modal
        visible={categoryModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryModalOpen(false)}
      >
        <Pressable
          onPress={() => setCategoryModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 400,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              Filter by Type
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              Choose which diary entries to view
            </Text>

            {CATEGORY_OPTIONS.map((opt) => {
              const active = selectedCategory === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    setSelectedCategory(opt.value);
                    setPage(1);
                    setCategoryModalOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 11,
                    paddingHorizontal: 12,
                    borderRadius: 12,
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
                    {opt.label}
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
