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
import { studentApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import { downloadPdfDirectly } from '../../utils/downloadPdf';
import { StudentResultsSkeleton } from '../../components/ui/Skeleton';
import { Pagination } from '../../components/ui/Pagination';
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
              refetch();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
            Academic Transcripts
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
            Published examination scores, grade points, and official mark sheets
          </Text>
        </View>

        {/* Stats Summary Card */}
        {stats && (
          <View
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 18,
              padding: 16,
              marginBottom: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>
                TERM GPA STANDING
              </Text>
              <Text style={{ fontSize: 28, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                {stats.gpa.toFixed(2)}{' '}
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#cbd5e1' }}>/ 4.00</Text>
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#c48b28' }}>
                {stats.passedCount} Passed • {stats.failedCount} Failed
              </Text>
              <Text style={{ fontSize: 11, color: '#d1fae5', marginTop: 2 }}>
                {stats.totalSubjects} Published Subjects
              </Text>
            </View>
          </View>
        )}

        {/* Semester Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {[undefined, 1, 2, 3, 4, 5, 6, 7, 8].map((sem, idx) => {
            const isSel = sem === selectedSemester;
            return (
              <TouchableOpacity
                key={idx}
                onPress={() => setSelectedSemester(sem)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 18,
                  backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? '#0a4b32' : '#e2e8e4',
                  marginRight: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: isSel ? '#ffffff' : '#5a6b62',
                  }}
                >
                  {sem ? `Semester ${sem}` : 'All Semesters'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading && (
          <View style={{ padding: 30, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
              Loading official grades...
            </Text>
          </View>
        )}

        {isError && (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#b91c1c' }}>Notice</Text>
            <Text style={{ fontSize: 11, color: '#7f1d1d', marginTop: 2 }}>
              {error instanceof Error ? error.message : 'Unable to load results.'}
            </Text>
          </View>
        )}

        {resultsList.length === 0 && !isLoading ? (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 26,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Award size={32} color="#94a3b8" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
              No Published Results
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2, textAlign: 'center' }}>
              Midterm, class tests, and final exam grades will appear here as soon as teachers
              publish them.
            </Text>
          </View>
        ) : (
          resultsList.map((exam) => {
            const isPassed = exam.grade !== 'F' && exam.percentage >= 40;
            return (
              <View
                key={exam.markId || exam.examId}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                      {exam.examName}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                      {exam.subject.name} ({exam.subject.code}) • Sem {exam.semester}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: isPassed ? '#ecfdf5' : '#fff1f2',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: isPassed ? '#047857' : '#b91c1c',
                      }}
                    >
                      {exam.obtainedMarks} / {exam.totalMarks}
                    </Text>
                  </View>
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
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                    Grade:{' '}
                    <Text
                      style={{
                        fontWeight: '800',
                        color: isPassed ? '#0a4b32' : '#f43f5e',
                      }}
                    >
                      {exam.grade} ({exam.gradePoint.toFixed(2)})
                    </Text>
                  </Text>

                  <TouchableOpacity
                    onPress={() => handleDownloadPdf(exam.examId, exam.examName)}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#0a4b32',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Download size={12} color="#ffffff" />
                    <Text
                      style={{ fontSize: 11, fontWeight: '700', color: '#ffffff', marginLeft: 4 }}
                    >
                      PDF Mark Sheet
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
