import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import * as DocumentPicker from 'expo-document-picker';
import { teacherApi } from '@/services/portalApis';
import { syncEngine } from '@/offline/syncEngine';
import { useAuthStore } from '@/store/authStore';
import { TeacherResultsSkeleton } from '@/components/common/Skeleton';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import { ResultDetailModal } from '@/components/dashboard/teacher/marks/ResultDetailModal';
import { MasterOverviewModal } from '@/components/dashboard/teacher/home/MasterOverviewModal';
import { EnterMarksTab } from '@/components/dashboard/teacher/marks/EnterMarksTab';
import { ExamResultsTab } from '@/components/dashboard/teacher/marks/ExamResultsTab';
import { ImportMarksModal, ImportFormat } from '@/components/dashboard/teacher/marks/ImportMarksModal';
import { Pagination } from '@/components/common/Pagination';
import { downloadExcelDirectly, downloadPdfDirectly } from '@/utils/downloadPdf';
import { ExamType, MarksStudentItem, TeacherResultListItem } from '@/types';
import {
  Award,
  Check,
  ChevronDown,
  Code2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  RotateCcw,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react-native';

type MarksTab = 'enter' | 'results';

const EXAM_TYPES: Array<{ value: ExamType; label: string }> = [
  { value: 'CLASS_TEST', label: 'Class Test' },
  { value: 'MID_TERM', label: 'Mid Term' },
  { value: 'FINAL', label: 'Final' },
  { value: 'QUIZ', label: 'Quiz' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
  { value: 'LAB', label: 'Lab' },
];

const RESULTS_PAGE_SIZE = 10;

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function parseCsvMarks(
  csvText: string
): Array<{ rollNo: string; obtainedMarks: number; remarks?: string }> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const firstCols = lines[0].split(',').map((c) => c.trim().toLowerCase());
  const hasHeader =
    firstCols.some((c) => c.includes('roll') || c.includes('mark') || c.includes('score'));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const parsed: Array<{ rollNo: string; obtainedMarks: number; remarks?: string }> = [];
  for (const line of dataLines) {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 2) continue;
    const rollNo = cols[0];
    const obtainedMarks = Number(cols[1]);
    if (!rollNo || Number.isNaN(obtainedMarks)) continue;
    parsed.push({
      rollNo,
      obtainedMarks,
      remarks: cols[2] || undefined,
    });
  }
  return parsed;
}

function formatExamType(type: ExamType): string {
  return EXAM_TYPES.find((t) => t.value === type)?.label || type.replace(/_/g, ' ');
}

