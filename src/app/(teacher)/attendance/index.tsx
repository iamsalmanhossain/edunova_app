import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Modal,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '../../../services/portalApis';
import { useAuthStore } from '../../../store/authStore';
import { TeacherAttendanceSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { CustomAlertModal } from '../../../components/ui/CustomAlertModal';
import { SessionBreakdownModal } from '../../../components/ui/SessionBreakdownModal';
import { downloadPdfDirectly } from '../../../utils/downloadPdf';
import {
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  BarChart3,
  FileText,
  ChevronDown,
  Check,
  Search,
  RotateCcw,
  UserPlus,
  Send,
  Download,
  TrendingUp,
  Layers,
  BookOpen,
  Users,
  X,
  Filter,
  MessageSquare,
  Building2,
  AlertTriangle,
  Eye,
} from 'lucide-react-native';

type AttendanceTab = 'take' | 'history' | 'stats' | 'register';

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

function getThirtyDaysAgoIso(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split('T')[0];
}

export default function TeacherAttendanceWorkstation() {
  const queryClient = useQueryClient();
  const { user, activeShift } = useAuthStore();

  const [activeTab, setActiveTab] = useState<AttendanceTab>('take');

  // Overview for authoritative department & shift
  const { data: overview } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const departmentId =
    overview?.scope?.departmentId ||
    overview?.profile?.department?.id ||
    user?.teacherProfile?.department?.id ||
    '';
  const departmentName =
    overview?.scope?.departmentName ||
    overview?.profile?.department?.name ||
    user?.teacherProfile?.department?.name ||
    'Academic Department';
  const effectiveShift = overview?.profile?.shift || user?.teacherProfile?.shift || activeShift;
  const shiftLabel =
    effectiveShift === 'SECOND_SHIFT' ? '2nd Shift (Day)' : '1st Shift (Morning)';

  // ================= TAB 1: TAKE ATTENDANCE STATE =================
  const [takeSemester, setTakeSemester] = useState<number>(1);
  const [takeSubjectId, setTakeSubjectId] = useState<string>('');
  const [sessionDate, setSessionDate] = useState<string>(getTodayIso());
  const [classType, setClassType] = useState<'THEORY' | 'PRACTICAL'>('THEORY');
  const [studentSearch, setStudentSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT'>('ALL');
  const [sessionRemarks, setSessionRemarks] = useState('');
  const [attendanceMap, setAttendanceMap] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({});

  const [takeSemModal, setTakeSemModal] = useState(false);
  const [takeSubModal, setTakeSubModal] = useState(false);

  // ================= PRE-ENROLL MODAL STATE =================
  const [preEnrollOpen, setPreEnrollOpen] = useState(false);
  const [peName, setPeName] = useState('');
  const [peRoll, setPeRoll] = useState('');
  const [peReg, setPeReg] = useState('');
  const [pePhone, setPePhone] = useState('');
  const [alertModal, setAlertModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'success' | 'error';
  }>({ visible: false, title: '', message: '', variant: 'success' });
  const [breakdownSessionId, setBreakdownSessionId] = useState<string | null>(null);

  // ================= TAB 2: SESSION HISTORY STATE =================
  const [histType, setHistType] = useState<'ALL' | 'THEORY' | 'PRACTICAL'>('ALL');
  const [histSemester, setHistSemester] = useState<number | undefined>(undefined);
  const [histPage, setHistPage] = useState(1);
  const [histSemModal, setHistSemModal] = useState(false);

  // ================= TAB 4: ATTENDANCE REGISTER STATE =================
  const [regSemester, setRegSemester] = useState<number>(1);
  const [regSubjectId, setRegSubjectId] = useState<string>('');
  const [regFromDate, setRegFromDate] = useState<string>(getThirtyDaysAgoIso());
  const [regToDate, setRegToDate] = useState<string>(getTodayIso());
  const [regSearch, setRegSearch] = useState('');
  const [regSemModal, setRegSemModal] = useState(false);
  const [regSubModal, setRegSubModal] = useState(false);
  const [exportingFile, setExportingFile] = useState<'pdf' | 'excel' | null>(null);

  // Subjects for Tab 1
  const { data: takeSubjects = [], isLoading: loadingTakeSubjects } = useQuery({
    queryKey: ['teacher-att-subjects', departmentId, takeSemester],
    queryFn: () => teacherApi.getSubjects(departmentId, takeSemester),
    enabled: Boolean(departmentId),
  });

  useEffect(() => {
    if (takeSubjects.length > 0) {
      if (!takeSubjects.some((s) => s.id === takeSubjectId)) {
        setTakeSubjectId(takeSubjects[0].id);
      }
    } else {
      setTakeSubjectId('');
    }
  }, [takeSubjects, takeSemester]);

  // Eligible Students for Tab 1
  const {
    data: eligibleData,
    isLoading: loadingStudents,
    refetch: refetchEligible,
    isRefetching: refetchingEligible,
  } = useQuery({
    queryKey: ['teacher-eligible-students', takeSubjectId, takeSemester, effectiveShift],
    queryFn: () =>
      teacherApi.getEligibleStudents({
        subjectId: takeSubjectId,
        semester: takeSemester,
        shift: effectiveShift,
      }),
    enabled: activeTab === 'take' && Boolean(takeSubjectId),
  });

  const eligibleStudents = eligibleData?.students || [];

  // Initialize everyone as PRESENT when eligible students load for a subject
  useEffect(() => {
    if (eligibleStudents.length > 0) {
      const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
      eligibleStudents.forEach((st) => {
        next[st.id] = 'PRESENT';
      });
      setAttendanceMap(next);
      setRemarksMap({});
    } else {
      setAttendanceMap({});
      setRemarksMap({});
    }
  }, [takeSubjectId, takeSemester, eligibleStudents.length]);

  const presentCount = useMemo(
    () =>
      eligibleStudents.filter((s) => (attendanceMap[s.id] || 'PRESENT') === 'PRESENT').length,
    [eligibleStudents, attendanceMap]
  );
  const absentCount = eligibleStudents.length - presentCount;
  const attendanceRate =
    eligibleStudents.length > 0 ? Math.round((presentCount / eligibleStudents.length) * 100) : 0;

  const filteredTakeStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return eligibleStudents.filter((s) => {
      const st = attendanceMap[s.id] || 'PRESENT';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.user?.name || '').toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        (s.registrationNo || '').toLowerCase().includes(q)
      );
    });
  }, [eligibleStudents, attendanceMap, statusFilter, studentSearch]);

  // Check existing sessions for selected subject & semester to prevent duplicate same-date THEORY/PRACTICAL attendance
  const { data: subjectSessionsData } = useQuery({
    queryKey: ['teacher-subject-sessions-check', takeSubjectId, takeSemester],
    queryFn: () =>
      teacherApi.getAttendanceHistory({
        subjectId: takeSubjectId,
        semester: takeSemester,
        limit: 50,
      }),
    enabled: activeTab === 'take' && Boolean(takeSubjectId),
  });

  const duplicateSession = useMemo(() => {
    const list = subjectSessionsData?.sessions || [];
    const targetDate = sessionDate.trim();
    return list.find(
      (s) =>
        s.subject?.id === takeSubjectId &&
        s.date?.split('T')[0] === targetDate &&
        s.type === classType
    );
  }, [subjectSessionsData?.sessions, takeSubjectId, sessionDate, classType]);

  // Submit Attendance Mutation
  const submitAttendanceMutation = useMutation({
    mutationFn: () =>
      teacherApi.createAttendanceSession({
        subjectId: takeSubjectId,
        semester: takeSemester,
        type: classType,
        date: sessionDate,
        remarks: sessionRemarks.trim() || undefined,
        records: eligibleStudents.map((s) => ({
          studentId: s.id,
          status: attendanceMap[s.id] || 'PRESENT',
          remarks: remarksMap[s.id]?.trim() || undefined,
        })),
      }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setAlertModal({
        visible: true,
        title: 'Attendance Submitted',
        message: `Successfully recorded ${presentCount} Present and ${absentCount} Absent for ${sessionDate}.`,
        variant: 'success',
      });
      setSessionRemarks('');
      queryClient.invalidateQueries({ queryKey: ['teacher-att-history'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-subject-sessions-check'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-attendance-stats'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-overview'] });
    },
    onError: (err) => {
      setAlertModal({
        visible: true,
        title: 'Submission Failed',
        message: err instanceof Error ? err.message : 'Unable to submit attendance session.',
        variant: 'error',
      });
    },
  });

  const handleSubmitAttendance = () => {
    if (duplicateSession) {
      setAlertModal({
        visible: true,
        title: 'Already Submitted',
        message: `${classType} attendance for this subject on ${sessionDate} has already been recorded. You can view or edit it from Session History.`,
        variant: 'error',
      });
      return;
    }
    submitAttendanceMutation.mutate();
  };

  // Pre-Enroll Mutation
  const preEnrollMutation = useMutation({
    mutationFn: () =>
      teacherApi.preEnrollStudents({
        semester: takeSemester,
        students: [
          {
            name: peName.trim(),
            rollNo: peRoll.trim(),
            registrationNo: peReg.trim() || undefined,
            phone: pePhone.trim() || undefined,
          },
        ],
      }),
    onSuccess: (res) => {
      Alert.alert(
        'Student Pre-Enrolled',
        res?.message || `Enrolled ${res?.enrolledCount ?? 1} student(s) in Semester ${takeSemester}.`
      );
      setPeName('');
      setPeRoll('');
      setPeReg('');
      setPePhone('');
      setPreEnrollOpen(false);
      void refetchEligible();
      queryClient.invalidateQueries({ queryKey: ['teacher-overview'] });
    },
    onError: (err) => {
      Alert.alert(
        'Pre-Enroll Failed',
        err instanceof Error ? err.message : 'Unable to pre-enroll student.'
      );
    },
  });

  // Tab 2: Session History Query
  const {
    data: historyData,
    isLoading: loadingHistory,
    refetch: refetchHistory,
    isRefetching: refetchingHistory,
  } = useQuery({
    queryKey: ['teacher-att-history', histType, histSemester, histPage],
    queryFn: () =>
      teacherApi.getAttendanceHistory({
        type: histType === 'ALL' ? undefined : histType,
        semester: histSemester,
        page: histPage,
        limit: 15,
      }),
    enabled: activeTab === 'history',
  });

  const historySessions = historyData?.sessions || [];
  const histTotal = historyData?.meta?.total ?? historySessions.length;
  const histTotalPages = Math.max(1, historyData?.meta?.totalPages ?? 1);

  // Tab 3: Analytics & Stats Query
  const {
    data: statsData,
    isLoading: loadingStats,
    refetch: refetchStats,
    isRefetching: refetchingStats,
  } = useQuery({
    queryKey: ['teacher-attendance-stats'],
    queryFn: () => teacherApi.getAttendanceStats(),
    enabled: activeTab === 'stats',
  });

  const statSubjects = statsData?.subjects || [];
  const totalHeldSessions = statSubjects.reduce((s, i) => s + (i.totalSessionsHeld || 0), 0);
  const totalTheorySessions = statSubjects.reduce((s, i) => s + (i.theorySessionsHeld || 0), 0);
  const totalPracticalSessions = statSubjects.reduce(
    (s, i) => s + (i.practicalSessionsHeld || 0),
    0
  );
  const overallTurnout =
    statSubjects.length > 0
      ? Math.round(
          statSubjects.reduce((s, i) => s + (i.averageAttendanceRate || 0), 0) /
            statSubjects.length
        )
      : 0;

  // Tab 4: Register Subjects & Data
  const { data: regSubjects = [] } = useQuery({
    queryKey: ['teacher-reg-subjects', departmentId, regSemester],
    queryFn: () => teacherApi.getSubjects(departmentId, regSemester),
    enabled: activeTab === 'register' && Boolean(departmentId),
  });

  useEffect(() => {
    if (regSubjects.length > 0) {
      if (!regSubjects.some((s) => s.id === regSubjectId)) {
        setRegSubjectId(regSubjects[0].id);
      }
    } else {
      setRegSubjectId('');
    }
  }, [regSubjects, regSemester]);

  const {
    data: registerData,
    isLoading: loadingRegister,
    refetch: refetchRegister,
    isRefetching: refetchingRegister,
  } = useQuery({
    queryKey: ['teacher-att-register', regSubjectId, regSemester],
    queryFn: () =>
      teacherApi.getAttendanceRegister({
        subjectId: regSubjectId,
        semester: regSemester,
      }),
    enabled: activeTab === 'register' && Boolean(regSubjectId),
  });

  const regStudents = useMemo(() => {
    const list = registerData?.students || [];
    const q = regSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) => s.name.toLowerCase().includes(q) || s.rollNo.toLowerCase().includes(q)
    );
  }, [registerData?.students, regSearch]);

  const regDates = registerData?.dates || registerData?.sessions?.map((s) => s.dateStr) || [];

  const handleExportRegister = async (kind: 'pdf' | 'excel') => {
    if (!regSubjectId) {
      Alert.alert('Select Subject', 'Please select a subject first.');
      return;
    }
    setExportingFile(kind);
    try {
      const url =
        kind === 'pdf'
          ? await teacherApi.getAttendanceRegisterPdfUrl(regSubjectId, regSemester)
          : await teacherApi.getAttendanceRegisterExcelUrl(regSubjectId, regSemester);
      const subName = regSubjects.find((s) => s.id === regSubjectId)?.code || 'Register';
      await downloadPdfDirectly(url, `Attendance_Register_${subName}_Sem${regSemester}`);
    } catch (err) {
      Alert.alert(
        'Export Error',
        err instanceof Error ? err.message : 'Unable to export attendance register.'
      );
    } finally {
      setExportingFile(null);
    }
  };

  const activeTakeSubject = takeSubjects.find((s) => s.id === takeSubjectId);
  const activeRegSubject = regSubjects.find((s) => s.id === regSubjectId);

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 6,
          paddingBottom: activeTab === 'take' && eligibleStudents.length > 0 ? 175 : 115,
        }}
        refreshControl={
          <RefreshControl
            refreshing={
              refetchingEligible || refetchingHistory || refetchingStats || refetchingRegister
            }
            onRefresh={() => {
              if (activeTab === 'take') void refetchEligible();
              else if (activeTab === 'history') void refetchHistory();
              else if (activeTab === 'stats') void refetchStats();
              else void refetchRegister();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* 1. Top Hero Header Card (sleek Dept/Shift + right-aligned Pre-Enroll) */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 16,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 11 }}>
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
              <CheckCircle2 size={21} color="#0a4b32" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18.5, fontWeight: '900', color: '#0f1f17' }}>
                Attendance &amp; Roll Call
              </Text>
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, lineHeight: 17 }}>
                Digital campus attendance, roll sheets &amp; session analytics
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 8,
              paddingTop: 10,
              borderTopWidth: 1,
              borderTopColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1, minWidth: 180 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: '#f8faf9',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                }}
              >
                <Building2 size={12} color="#0a4b32" />
                <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17' }}>
                  {departmentName}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: '#ecfdf5',
                  borderWidth: 1,
                  borderColor: '#cce5d8',
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                }}
              >
                <Clock size={12} color="#047857" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                  {shiftLabel}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setPreEnrollOpen(true)}
              activeOpacity={0.85}
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 11,
                paddingVertical: 8,
                paddingHorizontal: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                marginLeft: 'auto',
              }}
            >
              <UserPlus size={14} color="#fde68a" />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#ffffff' }}>
                Pre-Enroll Students
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. 4-Tab Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 14 }}
          contentContainerStyle={{ gap: 6, paddingBottom: 2 }}
        >
          {(
            [
              { key: 'take', label: 'Take Attendance', icon: Calendar },
              { key: 'history', label: 'Session History', icon: Clock },
              { key: 'stats', label: 'Analytics & Stats', icon: BarChart3 },
              { key: 'register', label: 'Attendance Register', icon: FileText },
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
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 13,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: active ? '#ffffff' : '#f1f5f3',
                  borderWidth: 1,
                  borderColor: active ? '#0a4b32' : '#e2e8e4',
                }}
              >
                <Icon size={14} color={active ? '#0a4b32' : '#5a6b62'} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? '800' : '700',
                    color: active ? '#0a4b32' : '#5a6b62',
                  }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ================= TAB 1: TAKE ATTENDANCE ================= */}
        {activeTab === 'take' && (
          <View style={{ gap: 12 }}>
            {/* Daily Digital Attendance Header & 4-Metric Bar */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <CheckCircle2 size={15} color="#0a4b32" />
                </View>
                <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                  Daily Digital Attendance &amp; Roll Call
                </Text>
              </View>
              <Text style={{ fontSize: 11.5, color: '#5a6b62', marginBottom: 12 }}>
                Select semester, subject, and date to record and submit student attendance
              </Text>

              {/* 4-Metric Bar */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#f8faf9',
                  borderRadius: 14,
                  paddingVertical: 10,
                  borderWidth: 1,
                  borderColor: '#edf2ef',
                  marginBottom: 14,
                }}
              >
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>TOTAL</Text>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
                    {eligibleStudents.length}
                  </Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#047857' }}>PRESENT</Text>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#047857', marginTop: 2 }}>
                    {presentCount}
                  </Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#dc2626' }}>ABSENT</Text>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#dc2626', marginTop: 2 }}>
                    {absentCount}
                  </Text>
                </View>
                <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 10, fontWeight: '700', color: '#b45309' }}>RATE</Text>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#0a4b32', marginTop: 2 }}>
                    {attendanceRate}%
                  </Text>
                </View>
              </View>

              {/* Form Controls */}
              <View style={{ gap: 10 }}>
                <View>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                    Semester Level *
                  </Text>
                  <TouchableOpacity
                    onPress={() => setTakeSemModal(true)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 11,
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      Semester {takeSemester} ({getOrdinal(takeSemester)})
                    </Text>
                    <ChevronDown size={16} color="#5a6b62" />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                    Course / Subject *
                  </Text>
                  <TouchableOpacity
                    onPress={() => setTakeSubModal(true)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 11,
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}>
                      {loadingTakeSubjects
                        ? 'Loading subjects...'
                        : activeTakeSubject
                          ? `${activeTakeSubject.code} - ${activeTakeSubject.name}`
                          : 'No subjects in this semester'}
                    </Text>
                    <ChevronDown size={16} color="#5a6b62" />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                    Session Date *
                  </Text>
                  <TextInput
                    value={sessionDate}
                    onChangeText={setSessionDate}
                    placeholder="YYYY-MM-DD"
                    style={{
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                      fontWeight: '700',
                      color: '#0f1f17',
                    }}
                  />
                </View>

                <View>
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                    Class Category
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      backgroundColor: '#f1f5f3',
                      borderRadius: 12,
                      padding: 4,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    {(['THEORY', 'PRACTICAL'] as const).map((cat) => {
                      const active = classType === cat;
                      return (
                        <TouchableOpacity
                          key={cat}
                          onPress={() => setClassType(cat)}
                          style={{
                            flex: 1,
                            paddingVertical: 9,
                            borderRadius: 9,
                            alignItems: 'center',
                            backgroundColor: active ? '#0a4b32' : 'transparent',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '800',
                              color: active ? '#ffffff' : '#475569',
                            }}
                          >
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {duplicateSession && (
                  <View
                    style={{
                      backgroundColor: '#fffbeb',
                      borderWidth: 1,
                      borderColor: '#fde68a',
                      borderRadius: 12,
                      padding: 12,
                      gap: 8,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <AlertTriangle size={16} color="#b45309" />
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400e', flex: 1 }}>
                        {classType} attendance already submitted for {sessionDate}.
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setBreakdownSessionId(duplicateSession.id)}
                      style={{
                        alignSelf: 'flex-start',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                        backgroundColor: '#ffffff',
                        borderWidth: 1,
                        borderColor: '#f59e0b',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Eye size={13} color="#b45309" />
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#b45309' }}>
                        View &amp; Edit Existing Session
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>

            {/* Student Roster Search & Bulk Controls */}
            {loadingStudents ? (
              <TeacherAttendanceSkeleton />
            ) : eligibleStudents.length === 0 ? (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 26,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 8,
                }}
              >
                <Users size={30} color="#94a3b8" />
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                  No Students Found in Scope
                </Text>
                <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center' }}>
                  No active or pre-enrolled students for Semester {takeSemester} in {shiftLabel}.
                </Text>
                <TouchableOpacity
                  onPress={() => setPreEnrollOpen(true)}
                  style={{
                    marginTop: 4,
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                    + Pre-Enroll Missing Students
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 18,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                    gap: 10,
                  }}
                >
                  {/* Search Input */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: studentSearch ? '#0a4b32' : '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 11,
                      height: 42,
                      gap: 8,
                    }}
                  >
                    <Search size={15} color="#5a6b62" />
                    <TextInput
                      value={studentSearch}
                      onChangeText={setStudentSearch}
                      placeholder="Search by name, roll no, or reg no..."
                      placeholderTextColor="#94a3b8"
                      style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#0f1f17' }}
                    />
                    {studentSearch.length > 0 && (
                      <TouchableOpacity onPress={() => setStudentSearch('')}>
                        <X size={15} color="#5a6b62" />
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Status Filter Pills */}
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    {(
                      [
                        { key: 'ALL', label: `All (${eligibleStudents.length})` },
                        { key: 'PRESENT', label: `Present (${presentCount})` },
                        { key: 'ABSENT', label: `Absent (${absentCount})` },
                      ] as const
                    ).map((f) => {
                      const active = statusFilter === f.key;
                      return (
                        <TouchableOpacity
                          key={f.key}
                          onPress={() => setStatusFilter(f.key)}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 7,
                            borderRadius: 999,
                            backgroundColor: active ? '#0a4b32' : '#f8faf9',
                            borderWidth: 1,
                            borderColor: active ? '#0a4b32' : '#e2e8e4',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11.5,
                              fontWeight: '800',
                              color: active ? '#ffffff' : '#334155',
                            }}
                          >
                            {f.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Bulk Actions */}
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <TouchableOpacity
                      onPress={() => {
                        const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                        eligibleStudents.forEach((s) => (next[s.id] = 'PRESENT'));
                        setAttendanceMap(next);
                      }}
                      style={{
                        backgroundColor: '#ecfdf5',
                        borderWidth: 1,
                        borderColor: '#a7f3d0',
                        paddingHorizontal: 11,
                        paddingVertical: 7,
                        borderRadius: 9,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#047857' }}>
                        Mark All Present
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                        eligibleStudents.forEach((s) => (next[s.id] = 'ABSENT'));
                        setAttendanceMap(next);
                      }}
                      style={{
                        backgroundColor: '#fff1f2',
                        borderWidth: 1,
                        borderColor: '#fecdd3',
                        paddingHorizontal: 11,
                        paddingVertical: 7,
                        borderRadius: 9,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#be123c' }}>
                        Mark All Absent
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                        eligibleStudents.forEach((s) => {
                          next[s.id] =
                            (attendanceMap[s.id] || 'PRESENT') === 'PRESENT'
                              ? 'ABSENT'
                              : 'PRESENT';
                        });
                        setAttendanceMap(next);
                      }}
                      style={{
                        backgroundColor: '#f8faf9',
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 11,
                        paddingVertical: 7,
                        borderRadius: 9,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <RotateCcw size={12} color="#334155" />
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155' }}>
                        Invert
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Student Cards */}
                {filteredTakeStudents.map((st) => {
                  const isPresent = (attendanceMap[st.id] || 'PRESENT') === 'PRESENT';
                  return (
                    <View
                      key={st.id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 14,
                        borderWidth: 1,
                        borderColor: isPresent ? '#dce8e1' : '#fecdd3',
                        gap: 10,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <View
                          style={{
                            backgroundColor: '#ecfdf5',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 8,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '900', color: '#0a4b32' }}>
                            {st.rollNo}
                          </Text>
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}
                          >
                            {st.user?.name || 'Student'}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 1 }}>
                            Reg: {st.registrationNo || '—'}
                          </Text>
                        </View>

                        <TouchableOpacity
                          onPress={() => {
                            void Haptics.selectionAsync().catch(() => {});
                            setAttendanceMap((prev) => ({
                              ...prev,
                              [st.id]: isPresent ? 'ABSENT' : 'PRESENT',
                            }));
                          }}
                          activeOpacity={0.8}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            backgroundColor: isPresent ? '#059669' : '#e11d48',
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 10,
                          }}
                        >
                          {isPresent ? (
                            <CheckCircle2 size={14} color="#ffffff" />
                          ) : (
                            <XCircle size={14} color="#ffffff" />
                          )}
                          <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#ffffff' }}>
                            {isPresent ? 'PRESENT' : 'ABSENT'}
                          </Text>
                        </TouchableOpacity>
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          borderWidth: 1,
                          borderColor: '#edf2ef',
                          backgroundColor: '#fafcfb',
                          borderRadius: 10,
                          paddingHorizontal: 10,
                          height: 36,
                          gap: 7,
                        }}
                      >
                        <MessageSquare size={13} color="#94a3b8" />
                        <TextInput
                          value={remarksMap[st.id] || ''}
                          onChangeText={(txt) =>
                            setRemarksMap((prev) => ({ ...prev, [st.id]: txt }))
                          }
                          placeholder="Add note (e.g. Late, Sick leave)..."
                          placeholderTextColor="#94a3b8"
                          style={{ flex: 1, fontSize: 11.5, color: '#0f1f17' }}
                        />
                      </View>
                    </View>
                  );
                })}

                {/* Session Notes + Submit */}
                <View
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 18,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                    gap: 10,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                    Session Notes / Chapter Covered (Optional)
                  </Text>
                  <TextInput
                    value={sessionRemarks}
                    onChangeText={setSessionRemarks}
                    placeholder="e.g. Chapter 3: Functions, practical lab experiments..."
                    placeholderTextColor="#94a3b8"
                    style={{
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 12.5,
                      color: '#0f1f17',
                    }}
                  />

                  <TouchableOpacity
                    onPress={handleSubmitAttendance}
                    disabled={submitAttendanceMutation.isPending || Boolean(duplicateSession)}
                    activeOpacity={0.85}
                    style={{
                      backgroundColor: duplicateSession ? '#94a3b8' : '#0a4b32',
                      borderRadius: 13,
                      paddingVertical: 14,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    {submitAttendanceMutation.isPending ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Send size={15} color="#ffffff" />
                    )}
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#ffffff' }}>
                      {duplicateSession
                        ? `Already Submitted (${classType})`
                        : submitAttendanceMutation.isPending
                          ? 'Submitting...'
                          : `Submit Attendance (${presentCount} Present)`}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        )}

        {/* ================= TAB 2: SESSION HISTORY ================= */}
        {activeTab === 'history' && (
          <View style={{ gap: 12 }}>
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Clock size={17} color="#0a4b32" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
                    Attendance Session Logs &amp; History
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                    Past roll call sessions, lecture dates, class types, and student turnouts
                  </Text>
                </View>
              </View>

              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: '#ecfdf5',
                  borderWidth: 1,
                  borderColor: '#cce5d8',
                  paddingHorizontal: 11,
                  paddingVertical: 5,
                  borderRadius: 999,
                }}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                  Total Sessions: {histTotal}
                </Text>
              </View>

              {/* Class Type Switch */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#f1f5f3',
                  borderRadius: 12,
                  padding: 4,
                }}
              >
                {(
                  [
                    { key: 'ALL', label: 'All Classes' },
                    { key: 'THEORY', label: 'Theory' },
                    { key: 'PRACTICAL', label: 'Practical' },
                  ] as const
                ).map((item) => {
                  const active = histType === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => {
                        setHistType(item.key);
                        setHistPage(1);
                      }}
                      style={{
                        flex: 1,
                        paddingVertical: 8,
                        borderRadius: 9,
                        alignItems: 'center',
                        backgroundColor: active ? '#0a4b32' : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: active ? '#ffffff' : '#475569',
                        }}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Semester Filter */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Filter size={14} color="#5a6b62" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
                    Semester:
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setHistSemModal(true)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 10,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    backgroundColor: '#ffffff',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0f1f17' }}>
                    {histSemester ? `Semester ${histSemester}` : 'All Semesters'}
                  </Text>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>
              </View>
            </View>

            {loadingHistory ? (
              <TeacherAttendanceSkeleton />
            ) : historySessions.length === 0 ? (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 32,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: '#cbd5e1',
                }}
              >
                <FileText size={34} color="#94a3b8" />
                <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
                  No matching attendance sessions found
                </Text>
                <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
                  Try adjusting your class type or semester filter.
                </Text>
              </View>
            ) : (
              <>
                {historySessions.map((sess) => {
                  const total = sess.totalCount ?? 0;
                  const present = sess.presentCount ?? 0;
                  const turnout = total > 0 ? Math.round((present / total) * 100) : 0;
                  return (
                    <View
                      key={sess.id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 18,
                        padding: 15,
                        borderWidth: 1,
                        borderColor: '#e2e8e4',
                        gap: 10,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 6,
                        }}
                      >
                        <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#0f1f17' }}>
                          {sess.subject.code} - {sess.subject.name}
                        </Text>
                        <View
                          style={{
                            backgroundColor: '#ecfdf5',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: '#cce5d8',
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '800', color: '#047857' }}>
                            Semester {sess.semester}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: '#eff6ff',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: '#bfdbfe',
                          }}
                        >
                          <Text style={{ fontSize: 10, fontWeight: '800', color: '#1d4ed8' }}>
                            {sess.type}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        <Calendar size={12} color="#5a6b62" />
                        <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                          {sess.date?.split('T')[0]}
                        </Text>
                      </View>

                      <View
                        style={{
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: '#f1f5f9',
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <View>
                          <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32' }}>
                            {turnout}% ({present}/{total})
                          </Text>
                          <Text style={{ fontSize: 10.5, color: '#5a6b62' }}>
                            Attendance Turnout
                          </Text>
                        </View>

                        <TouchableOpacity
                          onPress={() => setBreakdownSessionId(sess.id)}
                          activeOpacity={0.85}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            backgroundColor: '#ffffff',
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 10,
                          }}
                        >
                          <Eye size={14} color="#0a4b32" />
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                            View &amp; Edit
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}

                <Pagination
                  currentPage={histPage}
                  totalPages={histTotalPages}
                  onPageChange={setHistPage}
                />
              </>
            )}
          </View>
        )}

        {/* ================= TAB 3: ANALYTICS & STATS ================= */}
        {activeTab === 'stats' && (
          <View style={{ gap: 12 }}>
            {loadingStats ? (
              <TeacherAttendanceSkeleton />
            ) : (
              <>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                        TOTAL SESSIONS
                      </Text>
                      <Calendar size={16} color="#0a4b32" />
                    </View>
                    <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
                      {totalHeldSessions}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
                      Classes Conducted
                    </Text>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                        TURNOUT RATE
                      </Text>
                      <TrendingUp size={16} color="#059669" />
                    </View>
                    <Text style={{ fontSize: 22, fontWeight: '900', color: '#059669', marginTop: 8 }}>
                      {overallTurnout}%
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
                      Average Student Turnout
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                        CLASSIFICATION
                      </Text>
                      <Layers size={16} color="#b45309" />
                    </View>
                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
                      {totalTheorySessions} Th / {totalPracticalSessions} Lab
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
                      Theory &amp; Practical Classes
                    </Text>
                  </View>

                  <View
                    style={{
                      flex: 1,
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                        ACTIVE COURSES
                      </Text>
                      <BookOpen size={16} color="#2563eb" />
                    </View>
                    <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
                      {statSubjects.length}
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
                      Department Subjects
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 18,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <BarChart3 size={17} color="#0a4b32" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                        Course-wise Attendance Performance
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                        Detailed breakdown of classes held and attendance rates per course
                      </Text>
                    </View>
                  </View>

                  {statSubjects.length === 0 ? (
                    <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 16 }}>
                      No subject attendance stats available yet.
                    </Text>
                  ) : (
                    statSubjects.map((sub) => {
                      const pct = Math.round(sub.averageAttendanceRate || 0);
                      return (
                        <View
                          key={sub.subjectId}
                          style={{
                            backgroundColor: '#f8faf9',
                            borderRadius: 12,
                            padding: 12,
                            borderWidth: 1,
                            borderColor: '#edf2ef',
                          }}
                        >
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                                {sub.subjectCode}
                              </Text>
                              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', marginTop: 1 }}>
                                {sub.subjectName}
                              </Text>
                              <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                                Classes Conducted: {sub.totalSessionsHeld}
                              </Text>
                            </View>
                            <Text style={{ fontSize: 14, fontWeight: '900', color: '#047857' }}>
                              {pct}%
                            </Text>
                          </View>
                          <View
                            style={{
                              height: 5,
                              backgroundColor: '#e2e8e4',
                              borderRadius: 3,
                              marginTop: 8,
                              overflow: 'hidden',
                            }}
                          >
                            <View
                              style={{
                                height: '100%',
                                width: `${Math.min(100, Math.max(0, pct))}%`,
                                backgroundColor: '#10b981',
                                borderRadius: 3,
                              }}
                            />
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              </>
            )}
          </View>
        )}

        {/* ================= TAB 4: ATTENDANCE REGISTER ================= */}
        {activeTab === 'register' && (
          <View style={{ gap: 12 }}>
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Calendar size={17} color="#0a4b32" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
                    Multi-Date Attendance Register
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                    View date-by-date student roll sheet and export official landscape reports
                  </Text>
                </View>
              </View>

              {/* Export PDF & Excel */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => void handleExportRegister('pdf')}
                  disabled={exportingFile !== null}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingVertical: 10,
                    backgroundColor: '#ffffff',
                  }}
                >
                  {exportingFile === 'pdf' ? (
                    <ActivityIndicator size="small" color="#dc2626" />
                  ) : (
                    <Download size={14} color="#dc2626" />
                  )}
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                    Export PDF
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => void handleExportRegister('excel')}
                  disabled={exportingFile !== null}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingVertical: 10,
                    backgroundColor: '#ffffff',
                  }}
                >
                  {exportingFile === 'excel' ? (
                    <ActivityIndicator size="small" color="#059669" />
                  ) : (
                    <FileText size={14} color="#059669" />
                  )}
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                    Export Excel
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Register Filters */}
              <View style={{ gap: 10 }}>
                <View>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                    SEMESTER *
                  </Text>
                  <TouchableOpacity
                    onPress={() => setRegSemModal(true)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      Semester {regSemester}
                    </Text>
                    <ChevronDown size={15} color="#5a6b62" />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                    SELECT SUBJECT *
                  </Text>
                  <TouchableOpacity
                    onPress={() => setRegSubModal(true)}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                    }}
                  >
                    <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}>
                      {activeRegSubject
                        ? `${activeRegSubject.code} - ${activeRegSubject.name}`
                        : 'Select Subject'}
                    </Text>
                    <ChevronDown size={15} color="#5a6b62" />
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                      FROM DATE
                    </Text>
                    <TextInput
                      value={regFromDate}
                      onChangeText={setRegFromDate}
                      placeholder="YYYY-MM-DD"
                      style={{
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        borderRadius: 11,
                        paddingHorizontal: 10,
                        paddingVertical: 9,
                        fontSize: 12.5,
                        fontWeight: '600',
                        color: '#0f1f17',
                      }}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                      TO DATE
                    </Text>
                    <TextInput
                      value={regToDate}
                      onChangeText={setRegToDate}
                      placeholder="YYYY-MM-DD"
                      style={{
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        borderRadius: 11,
                        paddingHorizontal: 10,
                        paddingVertical: 9,
                        fontSize: 12.5,
                        fontWeight: '600',
                        color: '#0f1f17',
                      }}
                    />
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => void refetchRegister()}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: '#0a4b32',
                    borderRadius: 12,
                    paddingVertical: 12,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                    Load Register
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 3 Mini KPI Tiles */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                  ENROLLED
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 4 }}>
                  {registerData?.summary?.totalStudents ?? regStudents.length}
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                  CLASSES
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 4 }}>
                  {registerData?.summary?.totalClassDays ?? registerData?.totalHeld ?? regDates.length}
                </Text>
              </View>
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                  AVG TURNOUT
                </Text>
                <Text style={{ fontSize: 18, fontWeight: '900', color: '#b45309', marginTop: 4 }}>
                  {Math.round(registerData?.summary?.averageAttendanceRate ?? 0)}%
                </Text>
              </View>
            </View>

            {/* Register Table */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 11,
                  height: 40,
                  gap: 8,
                }}
              >
                <Search size={15} color="#5a6b62" />
                <TextInput
                  value={regSearch}
                  onChangeText={setRegSearch}
                  placeholder="Filter by roll or student name..."
                  placeholderTextColor="#94a3b8"
                  style={{ flex: 1, fontSize: 12.5, color: '#0f1f17' }}
                />
              </View>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Swipe horizontally to view dates
                </Text>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                  Showing {regStudents.length} Students
                </Text>
              </View>

              {loadingRegister ? (
                <TeacherAttendanceSkeleton />
              ) : regStudents.length === 0 ? (
                <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 20 }}>
                  No register records found for this selection.
                </Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
                  <View
                    style={{
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        backgroundColor: '#0a4b32',
                        paddingVertical: 10,
                        paddingHorizontal: 10,
                      }}
                    >
                      <Text style={{ width: 76, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                        ROLL NO
                      </Text>
                      <Text style={{ width: 150, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                        STUDENT NAME
                      </Text>
                      <Text style={{ width: 42, fontSize: 11, fontWeight: '800', color: '#a7f3d0', textAlign: 'center' }}>
                        P
                      </Text>
                      <Text style={{ width: 42, fontSize: 11, fontWeight: '800', color: '#fda4af', textAlign: 'center' }}>
                        A
                      </Text>
                      <Text style={{ width: 50, fontSize: 11, fontWeight: '800', color: '#fde68a', textAlign: 'center' }}>
                        %
                      </Text>
                      {regDates.map((d) => (
                        <Text
                          key={d}
                          style={{ width: 64, fontSize: 10, fontWeight: '700', color: '#e2f5ec', textAlign: 'center' }}
                        >
                          {d.slice(5)}
                        </Text>
                      ))}
                    </View>

                    {regStudents.map((row, idx) => (
                      <View
                        key={row.studentId}
                        style={{
                          flexDirection: 'row',
                          paddingVertical: 9,
                          paddingHorizontal: 10,
                          backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8faf9',
                          borderTopWidth: 1,
                          borderTopColor: '#edf2ef',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ width: 76, fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                          {row.rollNo}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{ width: 150, fontSize: 12, fontWeight: '700', color: '#0f1f17', paddingRight: 6 }}
                        >
                          {row.name}
                        </Text>
                        <Text style={{ width: 42, fontSize: 11.5, fontWeight: '800', color: '#047857', textAlign: 'center' }}>
                          {row.totalPresent}
                        </Text>
                        <Text style={{ width: 42, fontSize: 11.5, fontWeight: '800', color: '#dc2626', textAlign: 'center' }}>
                          {row.totalAbsent}
                        </Text>
                        <Text style={{ width: 50, fontSize: 11.5, fontWeight: '900', color: '#0f1f17', textAlign: 'center' }}>
                          {Math.round(row.percentage)}%
                        </Text>
                        {regDates.map((d) => {
                          const mark =
                            row.attendanceMap?.[d] ||
                            (row.statuses?.[d] === 'PRESENT'
                              ? 'P'
                              : row.statuses?.[d] === 'ABSENT'
                                ? 'A'
                                : '-');
                          return (
                            <Text
                              key={d}
                              style={{
                                width: 64,
                                fontSize: 11,
                                fontWeight: '800',
                                textAlign: 'center',
                                color: mark === 'P' ? '#047857' : mark === 'A' ? '#dc2626' : '#94a3b8',
                              }}
                            >
                              {mark}
                            </Text>
                          );
                        })}
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Sticky Floating Submit Bar for Take Attendance (so teacher can submit anytime without scrolling down) */}
      {activeTab === 'take' && eligibleStudents.length > 0 && (
        <View
          pointerEvents="box-none"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 84,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: '97%',
              maxWidth: 720,
              backgroundColor: '#ffffff',
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderWidth: 1,
              borderColor: '#dce3df',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              shadowColor: '#0f1f17',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.12,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62', letterSpacing: 0.5 }}>
                ATTENDANCE RATE
              </Text>
              <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#0f1f17', marginTop: 1 }}>
                <Text style={{ color: '#047857' }}>{presentCount} Present</Text> •{' '}
                <Text style={{ color: '#dc2626' }}>{absentCount} Absent</Text> ({attendanceRate}%)
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleSubmitAttendance}
              disabled={submitAttendanceMutation.isPending || Boolean(duplicateSession)}
              activeOpacity={0.85}
              style={{
                backgroundColor: duplicateSession ? '#94a3b8' : '#0a4b32',
                borderRadius: 12,
                paddingHorizontal: 14,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {submitAttendanceMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Send size={14} color="#ffffff" />
              )}
              <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#ffffff' }}>
                {duplicateSession ? 'Submitted' : 'Submit'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Semester Picker Modal (shared helper) */}
      <Modal
        visible={takeSemModal || histSemModal || regSemModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setTakeSemModal(false);
          setHistSemModal(false);
          setRegSemModal(false);
        }}
      >
        <Pressable
          onPress={() => {
            setTakeSemModal(false);
            setHistSemModal(false);
            setRegSemModal(false);
          }}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 340,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Semester
            </Text>
            {histSemModal && (
              <TouchableOpacity
                onPress={() => {
                  setHistSemester(undefined);
                  setHistPage(1);
                  setHistSemModal(false);
                }}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  padding: 11,
                  borderRadius: 10,
                  backgroundColor: histSemester === undefined ? '#ecfdf5' : '#ffffff',
                  borderWidth: 1,
                  borderColor: histSemester === undefined ? '#0a4b32' : '#e2e8e4',
                  marginBottom: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  All Semesters
                </Text>
                {histSemester === undefined && <Check size={16} color="#0a4b32" />}
              </TouchableOpacity>
            )}
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const currentVal = takeSemModal
                ? takeSemester
                : histSemModal
                  ? histSemester
                  : regSemester;
              const active = currentVal === sem;
              return (
                <TouchableOpacity
                  key={sem}
                  onPress={() => {
                    if (takeSemModal) {
                      setTakeSemester(sem);
                      setTakeSemModal(false);
                    } else if (histSemModal) {
                      setHistSemester(sem);
                      setHistPage(1);
                      setHistSemModal(false);
                    } else {
                      setRegSemester(sem);
                      setRegSemModal(false);
                    }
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
                    Semester {sem} ({getOrdinal(sem)})
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Subject Picker Modal */}
      <Modal
        visible={takeSubModal || regSubModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setTakeSubModal(false);
          setRegSubModal(false);
        }}
      >
        <Pressable
          onPress={() => {
            setTakeSubModal(false);
            setRegSubModal(false);
          }}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 380,
              maxHeight: '70%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Course / Subject
            </Text>
            <ScrollView showsVerticalScrollIndicator>
              {(takeSubModal ? takeSubjects : regSubjects).map((sub) => {
                const active = (takeSubModal ? takeSubjectId : regSubjectId) === sub.id;
                return (
                  <TouchableOpacity
                    key={sub.id}
                    onPress={() => {
                      if (takeSubModal) {
                        setTakeSubjectId(sub.id);
                        setTakeSubModal(false);
                      } else {
                        setRegSubjectId(sub.id);
                        setRegSubModal(false);
                      }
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

      {/* Pre-Enroll Student Modal */}
      <Modal
        visible={preEnrollOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPreEnrollOpen(false)}
      >
        <Pressable
          onPress={() => setPreEnrollOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 18,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 400,
              backgroundColor: '#ffffff',
              borderRadius: 22,
              padding: 18,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Pre-Enroll Student (Sem {takeSemester})
              </Text>
              <TouchableOpacity onPress={() => setPreEnrollOpen(false)}>
                <X size={18} color="#334155" />
              </TouchableOpacity>
            </View>

            <TextInput
              value={peName}
              onChangeText={setPeName}
              placeholder="Student Full Name *"
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
            />
            <TextInput
              value={peRoll}
              onChangeText={setPeRoll}
              placeholder="Board Roll No *"
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
            />
            <TextInput
              value={peReg}
              onChangeText={setPeReg}
              placeholder="Registration No (Optional)"
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
            />
            <TextInput
              value={pePhone}
              onChangeText={setPePhone}
              placeholder="Phone No (Optional)"
              keyboardType="phone-pad"
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 13,
              }}
            />

            <TouchableOpacity
              onPress={() => {
                if (!peName.trim() || !peRoll.trim()) {
                  Alert.alert('Validation', 'Name and Roll No are required.');
                  return;
                }
                preEnrollMutation.mutate();
              }}
              disabled={preEnrollMutation.isPending}
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 12,
                paddingVertical: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                {preEnrollMutation.isPending ? 'Enrolling...' : 'Pre-Enroll Student'}
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      <CustomAlertModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        variant={alertModal.variant}
        buttonText="OK"
        onClose={() => setAlertModal((prev) => ({ ...prev, visible: false }))}
      />

      <SessionBreakdownModal
        sessionId={breakdownSessionId}
        onClose={() => setBreakdownSessionId(null)}
        onUpdated={() => {
          void refetchHistory();
        }}
      />
    </SafeAreaView>
  );
}
