import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { syncEngine } from '@/offline/syncEngine';
import { useAuthStore } from '@/store/authStore';
import { TeacherAttendanceSkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import { SessionBreakdownModal } from '@/components/dashboard/teacher/attendance/SessionBreakdownModal';
import { TakeAttendanceTab } from '@/components/dashboard/teacher/attendance/TakeAttendanceTab';
import { SessionHistoryTab } from '@/components/dashboard/teacher/attendance/SessionHistoryTab';
import { AnalyticsStatsTab } from '@/components/dashboard/teacher/attendance/AnalyticsStatsTab';
import { AttendanceRegisterTab } from '@/components/dashboard/teacher/attendance/AttendanceRegisterTab';
import { PreEnrollModal } from '@/components/dashboard/teacher/attendance/PreEnrollModal';
import { downloadPdfDirectly } from '@/utils/downloadPdf';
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
  }, [activeTab, takeSubjectId, takeSemester]);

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
          paddingTop: 6,
          paddingBottom: activeTab === 'take' && eligibleStudents.length > 0 ? 175 : 115,
        }}
        refreshControl={
          <RefreshControl
            refreshing={
              refetchingEligible || refetchingHistory || refetchingStats || refetchingRegister
            }
            onRefresh={() => {
              void syncEngine.syncNow().then(() => {
                if (activeTab === 'take') void refetchEligible();
                else if (activeTab === 'history') void refetchHistory();
                else if (activeTab === 'stats') void refetchStats();
                else void refetchRegister();
              });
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

        {activeTab === 'take' && (
          <TakeAttendanceTab
            eligibleStudents={eligibleStudents}
            filteredTakeStudents={filteredTakeStudents}
            presentCount={presentCount}
            absentCount={absentCount}
            attendanceRate={attendanceRate}
            takeSemester={takeSemester}
            onOpenSemModal={() => setTakeSemModal(true)}
            loadingTakeSubjects={loadingTakeSubjects}
            activeTakeSubject={activeTakeSubject}
            onOpenSubModal={() => setTakeSubModal(true)}
            sessionDate={sessionDate}
            setSessionDate={setSessionDate}
            classType={classType}
            setClassType={setClassType}
            duplicateSession={duplicateSession}
            onOpenBreakdown={setBreakdownSessionId}
            loadingStudents={loadingStudents}
            shiftLabel={shiftLabel}
            onOpenPreEnroll={() => setPreEnrollOpen(true)}
            studentSearch={studentSearch}
            setStudentSearch={setStudentSearch}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            attendanceMap={attendanceMap}
            setAttendanceMap={setAttendanceMap}
            remarksMap={remarksMap}
            setRemarksMap={setRemarksMap}
            sessionRemarks={sessionRemarks}
            setSessionRemarks={setSessionRemarks}
            isSubmitting={submitAttendanceMutation.isPending}
            onSubmitAttendance={handleSubmitAttendance}
          />
        )}

        {activeTab === 'history' && (
          <SessionHistoryTab
            histTotal={histTotal}
            histType={histType}
            setHistType={setHistType}
            histSemester={histSemester}
            setHistPage={setHistPage}
            onOpenSemModal={() => setHistSemModal(true)}
            loadingHistory={loadingHistory}
            historySessions={historySessions}
            histPage={histPage}
            histTotalPages={histTotalPages}
            onViewSession={setBreakdownSessionId}
          />
        )}

        {activeTab === 'stats' && (
          <AnalyticsStatsTab
            loadingStats={loadingStats}
            totalHeldSessions={totalHeldSessions}
            overallTurnout={overallTurnout}
            totalTheorySessions={totalTheorySessions}
            totalPracticalSessions={totalPracticalSessions}
            statSubjects={statSubjects}
          />
        )}

        {activeTab === 'register' && (
          <AttendanceRegisterTab
            exportingFile={exportingFile}
            onExportRegister={(fmt) => void handleExportRegister(fmt)}
            regSemester={regSemester}
            onOpenSemModal={() => setRegSemModal(true)}
            activeRegSubject={activeRegSubject}
            onOpenSubModal={() => setRegSubModal(true)}
            regFromDate={regFromDate}
            setRegFromDate={setRegFromDate}
            regToDate={regToDate}
            setRegToDate={setRegToDate}
            onLoadRegister={() => void refetchRegister()}
            registerData={registerData}
            regStudents={regStudents}
            regDates={regDates}
            regSearch={regSearch}
            setRegSearch={setRegSearch}
            loadingRegister={loadingRegister}
          />
        )}
      </ScrollView>

      {/* Sticky Floating Submit Bar for Take Attendance (hides smoothly when near bottom) */}
      {activeTab === 'take' && eligibleStudents.length > 0 && (
        <Animated.View
          pointerEvents={isNearBottom ? 'none' : 'box-none'}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 98,
            alignItems: 'center',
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
        </Animated.View>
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

      <PreEnrollModal
        visible={preEnrollOpen}
        semester={takeSemester}
        peName={peName}
        setPeName={setPeName}
        peRoll={peRoll}
        setPeRoll={setPeRoll}
        peReg={peReg}
        setPeReg={setPeReg}
        pePhone={pePhone}
        setPePhone={setPePhone}
        isPending={preEnrollMutation.isPending}
        onSubmit={() => preEnrollMutation.mutate()}
        onClose={() => setPreEnrollOpen(false)}
      />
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