export default function TeacherResultsScreen() {
  const queryClient = useQueryClient();
  const { height: windowHeight } = useWindowDimensions();
  const { activeShift } = useAuthStore();

  const [activeTab, setActiveTab] = useState<MarksTab>('enter');

  // Enter Marks State
  const [semester, setSemester] = useState<number>(1);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [examType, setExamType] = useState<ExamType>('CLASS_TEST');
  const [examName, setExamName] = useState('Class Test 1');
  const [totalMarks, setTotalMarks] = useState('30');
  const [passMarks, setPassMarks] = useState('12');
  const [publishNow, setPublishNow] = useState(false);
  const [marksMap, setMarksMap] = useState<Record<string, string>>({});
  const [studentSearch, setStudentSearch] = useState('');

  // Dropdown Modals
  const [semModalOpen, setSemModalOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);

  // Import Marks Modal (JSON / CSV / Excel)
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFormat, setImportFormat] = useState<ImportFormat>('json');
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [rawCsvInput, setRawCsvInput] = useState('');
  const [excelAsset, setExcelAsset] = useState<{
    uri: string;
    name: string;
    mimeType: string;
    file?: File;
  } | null>(null);

  // Exam Results Tab State
  const [resStatusFilter, setResStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');
  const [resSemesterFilter, setResSemesterFilter] = useState<number | undefined>(undefined);
  const [resSemModalOpen, setResSemModalOpen] = useState(false);
  const [resSearch, setResSearch] = useState('');
  const [resPage, setResPage] = useState(1);

  // Detail, Master PDF & Delete Modals
  const [detailResultId, setDetailResultId] = useState<string | null>(null);
  const [masterPdfModalOpen, setMasterPdfModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TeacherResultListItem | null>(null);

  // Feedback Alert Modal
  const [alertModal, setAlertModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'success' | 'error' | 'info';
  }>({ visible: false, title: '', message: '', variant: 'info' });

  const showAlert = (title: string, message: string, variant: 'success' | 'error' | 'info') => {
    setAlertModal({ visible: true, title, message, variant });
  };

  // Queries
  const { data: overview } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const { data: subjectsData, isLoading: loadingSubjects } = useQuery({
    queryKey: ['teacher-marks-subjects', semester],
    queryFn: () => teacherApi.getMarksSubjects(semester),
  });

  const subjects = subjectsData?.data || [];
  const activeSubjectId = selectedSubjectId || subjects[0]?.id || '';
  const activeSubject = subjects.find((s) => s.id === activeSubjectId);

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(subjects[0].id);
    }
  }, [subjects, selectedSubjectId]);

  const effectiveShift = activeShift || overview?.scope?.shift || 'FIRST_SHIFT';

  const {
    data: studentsData,
    isLoading: loadingStudents,
    refetch: refetchStudents,
    isRefetching: refetchingStudents,
  } = useQuery({
    queryKey: ['teacher-marks-students', semester, activeSubjectId, effectiveShift],
    queryFn: async (): Promise<{ students: MarksStudentItem[]; total: number }> => {
      try {
        const res = await teacherApi.getMarksStudents({
          semester,
          subjectId: activeSubjectId || undefined,
          shift: effectiveShift,
        });
        if (res.students && res.students.length > 0) {
          return res;
        }
      } catch {
        // Fallback to attendance eligible students endpoint
      }

      if (!activeSubjectId) return { students: [], total: 0 };
      const eligible = await teacherApi.getEligibleStudents({
        subjectId: activeSubjectId,
        semester,
        shift: effectiveShift,
      });
      const mapped: MarksStudentItem[] = (eligible.students || []).map((st) => ({
        studentId: st.id,
        rollNo: st.rollNo,
        registrationNo: st.registrationNo,
        name: st.user?.name || 'Student',
        semester: st.semester,
        shift: st.shift,
        session: st.session || undefined,
      }));
      return { students: mapped, total: mapped.length };
    },
    enabled: Boolean(activeSubjectId),
  });

  const students = studentsData?.students || [];

  const {
    data: resultsData,
    isLoading: loadingResults,
    refetch: refetchResults,
    isRefetching: refetchingResults,
  } = useQuery({
    queryKey: ['teacher-results', resStatusFilter, resSemesterFilter, resPage],
    queryFn: () =>
      teacherApi.getResults({
        status: resStatusFilter === 'ALL' ? undefined : resStatusFilter,
        semester: resSemesterFilter,
        page: resPage,
        limit: RESULTS_PAGE_SIZE,
      }),
  });

  const { data: allResultsSummary } = useQuery({
    queryKey: ['teacher-results-summary'],
    queryFn: () => teacherApi.getResults({ limit: 100 }),
  });

  const summaryItems = allResultsSummary?.results || [];
  const totalExamsCount = allResultsSummary?.meta?.total ?? summaryItems.length;
  const publishedCount = summaryItems.filter((r) => r.status === 'PUBLISHED').length;
  const draftCount = summaryItems.filter((r) => r.status === 'DRAFT').length;

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        (s.registrationNo || '').toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const enteredCount = useMemo(
    () =>
      students.filter((s) => marksMap[s.studentId] !== undefined && marksMap[s.studentId].trim() !== '')
        .length,
    [students, marksMap]
  );

  const { passingCount, avgPercent } = useMemo(() => {
    const maxVal = Number(totalMarks) || 30;
    const passVal = Number(passMarks) || Math.round(maxVal * 0.4);
    let pass = 0;
    let sum = 0;
    let count = 0;
    for (const s of students) {
      const raw = marksMap[s.studentId];
      if (raw !== undefined && raw.trim() !== '') {
        const num = Number(raw);
        if (!Number.isNaN(num) && num >= 0 && num <= maxVal) {
          count += 1;
          sum += num;
          if (num >= passVal) pass += 1;
        }
      }
    }
    return {
      passingCount: pass,
      avgPercent: count > 0 ? Math.round((sum / (count * maxVal)) * 100) : 0,
    };
  }, [students, marksMap, totalMarks, passMarks]);

  const filteredResults = useMemo(() => {
    const list = resultsData?.results || [];
    const q = resSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.subject?.name?.toLowerCase().includes(q) ||
        item.subject?.code?.toLowerCase().includes(q)
    );
  }, [resultsData, resSearch]);

  // Mutations
  const submitMutation = useMutation({
    mutationFn: () => {
      const total = Number(totalMarks) || 30;
      const pass = passMarks.trim() ? Number(passMarks) : undefined;
      const entries = students
        .filter((s) => marksMap[s.studentId] !== undefined && marksMap[s.studentId].trim() !== '')
        .map((s) => ({
          studentId: s.studentId,
          obtainedMarks: Number(marksMap[s.studentId]) || 0,
        }));

      return teacherApi.submitResult({
        subjectId: activeSubjectId,
        examName: examName.trim(),
        examType,
        semester,
        shift: activeShift,
        totalMarks: total,
        passMarks: pass,
        publish: publishNow,
        marks: entries,
      });
    },
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setMarksMap({});
      void queryClient.invalidateQueries({ queryKey: ['teacher-results'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-results-summary'] });
      showAlert(
        publishNow ? 'Results Published' : 'Marks Saved as Draft',
        publishNow
          ? `${examName.trim()} marks have been published to students.`
          : `${examName.trim()} marks have been saved as draft.`,
        'success'
      );
    },
    onError: (err) => {
      showAlert(
        'Submission Failed',
        err instanceof Error ? err.message : 'Unable to save assessment marks.',
        'error'
      );
    },
  });

  const pickImportFile = async (format: ImportFormat) => {
    const types =
      format === 'json'
        ? ['application/json', 'text/plain']
        : format === 'csv'
          ? ['text/csv', 'text/comma-separated-values', 'application/csv', 'text/plain']
          : [
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'application/vnd.ms-excel',
              'text/csv',
            ];

    const res = await DocumentPicker.getDocumentAsync({
      type: types,
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const webFile = (asset as unknown as { file?: File }).file;

    if (format === 'excel') {
      setExcelAsset({
        uri: asset.uri,
        name: asset.name || `marks-${Date.now()}.xlsx`,
        mimeType:
          asset.mimeType ||
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        file: webFile,
      });
      return;
    }

    try {
      const text = webFile ? await webFile.text() : await (await fetch(asset.uri)).text();
      if (format === 'json') {
        setRawJsonInput(text);
      } else {
        setRawCsvInput(text);
      }
    } catch {
      showAlert('File Read Failed', 'Could not read the selected file.', 'error');
    }
  };

  const importMarksMutation = useMutation({
    mutationFn: async () => {
      const total = Number(totalMarks) || 30;
      const pass = passMarks.trim() ? Number(passMarks) : undefined;

      if (importFormat === 'excel') {
        if (!excelAsset) {
          throw new Error('Please choose an Excel (.xlsx / .xls) file first.');
        }
        const formData = new FormData();
        if (excelAsset.file) {
          formData.append('file', excelAsset.file, excelAsset.name);
        } else {
          formData.append('file', {
            uri: excelAsset.uri,
            name: excelAsset.name,
            type: excelAsset.mimeType,
          } as unknown as Blob);
        }
        if (activeSubjectId) formData.append('subjectId', activeSubjectId);
        if (examName.trim()) formData.append('examName', examName.trim());
        formData.append('examType', examType);
        formData.append('semester', String(semester));
        if (effectiveShift) formData.append('shift', effectiveShift);
        formData.append('totalMarks', String(total));
        if (pass !== undefined) formData.append('passMarks', String(pass));
        formData.append('publish', String(publishNow));
        return teacherApi.importResultsFromExcel(formData);
      }

      if (importFormat === 'csv') {
        const parsed = parseCsvMarks(rawCsvInput);
        if (parsed.length === 0) {
          throw new Error('No valid CSV rows found. Use format: rollNo,obtainedMarks');
        }
        return teacherApi.pasteJsonResult({
          marks: parsed,
          subjectId: activeSubjectId || undefined,
          examName: examName.trim() || undefined,
          examType,
          semester,
          shift: effectiveShift as 'FIRST_SHIFT' | 'SECOND_SHIFT',
          totalMarks: total,
          passMarks: pass,
          publish: publishNow,
        });
      }

      return teacherApi.pasteJsonResult({
        rawJson: rawJsonInput.trim(),
        subjectId: activeSubjectId || undefined,
        examName: examName.trim() || undefined,
        examType,
        semester,
        shift: effectiveShift as 'FIRST_SHIFT' | 'SECOND_SHIFT',
        totalMarks: total,
        passMarks: pass,
        publish: publishNow,
      });
    },
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setImportModalOpen(false);
      setRawJsonInput('');
      setRawCsvInput('');
      setExcelAsset(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher-results'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-results-summary'] });
      showAlert(
        'Marks Imported',
        `${importFormat.toUpperCase()} marks have been imported successfully.`,
        'success'
      );
    },
    onError: (err) => {
      showAlert(
        'Import Failed',
        err instanceof Error ? err.message : 'Unable to import marks. Please check the format.',
        'error'
      );
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: 'PUBLISHED' | 'DRAFT' }) =>
      teacherApi.updatePublicationStatus(id, nextStatus),
    onSuccess: (_res, vars) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      void queryClient.invalidateQueries({ queryKey: ['teacher-results'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-results-summary'] });
      showAlert(
        vars.nextStatus === 'PUBLISHED' ? 'Result Published' : 'Moved to Draft',
        vars.nextStatus === 'PUBLISHED'
          ? 'Students can now view this assessment result.'
          : 'This result has been unpublished and moved to drafts.',
        'success'
      );
    },
    onError: (err) => {
      showAlert(
        'Status Update Failed',
        err instanceof Error ? err.message : 'Unable to update publication status.',
        'error'
      );
    },
  });

  const deleteResultMutation = useMutation({
    mutationFn: (id: string) => teacherApi.deleteResult(id),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher-results'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-results-summary'] });
      showAlert('Result Deleted', 'The exam result has been removed.', 'success');
    },
    onError: (err) => {
      setDeleteTarget(null);
      showAlert(
        'Delete Failed',
        err instanceof Error ? err.message : 'Unable to delete exam result.',
        'error'
      );
    },
  });

  const handleSaveMarks = () => {
    if (!activeSubjectId) {
      showAlert('Subject Required', 'Please select a subject before saving marks.', 'error');
      return;
    }
    if (!examName.trim()) {
      showAlert('Exam Title Required', 'Please enter an exam title (e.g. Class Test 1).', 'error');
      return;
    }
    const maxVal = Number(totalMarks) || 30;
    const validEntries = students.filter(
      (s) => marksMap[s.studentId] !== undefined && marksMap[s.studentId].trim() !== ''
    );
    if (validEntries.length === 0) {
      showAlert('No Marks Entered', 'Please enter marks for at least one student.', 'error');
      return;
    }
    const outOfRange = validEntries.find((s) => {
      const val = Number(marksMap[s.studentId]);
      return Number.isNaN(val) || val < 0 || val > maxVal;
    });
    if (outOfRange) {
      showAlert(
        'Invalid Marks',
        `Marks for ${outOfRange.name} (#${outOfRange.rollNo}) must be between 0 and ${maxVal}.`,
        'error'
      );
      return;
    }
    submitMutation.mutate();
  };

  const handleFillFullMarks = () => {
    const next: Record<string, string> = {};
    for (const s of students) {
      next[s.studentId] = totalMarks || '30';
    }
    setMarksMap(next);
  };

  const totalPages = resultsData?.meta?.totalPages || 1;

  const [isNearBottom, setIsNearBottom] = useState(false);
  const floatingBarAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(floatingBarAnim, {
      toValue: isNearBottom ? 1 : 0,
      duration: 480,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isNearBottom, floatingBarAnim]);

  useEffect(() => {
    setIsNearBottom(false);
  }, [activeTab, activeSubjectId, semester]);

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          if (contentSize.height <= layoutMeasurement.height + 60) {
            setIsNearBottom((prev) => (prev ? false : prev));
            return;
          }
          const distanceFromBottom =
            contentSize.height - (layoutMeasurement.height + contentOffset.y);
          setIsNearBottom((prev) => {
            if (!prev && distanceFromBottom < 150) return true;
            if (prev && distanceFromBottom > 210) return false;
            return prev;
          });
        }}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 8,
          paddingBottom: activeTab === 'enter' && students.length > 0 ? 175 : 115,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refetchingStudents || refetchingResults}
            onRefresh={() => {
              void syncEngine.syncNow().then(() => {
                void refetchStudents();
                void refetchResults();
              });
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* Hero Card (Light Mint/White matching Attendance & Diary) */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 16,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            shadowColor: '#0f1f17',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#cce5d8',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Award size={21} color="#0a4b32" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: '900', color: '#0f1f17' }}>
                Marks & Results
              </Text>
              <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2, lineHeight: 16 }}>
                Enter exam scores, import sheets, and publish results
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <TouchableOpacity
              onPress={() => setMasterPdfModalOpen(true)}
              activeOpacity={0.85}
              style={{
                flex: 1,
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#cce5d8',
                borderRadius: 11,
                paddingVertical: 9,
                paddingHorizontal: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Download size={14} color="#0a4b32" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                Master PDF
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setImportModalOpen(true)}
              activeOpacity={0.85}
              style={{
                flex: 1,
                backgroundColor: '#0a4b32',
                borderRadius: 11,
                paddingVertical: 9,
                paddingHorizontal: 10,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <Upload size={14} color="#fde68a" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                Import Marks
              </Text>
            </TouchableOpacity>
          </View>

          {/* Compact Exam Summary Strip */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#f8faf9',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              paddingVertical: 9,
              marginTop: 12,
            }}
          >
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>EXAMS</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginTop: 1 }}>
                {totalExamsCount}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>PUBLISHED</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
                {publishedCount}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#b45309' }}>DRAFTS</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#d97706', marginTop: 1 }}>
                {draftCount}
              </Text>
            </View>
          </View>
        </View>

        {/* Tab Bar */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#f1f5f3',
            borderRadius: 14,
            padding: 4,
            marginBottom: 14,
            gap: 4,
          }}
        >
          {(
            [
              { key: 'enter', label: 'Enter Marks', icon: Save },
              { key: 'results', label: 'Exam Results', icon: FileText },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            const Icon = tab.icon;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 10,
                  borderRadius: 11,
                  backgroundColor: active ? '#ffffff' : 'transparent',
                  shadowColor: active ? '#000' : 'transparent',
                  shadowOpacity: active ? 0.06 : 0,
                  shadowRadius: 4,
                  elevation: active ? 1 : 0,
                }}
              >
                <Icon size={14} color={active ? '#0a4b32' : '#5a6b62'} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: active ? '800' : '700',
                    color: active ? '#0a4b32' : '#5a6b62',
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {activeTab === 'enter' && (
          <EnterMarksTab
            semester={semester}
            onOpenSemModal={() => setSemModalOpen(true)}
            loadingSubjects={loadingSubjects}
            activeSubject={activeSubject}
            onOpenSubModal={() => setSubModalOpen(true)}
            examType={examType}
            setExamType={setExamType}
            examName={examName}
            setExamName={setExamName}
            totalMarks={totalMarks}
            setTotalMarks={setTotalMarks}
            passMarks={passMarks}
            setPassMarks={setPassMarks}
            publishNow={publishNow}
            setPublishNow={setPublishNow}
            students={students}
            filteredStudents={filteredStudents}
            enteredCount={enteredCount}
            passingCount={passingCount}
            avgPercent={avgPercent}
            marksMap={marksMap}
            setMarksMap={setMarksMap}
            onFillFullMarks={handleFillFullMarks}
            studentSearch={studentSearch}
            setStudentSearch={setStudentSearch}
            loadingStudents={loadingStudents}
            isSubmitting={submitMutation.isPending}
            onSaveMarks={handleSaveMarks}
          />
        )}

        {activeTab === 'results' && (
          <ExamResultsTab
            resStatusFilter={resStatusFilter}
            setResStatusFilter={setResStatusFilter}
            resSemesterFilter={resSemesterFilter}
            setResSemesterFilter={setResSemesterFilter}
            onOpenSemModal={() => setResSemModalOpen(true)}
            resSearch={resSearch}
            setResSearch={setResSearch}
            resPage={resPage}
            setResPage={setResPage}
            totalPages={totalPages}
            loadingResults={loadingResults}
            filteredResults={filteredResults}
            onViewDetail={setDetailResultId}
            isTogglingPublish={togglePublishMutation.isPending}
            onTogglePublish={(id, nextStatus) => togglePublishMutation.mutate({ id, nextStatus })}
            onRequestDelete={setDeleteTarget}
            onAlert={showAlert}
          />
        )}
      </ScrollView>

      {/* Floating Quick Submit Bar (hides smoothly when near bottom) */}
      {activeTab === 'enter' && students.length > 0 && (
        <Animated.View
          pointerEvents={isNearBottom ? 'none' : 'auto'}
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 98,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: '#dce3df',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            shadowColor: '#0f1f17',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.12,
            shadowRadius: 12,
            elevation: 6,
            opacity: floatingBarAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [1, 0],
            }),
            transform: [
              {
                translateY: floatingBarAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 120],
                }),
              },
            ],
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
              MARKS PROGRESS
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#0f1f17', marginTop: 1 }}>
              <Text style={{ color: '#0a4b32' }}>{enteredCount}</Text> / {students.length} Entered • Avg {avgPercent}%
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleSaveMarks}
            disabled={submitMutation.isPending}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              paddingHorizontal: 14,
              height: 40,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              opacity: submitMutation.isPending ? 0.6 : 1,
            }}
          >
            {submitMutation.isPending ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Send size={14} color="#ffffff" />
            )}
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
              {submitMutation.isPending ? 'Saving...' : publishNow ? 'Publish' : 'Save Draft'}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Semester Dropdown Modal (Enter Marks) */}
      <Modal
        visible={semModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemModalOpen(false)}
      >
        <Pressable
          onPress={() => setSemModalOpen(false)}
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
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const active = sem === semester;
              return (
                <TouchableOpacity
                  key={sem}
                  onPress={() => {
                    setSemester(sem);
                    setSelectedSubjectId('');
                    setMarksMap({});
                    setSemModalOpen(false);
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
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#0a4b32' : '#0f1f17' }}>
                    {getOrdinal(sem)} Semester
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
        visible={subModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubModalOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setSubModalOpen(false)} />
          <View
            style={{
              width: '100%',
              maxWidth: 400,
              maxHeight: Math.round(windowHeight * 0.7),
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Subject ({getOrdinal(semester)} Sem)
            </Text>
            <ScrollView showsVerticalScrollIndicator nestedScrollEnabled>
              {subjects.length === 0 ? (
                <Text style={{ fontSize: 13, color: '#5a6b62', paddingVertical: 14 }}>
                  No subjects found for this semester.
                </Text>
              ) : (
                subjects.map((sub) => {
                  const active = sub.id === activeSubjectId;
                  return (
                    <TouchableOpacity
                      key={sub.id}
                      onPress={() => {
                        setSelectedSubjectId(sub.id);
                        setMarksMap({});
                        setSubModalOpen(false);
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
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: active ? '#0a4b32' : '#0f1f17',
                          flex: 1,
                        }}
                      >
                        {sub.code} - {sub.name}
                      </Text>
                      {active && <Check size={16} color="#0a4b32" />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Results Semester Filter Modal */}
      <Modal
        visible={resSemModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setResSemModalOpen(false)}
      >
        <Pressable
          onPress={() => setResSemModalOpen(false)}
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
              Filter by Semester
            </Text>
            {[undefined, 1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const active = resSemesterFilter === sem;
              return (
                <TouchableOpacity
                  key={sem ?? 'all'}
                  onPress={() => {
                    setResSemesterFilter(sem);
                    setResPage(1);
                    setResSemModalOpen(false);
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
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#0a4b32' : '#0f1f17' }}>
                    {sem ? `${getOrdinal(sem)} Semester` : 'All Semesters'}
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      <ImportMarksModal
        visible={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        importFormat={importFormat}
        setImportFormat={setImportFormat}
        rawJsonInput={rawJsonInput}
        setRawJsonInput={setRawJsonInput}
        rawCsvInput={rawCsvInput}
        setRawCsvInput={setRawCsvInput}
        excelAsset={excelAsset}
        onPickFile={(fmt) => void pickImportFile(fmt)}
        isImporting={importMarksMutation.isPending}
        onImport={() => importMarksMutation.mutate()}
      />
      {/* Master PDF Modal */}
      <MasterOverviewModal
        visible={masterPdfModalOpen}
        onClose={() => setMasterPdfModalOpen(false)}
        departmentId={overview?.scope?.departmentId || overview?.profile?.department?.id || ''}
        instituteName={overview?.scope?.instituteName || overview?.profile?.institute?.name || 'Institute'}
        departmentName={overview?.scope?.departmentName || overview?.profile?.department?.name || 'Department'}
      />

      {/* Result Detail & Inline Edit Modal */}
      <ResultDetailModal
        resultId={detailResultId}
        onClose={() => setDetailResultId(null)}
        onSuccess={(msg) => showAlert('Mark Updated', msg, 'success')}
        onError={(msg) => showAlert('Update Failed', msg, 'error')}
      />

      {/* Delete Confirmation Modal */}
      <CustomAlertModal
        visible={Boolean(deleteTarget)}
        title="Delete Exam Result"
        message={`Are you sure you want to delete "${deleteTarget?.name || ''}"? This cannot be undone.`}
        variant="error"
        cancelText="Cancel"
        buttonText={deleteResultMutation.isPending ? 'Deleting...' : 'Delete'}
        onConfirm={() => {
          if (deleteTarget) deleteResultMutation.mutate(deleteTarget.id);
        }}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Feedback Modal */}
      <CustomAlertModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        variant={alertModal.variant}
        buttonText="OK"
        onClose={() => setAlertModal((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}
