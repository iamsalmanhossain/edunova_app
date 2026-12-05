import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Pressable,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { studentApi } from '@/services/portalApis';
import { syncEngine } from '@/offline/syncEngine';
import { useAuthStore } from '@/store/authStore';
import {
  downloadPdfDirectly,
  isDeviceOnlineForDownload,
  showOfflinePdfAlert,
} from '@/utils/downloadPdf';
import { StudentResultsSkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
import {
  Award,
  Download,
  ChevronDown,
  Check,
  AlertCircle,
  Filter,
  Eye,
  X,
  User,
  Calendar,
  BookOpen,
  RotateCcw,
  Search,
  Layers,
  Calculator,
} from 'lucide-react-native';

const RESULTS_PAGE_SIZE = 15;

const EXAM_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'ALL', label: 'All Exam Types' },
  { value: 'CLASS_TEST', label: 'Class Test' },
  { value: 'MIDTERM', label: 'Midterm' },
  { value: 'FINAL', label: 'Final Exam' },
  { value: 'PRACTICAL', label: 'Practical' },
  { value: 'QUIZ', label: 'Quiz' },
];

function formatExamType(raw?: string): string {
  if (!raw) return 'EXAM';
  return raw.replace(/_/g, ' ');
}

function formatDate(raw?: string | null): string {
  if (!raw) return '—';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.split('T')[0];
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function StudentResults() {
  const { user } = useAuthStore();
  const defaultSemester = user?.studentProfile?.semester ?? undefined;
  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(defaultSemester);
  const [selectedExamType, setSelectedExamType] = useState<string>('ALL');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterModalOpen, setSemesterModalOpen] = useState(false);
  const [examTypeModalOpen, setExamTypeModalOpen] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [detailExamId, setDetailExamId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-results', selectedSemester, selectedExamType, selectedSubjectId],
    queryFn: () =>
      studentApi.getResults({
        semester: selectedSemester,
        subjectId: selectedSubjectId,
        examType: selectedExamType === 'ALL' ? undefined : selectedExamType,
      }),
  });

  const { data: overviewData } = useQuery({
    queryKey: ['student-overview', selectedSemester],
    queryFn: () => studentApi.getOverview(selectedSemester),
  });

  const { data: detailData, isLoading: loadingDetail } = useQuery({
    queryKey: ['student-result-detail', detailExamId],
    queryFn: () => studentApi.getResultDetails(detailExamId!),
    enabled: Boolean(detailExamId),
  });

  const rawResults = data?.results || [];
  const stats = data?.stats;

  const subjectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code: string }>();
    for (const sub of overviewData?.enrolledSubjects || []) {
      map.set(sub.id, { id: sub.id, name: sub.name, code: sub.code });
    }
    for (const r of rawResults) {
      if (r.subject?.id && !map.has(r.subject.id)) {
        map.set(r.subject.id, {
          id: r.subject.id,
          name: r.subject.name,
          code: r.subject.code,
        });
      }
    }
    return Array.from(map.values());
  }, [overviewData?.enrolledSubjects, rawResults]);

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawResults;
    return rawResults.filter((item) => {
      const hay = [
        item.examName,
        item.examType,
        item.subject?.name,
        item.subject?.code,
        item.teacherName,
        item.grade,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [rawResults, searchQuery]);

  const totalItems = filteredResults.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / RESULTS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedResults = useMemo(() => {
    const start = (safePage - 1) * RESULTS_PAGE_SIZE;
    return filteredResults.slice(start, start + RESULTS_PAGE_SIZE);
  }, [filteredResults, safePage]);

  const handleDownloadPdf = async (examId: string, examTitle: string) => {
    if (!(await isDeviceOnlineForDownload())) {
      showOfflinePdfAlert();
      return;
    }
    try {
      const pdfUrl = await studentApi.getResultPdfUrl(examId);
      await downloadPdfDirectly(pdfUrl, `${examTitle}_Marksheet`);
    } catch (err) {
      Alert.alert(
        'Download Error',
        err instanceof Error ? err.message : 'Unable to download PDF mark sheet.'
      );
    }
  };

  const gpa = stats?.gpa ?? 0;
  const passedCount = stats?.passedCount ?? 0;
  const failedCount = stats?.failedCount ?? 0;
  const totalSubjects = stats?.totalSubjects ?? rawResults.length;
  const hasActiveFilters =
    selectedSemester !== defaultSemester ||
    selectedExamType !== 'ALL' ||
    Boolean(selectedSubjectId) ||
    searchQuery.trim().length > 0;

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
              void syncEngine.syncNow().then(() => refetch());
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* Header */}
        <View
          style={{
            marginBottom: 14,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
              Academic Transcripts
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, lineHeight: 17 }}>
              Published examination scores, GPA standing & official mark sheets
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.navigate('/(student)/cgpa')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#0a4b32',
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 12,
            }}
          >
            <Calculator size={15} color="#c48b28" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
              CGPA Calc
            </Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <StudentResultsSkeleton />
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
                  {error instanceof Error ? error.message : 'Unable to load results.'}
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

            {/* Hero GPA Summary Card */}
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
              <View>
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: '#a7f3d0',
                    letterSpacing: 0.8,
                  }}
                >
                  {selectedSemester
                    ? `SEMESTER ${selectedSemester} GPA STANDING`
                    : 'OVERALL GPA STANDING'}
                </Text>
                <Text
                  style={{
                    fontSize: 34,
                    fontWeight: '900',
                    color: '#ffffff',
                    marginTop: 4,
                  }}
                >
                  {gpa.toFixed(2)}{' '}
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#a7f3d0' }}>
                    / 4.00
                  </Text>
                </Text>
                <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                  {totalSubjects > 0
                    ? `Based on ${totalSubjects} published ${totalSubjects === 1 ? 'evaluation' : 'evaluations'}`
                    : 'Awaiting published examination marks'}
                </Text>
              </View>

              {/* 3 Mini Summary Tiles */}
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
                    Published
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {totalSubjects}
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
                    Passed
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {passedCount}
                  </Text>
                </View>
                <View
                  style={{
                    flex: 1,
                    backgroundColor: 'rgba(244,63,94,0.18)',
                    borderRadius: 12,
                    paddingVertical: 9,
                    paddingHorizontal: 10,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#fda4af' }}>
                    Failed
                  </Text>
                  <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                    {failedCount}
                  </Text>
                </View>
              </View>
            </View>

            {/* Dropdown Filters + Search Bar */}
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
                      {selectedSemester ? `Semester ${selectedSemester}` : 'All Semesters'}
                    </Text>
                  </View>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setExamTypeModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: selectedExamType !== 'ALL' ? '#0a4b32' : '#dce3df',
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 11,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
                    <BookOpen size={14} color="#0a4b32" />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: selectedExamType !== 'ALL' ? '#0a4b32' : '#0f1f17',
                        flex: 1,
                      }}
                    >
                      {EXAM_TYPE_OPTIONS.find((o) => o.value === selectedExamType)?.label ||
                        'All Exam Types'}
                    </Text>
                  </View>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={() => setSubjectModalOpen(true)}
                activeOpacity={0.85}
                style={{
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
                  placeholder="Search exam, subject code or name..."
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

            {filteredResults.length === 0 ? (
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
                <Award size={32} color="#94a3b8" />
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
                  No Published Results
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
                    ? 'No results match your current search or filter.'
                    : 'Midterm, class tests, and final exam grades will appear here as soon as teachers publish them.'}
                </Text>
                {hasActiveFilters && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedSemester(defaultSemester);
                      setSelectedExamType('ALL');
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
                    Showing {paginatedResults.length} of {totalItems} results
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                    Page {safePage} of {totalPages}
                  </Text>
                </View>

                {paginatedResults.map((exam) => {
                  const isPassed = exam.grade !== 'F' && exam.percentage >= 40;
                  return (
                    <View
                      key={exam.markId || exam.examId}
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
                          gap: 10,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 6,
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
                                {formatExamType(exam.examType)}
                              </Text>
                            </View>
                            <View
                              style={{
                                backgroundColor: '#f1f5f9',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>
                                {exam.subject.code} • Sem {exam.semester}
                              </Text>
                            </View>
                          </View>

                          <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
                            {exam.examName}
                          </Text>
                          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                            {exam.subject.name}
                          </Text>
                        </View>

                        <View
                          style={{
                            backgroundColor: isPassed ? '#ecfdf5' : '#fff1f2',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 10,
                            alignItems: 'flex-end',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '900',
                              color: isPassed ? '#047857' : '#b91c1c',
                            }}
                          >
                            {exam.obtainedMarks}/{exam.totalMarks}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '700',
                              color: isPassed ? '#047857' : '#b91c1c',
                              marginTop: 1,
                            }}
                          >
                            {Number(exam.percentage || 0).toFixed(0)}%
                          </Text>
                        </View>
                      </View>

                      {/* Progress Bar */}
                      <View
                        style={{
                          height: 6,
                          backgroundColor: '#f1f5f9',
                          borderRadius: 3,
                          marginTop: 12,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${Math.min(100, Math.max(0, Number(exam.percentage || 0)))}%`,
                            backgroundColor: isPassed ? '#0a4b32' : '#f43f5e',
                            borderRadius: 3,
                          }}
                        />
                      </View>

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
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, color: '#5a6b62' }}>
                            Grade:{' '}
                            <Text
                              style={{
                                fontWeight: '900',
                                color: isPassed ? '#0a4b32' : '#f43f5e',
                              }}
                            >
                              {exam.grade} ({exam.gradePoint.toFixed(2)})
                            </Text>
                          </Text>
                          {exam.publishedAt && (
                            <Text style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                              Published {formatDate(exam.publishedAt)}
                            </Text>
                          )}
                        </View>

                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => setDetailExamId(exam.examId)}
                            activeOpacity={0.8}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#f0f7f3',
                              borderWidth: 1,
                              borderColor: '#cde2d6',
                              paddingHorizontal: 10,
                              paddingVertical: 7,
                              borderRadius: 9,
                            }}
                          >
                            <Eye size={13} color="#0a4b32" />
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: '800',
                                color: '#0a4b32',
                                marginLeft: 4,
                              }}
                            >
                              Details
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => handleDownloadPdf(exam.examId, exam.examName)}
                            activeOpacity={0.8}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#0a4b32',
                              paddingHorizontal: 10,
                              paddingVertical: 7,
                              borderRadius: 9,
                            }}
                          >
                            <Download size={13} color="#ffffff" />
                            <Text
                              style={{
                                fontSize: 11,
                                fontWeight: '800',
                                color: '#ffffff',
                                marginLeft: 4,
                              }}
                            >
                              PDF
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
                  totalItems={totalItems}
                  pageSize={RESULTS_PAGE_SIZE}
                  onPageChange={(nextPage) => setPage(nextPage)}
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
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 400,
              maxHeight: '75%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              Select Semester
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              Filter transcripts by academic semester
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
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
                      {sem ? `Semester ${sem}` : 'All Semesters'}
                    </Text>
                    {active && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Exam Type Dropdown Modal */}
      <Modal
        visible={examTypeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExamTypeModalOpen(false)}
      >
        <Pressable
          onPress={() => setExamTypeModalOpen(false)}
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
              maxHeight: '75%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              Select Exam Type
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              Filter transcripts by evaluation category
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              {EXAM_TYPE_OPTIONS.map((opt) => {
                const active = selectedExamType === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => {
                      setSelectedExamType(opt.value);
                      setPage(1);
                      setExamTypeModalOpen(false);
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
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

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
              Select Subject
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              Filter transcripts by subject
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

      {/* Individual Result Details Modal */}
      <Modal
        visible={Boolean(detailExamId)}
        transparent
        animationType="fade"
        onRequestClose={() => setDetailExamId(null)}
      >
        <Pressable
          onPress={() => setDetailExamId(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 440,
              backgroundColor: '#ffffff',
              borderRadius: 22,
              padding: 18,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Evaluation Details
              </Text>
              <TouchableOpacity
                onPress={() => setDetailExamId(null)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} color="#334155" />
              </TouchableOpacity>
            </View>

            {loadingDetail ? (
              <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0a4b32" />
                <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
                  Loading evaluation sheet...
                </Text>
              </View>
            ) : detailData ? (
              <View style={{ gap: 12 }}>
                <View
                  style={{
                    backgroundColor: '#0a4b32',
                    borderRadius: 16,
                    padding: 14,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#a7f3d0' }}>
                      {formatExamType(detailData.examType)}
                    </Text>
                    <Text
                      style={{ fontSize: 16, fontWeight: '900', color: '#ffffff', marginTop: 2 }}
                    >
                      {detailData.examName}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                      {detailData.subject.name} ({detailData.subject.code})
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.14)',
                      borderRadius: 12,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#ffffff' }}>
                      {detailData.grade}
                    </Text>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#fde68a' }}>
                      {detailData.gradePoint.toFixed(2)} GP
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#f8faf9',
                      borderRadius: 12,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      MARKS OBTAINED
                    </Text>
                    <Text
                      style={{ fontSize: 17, fontWeight: '900', color: '#0f1f17', marginTop: 3 }}
                    >
                      {detailData.obtainedMarks} / {detailData.totalMarks}
                    </Text>
                  </View>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#f8faf9',
                      borderRadius: 12,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      PERCENTAGE
                    </Text>
                    <Text
                      style={{ fontSize: 17, fontWeight: '900', color: '#0a4b32', marginTop: 3 }}
                    >
                      {Number(detailData.percentage || 0).toFixed(1)}%
                    </Text>
                  </View>
                </View>

                <View style={{ gap: 6, paddingHorizontal: 2 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <User size={13} color="#5a6b62" />
                    <Text style={{ fontSize: 12, color: '#334155' }}>
                      Evaluator: <Text style={{ fontWeight: '700' }}>{detailData.teacherName || 'Faculty'}</Text>
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Calendar size={13} color="#5a6b62" />
                    <Text style={{ fontSize: 12, color: '#334155' }}>
                      Published: <Text style={{ fontWeight: '700' }}>{formatDate(detailData.publishedAt)}</Text>
                    </Text>
                  </View>
                  {detailData.remarks ? (
                    <Text style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>
                      Remarks: {detailData.remarks}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  onPress={() => {
                    const id = detailData.examId;
                    const title = detailData.examName;
                    setDetailExamId(null);
                    handleDownloadPdf(id, title);
                  }}
                  activeOpacity={0.85}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#0a4b32',
                    paddingVertical: 12,
                    borderRadius: 12,
                    marginTop: 4,
                  }}
                >
                  <Download size={15} color="#ffffff" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff', marginLeft: 6 }}>
                    Download Official PDF Mark Sheet
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 16 }}>
                Unable to load evaluation details.
              </Text>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
