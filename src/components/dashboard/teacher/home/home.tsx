import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { academicFeaturesService, teacherApi } from '@/services/portalApis';
import { useAuthStore } from '@/store/authStore';
import { TeacherDashboardSkeleton } from '@/components/common/Skeleton';
import { SyncStatusBar } from '@/components/common/SyncStatusBar';
import { syncEngine } from '@/offline/syncEngine';
import { MasterOverviewModal } from '@/components/dashboard/teacher/home/MasterOverviewModal';
import {
  BookOpen,
  Users,
  CheckCircle2,
  ClipboardList,
  Calendar,
  ArrowRight,
  AlertTriangle,
  AlertCircle,
  Sun,
  Moon,
  Clock,
  FileText,
  ChevronRight,
  Award,
  Settings,
} from 'lucide-react-native';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatExamDate(raw?: string): string {
  if (!raw) return 'TBD';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.split('T')[0];
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TeacherDashboard() {
  const { user, currentInstitute, activeShift } = useAuthStore();
  const [masterPdfModalOpen, setMasterPdfModalOpen] = useState(false);

  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const { data: stats, refetch: refetchStats } = useQuery({
    queryKey: ['teacher-attendance-stats'],
    queryFn: () => teacherApi.getAttendanceStats(),
  });

  const { data: reminders = [], refetch: refetchReminders } = useQuery({
    queryKey: ['teacher-upcoming-reminders'],
    queryFn: () => academicFeaturesService.getUpcomingReminders(),
  });

  const { data: resultsData, refetch: refetchResults } = useQuery({
    queryKey: ['teacher-dashboard-results'],
    queryFn: () => teacherApi.getResults({ limit: 3 }),
  });

  const { data: diaryData, refetch: refetchDiary } = useQuery({
    queryKey: ['teacher-diary-recent'],
    queryFn: () => teacherApi.getDiaryList(),
  });

  const greeting = useMemo(() => getTimeGreeting(), []);
  const isEvening = useMemo(() => new Date().getHours() >= 17, []);
  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    []
  );

  const approvalStatus =
    overview?.profile?.approvalStatus ||
    user?.teacherProfile?.approvalStatus ||
    user?.teacherApprovalStatus ||
    'APPROVED';

  const departmentName =
    overview?.scope?.departmentName ||
    overview?.profile?.department?.name ||
    user?.teacherProfile?.department?.name ||
    'Academic Department';

  const deptCode =
    overview?.profile?.department?.code ||
    user?.teacherProfile?.department?.code ||
    '';

  const designation =
    overview?.profile?.designation ||
    user?.teacherProfile?.designation ||
    'Faculty Member';

  const instituteName =
    overview?.scope?.instituteName ||
    overview?.profile?.institute?.name ||
    user?.teacherProfile?.institute?.name ||
    currentInstitute.name;

  const departmentId =
    overview?.scope?.departmentId ||
    overview?.profile?.department?.id ||
    user?.teacherProfile?.department?.id ||
    '';

  const teacherName = overview?.profile?.name || user?.name || 'Faculty';

  const totalStudents = overview?.overview?.totalStudents ?? 0;
  const assignedClassesCount = overview?.overview?.assignedClasses ?? 0;
  const subjects = stats?.subjects || [];

  const avgAttendanceNum =
    subjects.length > 0
      ? Math.round(
          subjects.reduce((sum, s) => sum + (s.averageAttendanceRate || 0), 0) /
            subjects.length
        )
      : 0;

  const pendingEvaluations =
    overview?.overview?.pendingTasks?.pendingEvaluations ?? 0;
  const todaysClasses = overview?.overview?.todaysClasses || [];
  const recentExams = resultsData?.results || [];
  const recentDiaryEntries = (diaryData?.entries || []).slice(0, 3);

  const effectiveShift = overview?.profile?.shift || activeShift;
  const shiftLabel =
    effectiveShift === 'SECOND_SHIFT' ? 'Shift 2 Day' : 'Shift 1 Morning';
  const departmentBadge =
    overview?.profile?.department?.code ||
    overview?.profile?.department?.name ||
    deptCode ||
    departmentName;

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 4,
          paddingBottom: 105,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void syncEngine.syncNow().then(() => {
                void refetch();
                void refetchStats();
                void refetchReminders();
                void refetchResults();
                void refetchDiary();
              });
            }}
            tintColor="#0a4b32"
          />
        }
      >
        <SyncStatusBar />
        {isLoading && !overview ? (
          <TeacherDashboardSkeleton />
        ) : (
          <>
            {/* Approval Alert */}
            {approvalStatus === 'PENDING' && (
              <View
                style={{
                  backgroundColor: '#fef8ec',
                  borderRadius: 16,
                  padding: 14,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: '#fde68a',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <AlertTriangle size={18} color="#b45309" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#92400e' }}>
                    Faculty Approval Pending
                  </Text>
                  <Text style={{ fontSize: 11, color: '#b45309', marginTop: 2 }}>
                    Your registration at {instituteName} is awaiting administrator verification.
                  </Text>
                </View>
              </View>
            )}

            {isError && (
              <View
                style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: '#fecaca',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} color="#dc2626" />
                <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
                  {error instanceof Error ? error.message : 'Unable to load faculty overview.'}
                </Text>
              </View>
            )}

            {/* 1. Hero Faculty Workstation Card (matches Image 1) */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 24,
                padding: 18,
                marginBottom: 16,
                shadowColor: '#0a4b32',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.2,
                shadowRadius: 14,
                elevation: 6,
                borderWidth: 1,
                borderColor: '#0d593c',
              }}
            >
              {/* Top Institute Full-Width Pill + Shift & Date Row */}
              <View style={{ gap: 8, marginBottom: 14 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    alignSelf: 'flex-start',
                    backgroundColor: 'rgba(255, 255, 255, 0.14)',
                    paddingHorizontal: 11,
                    paddingVertical: 5,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.2)',
                  }}
                >
                  <View
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 3,
                      backgroundColor: '#fbbf24',
                      marginRight: 7,
                    }}
                  />
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#ffffff', flexShrink: 1 }}>
                    {instituteName}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <View
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.2)',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: 'rgba(110, 231, 183, 0.3)',
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#a7f3d0' }}>
                      {shiftLabel}
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      gap: 5,
                    }}
                  >
                    <Calendar size={11} color="#fde68a" />
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#e2f5ec' }}>
                      {todayLabel}
                    </Text>
                  </View>
                </View>
              </View>

              {/* 2-Line Greeting */}
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#d1fae5' }}>
                    {greeting},
                  </Text>
                  {isEvening ? (
                    <Moon size={16} color="#fbbf24" style={{ marginLeft: 7 }} />
                  ) : (
                    <Sun size={16} color="#fbbf24" style={{ marginLeft: 7 }} />
                  )}
                </View>
                <Text
                  style={{
                    fontSize: 23,
                    fontWeight: '900',
                    color: '#ffffff',
                    marginTop: 2,
                    lineHeight: 29,
                  }}
                >
                  {teacherName}
                </Text>
              </View>

              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#fbbf24', marginTop: 6 }}>
                {designation}{' '}
                <Text style={{ color: '#e2f5ec', fontWeight: '600' }}>
                  • {departmentName}
                </Text>
              </Text>

              <Text
                style={{
                  fontSize: 12,
                  color: 'rgba(209, 250, 229, 0.85)',
                  marginTop: 6,
                  lineHeight: 18,
                }}
              >
                Welcome to your faculty workstation. Review today&apos;s teaching timetable, submit
                digital roll call, and track continuous assessments.
              </Text>

              {/* Polished Hero Action Buttons */}
              <View style={{ gap: 10, marginTop: 16 }}>
                <TouchableOpacity
                  onPress={() => setMasterPdfModalOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: '#d19225',
                    borderRadius: 14,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                    borderWidth: 1,
                    borderColor: '#eab308',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.18,
                    shadowRadius: 8,
                    elevation: 3,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 10,
                        backgroundColor: 'rgba(255,255,255,0.22)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FileText size={16} color="#ffffff" />
                    </View>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#ffffff' }}>
                      Master Overview PDF
                    </Text>
                  </View>
                  <ArrowRight size={16} color="#ffffff" />
                </TouchableOpacity>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <TouchableOpacity
                    onPress={() => router.push('/(teacher)/diary')}
                    activeOpacity={0.85}
                    style={{
                      flex: 1,
                      backgroundColor: 'rgba(255, 255, 255, 0.12)',
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.24)',
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                    }}
                  >
                    <BookOpen size={15} color="#a7f3d0" />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                      Class Diary
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => router.push('/(teacher)/results')}
                    activeOpacity={0.85}
                    style={{
                      flex: 1,
                      backgroundColor: 'rgba(255, 255, 255, 0.12)',
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.24)',
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                    }}
                  >
                    <Award size={15} color="#fde68a" />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                      Marks &amp; Results
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* 2. 2x2 KPI Grid (matches Image 1) */}
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
              <TouchableOpacity
                onPress={() => router.push('/(teacher)/attendance')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: '#ecfdf5',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BookOpen size={17} color="#0a4b32" />
                  </View>
                  <ChevronRight size={15} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#5a6b62', marginTop: 12 }}>
                  Assigned Classes
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
                    {assignedClassesCount}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', fontWeight: '600' }}>
                    Subjects
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#0a4b32' }} />
                  <Text style={{ fontSize: 10.5, color: '#5a6b62', fontWeight: '600' }}>
                    {departmentBadge}
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/(teacher)/attendance')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: '#fef8ec',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Users size={17} color="#b45309" />
                  </View>
                  <ChevronRight size={15} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#5a6b62', marginTop: 12 }}>
                  Total Students
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
                    {totalStudents}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', fontWeight: '600' }}>
                    Students
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#c48b28' }} />
                  <Text style={{ fontSize: 10.5, color: '#5a6b62', fontWeight: '600' }}>
                    Active Roster
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              <TouchableOpacity
                onPress={() => router.push('/(teacher)/attendance')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: '#ecfdf5',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={17} color="#047857" />
                  </View>
                  <ChevronRight size={15} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#5a6b62', marginTop: 12 }}>
                  Attendance Rate
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
                    {avgAttendanceNum}%
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', fontWeight: '600' }}>
                    Average
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#10b981' }} />
                  <Text style={{ fontSize: 10.5, color: '#5a6b62', fontWeight: '600' }}>
                    Submission Rate
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => router.push('/(teacher)/results')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: '#eef2ff',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ClipboardList size={17} color="#4f46e5" />
                  </View>
                  <ChevronRight size={15} color="#94a3b8" />
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#5a6b62', marginTop: 12 }}>
                  Pending Tasks
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, marginTop: 2 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
                    {pendingEvaluations}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', fontWeight: '600' }}>
                    Batch
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 }}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#4f46e5' }} />
                  <Text style={{ fontSize: 10.5, color: '#5a6b62', fontWeight: '600' }}>
                    Gradebook Status
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* 3. Digital Attendance & Student Scope Management Card (matches Image 2) */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 22,
                padding: 18,
                marginBottom: 16,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 20,
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                <CheckCircle2 size={13} color="#6ee7b7" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#e2f5ec' }}>
                  Digital Attendance System Active
                </Text>
              </View>

              <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', lineHeight: 23 }}>
                Daily Attendance &amp; Student Scope Management
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  color: 'rgba(209, 250, 229, 0.85)',
                  marginTop: 6,
                  lineHeight: 18,
                }}
              >
                Take subject attendance for your assigned semester, view historical roll call
                sessions, and manage your department student roster.
              </Text>

              <View style={{ gap: 10, marginTop: 14 }}>
                <TouchableOpacity
                  onPress={() => router.push('/(teacher)/attendance')}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: '#d19225',
                    borderRadius: 14,
                    paddingVertical: 13,
                    paddingHorizontal: 14,
                    borderWidth: 1,
                    borderColor: '#eab308',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 9,
                        backgroundColor: 'rgba(255,255,255,0.22)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <CheckCircle2 size={15} color="#ffffff" />
                    </View>
                    <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#ffffff' }}>
                      Take Attendance
                    </Text>
                  </View>
                  <ArrowRight size={15} color="#ffffff" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => router.push('/(teacher)/attendance')}
                  activeOpacity={0.85}
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.24)',
                    borderRadius: 14,
                    paddingVertical: 12,
                    paddingHorizontal: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Users size={16} color="#d1fae5" />
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                      Student Directory ({totalStudents})
                    </Text>
                  </View>
                  <ChevronRight size={16} color="#d1fae5" />
                </TouchableOpacity>
              </View>
            </View>

            {/* 4. Today's Lecture Schedule (matches Image 2) */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: 14,
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <Clock size={16} color="#0a4b32" />
                    <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                      Today&apos;s Lecture Schedule
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 3 }}>
                    Assigned lecture timetable and practical lab sessions
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: '#cce5d8',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>Today</Text>
                </View>
              </View>

              {todaysClasses.length === 0 ? (
                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    paddingTop: 22,
                    paddingBottom: 10,
                    alignItems: 'center',
                  }}
                >
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      backgroundColor: '#f0f7f3',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 12,
                    }}
                  >
                    <Calendar size={22} color="#0a4b32" />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17', textAlign: 'center' }}>
                    No lectures scheduled for this shift right now
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: '#5a6b62',
                      textAlign: 'center',
                      marginTop: 5,
                      lineHeight: 18,
                      paddingHorizontal: 10,
                    }}
                  >
                    You can start an on-demand attendance roll call session anytime for any
                    assigned semester and subject.
                  </Text>
                  <TouchableOpacity
                    onPress={() => router.push('/(teacher)/attendance')}
                    activeOpacity={0.85}
                    style={{
                      marginTop: 14,
                      backgroundColor: '#0a4b32',
                      paddingHorizontal: 18,
                      paddingVertical: 11,
                      borderRadius: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <CheckCircle2 size={15} color="#fde68a" />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                      Start Attendance Session
                    </Text>
                    <ArrowRight size={14} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              ) : (
                todaysClasses.map((cls, idx) => (
                  <View
                    key={`${cls.subject}-${idx}`}
                    style={{
                      paddingVertical: 11,
                      borderTopWidth: 1,
                      borderTopColor: '#f1f5f9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                        {cls.subject}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2 }}>
                        {cls.semester} • Room {cls.room} • {cls.studentsCount} Students
                      </Text>
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                      {cls.time}
                    </Text>
                  </View>
                ))
              )}
            </View>

            {/* 5. Continuous Assessment & Marks (matches Image 3, real API) */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 16,
                marginBottom: 16,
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 10,
                      backgroundColor: '#f0f7f3',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <ClipboardList size={17} color="#0a4b32" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#0f1f17' }}>
                      Continuous Assessment &amp; Marks
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      Midterm &amp; Practical Lab Submissions
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={() => router.push('/(teacher)/results')}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                    View All
                  </Text>
                  <ArrowRight size={13} color="#0a4b32" />
                </TouchableOpacity>
              </View>

              {recentExams.length === 0 ? (
                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    paddingVertical: 18,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#5a6b62' }}>
                    No assessment sheets submitted yet
                  </Text>
                </View>
              ) : (
                recentExams.map((exam) => {
                  const isPublished = exam.status === 'PUBLISHED';
                  return (
                    <TouchableOpacity
                      key={exam.id}
                      onPress={() => router.push('/(teacher)/results')}
                      activeOpacity={0.8}
                      style={{
                        backgroundColor: '#f8faf9',
                        borderRadius: 14,
                        padding: 13,
                        borderWidth: 1,
                        borderColor: '#edf2ef',
                        marginTop: 8,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 8,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}
                          >
                            {exam.subject?.name || exam.name}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                            Sem {exam.semester} ({exam.subject?.code}) • {exam.examType}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: isPublished ? '#ecfdf5' : '#fef8ec',
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 8,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '800',
                              color: isPublished ? '#047857' : '#b45309',
                            }}
                          >
                            {isPublished ? 'Published' : 'Draft'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>

            {/* 6. Faculty Quick Actions List (matches Image 4) */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <View style={{ marginBottom: 12 }}>
                <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                  Faculty Quick Actions
                </Text>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2 }}>
                  Essential academic management shortcuts
                </Text>
              </View>

              {[
                {
                  title: 'Take Attendance',
                  subtitle: 'Live subject roll call & logs',
                  icon: CheckCircle2,
                  bg: '#ecfdf5',
                  color: '#0a4b32',
                  onPress: () => router.push('/(teacher)/attendance'),
                },
                {
                  title: 'Class Diary & Notes',
                  subtitle: 'Log lectures, chapters & tasks',
                  icon: BookOpen,
                  bg: '#fef8ec',
                  color: '#b45309',
                  onPress: () => router.push('/(teacher)/diary'),
                },
                {
                  title: 'Marks & Results',
                  subtitle: 'Midterm continuous assessment',
                  icon: Award,
                  bg: '#fef8ec',
                  color: '#c48b28',
                  onPress: () => router.push('/(teacher)/results'),
                },
                {
                  title: 'Post Diary & Exam Alert',
                  subtitle: 'Publish chapter notes & exam dates',
                  icon: FileText,
                  bg: '#ecfdf5',
                  color: '#047857',
                  onPress: () => router.push('/(teacher)/diary/create'),
                },
                {
                  title: 'Settings & Security',
                  subtitle: 'Biometrics, active devices & preferences',
                  icon: Settings,
                  bg: '#eff6ff',
                  color: '#1d4ed8',
                  onPress: () => router.push('/settings'),
                },
              ].map((action, idx, arr) => {
                const IconComp = action.icon;
                return (
                  <TouchableOpacity
                    key={action.title}
                    onPress={action.onPress}
                    activeOpacity={0.75}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 11,
                      borderBottomWidth: idx === arr.length - 1 ? 0 : 1,
                      borderBottomColor: '#f1f5f9',
                      gap: 12,
                    }}
                  >
                    <View
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: action.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <IconComp size={17} color={action.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                        {action.title}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 1 }}>
                        {action.subtitle}
                      </Text>
                    </View>
                    <ChevronRight size={16} color="#94a3b8" />
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* 7. Upcoming Exam Reminders (matches Image 4) */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 20,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <View style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <Calendar size={16} color="#0a4b32" />
                  <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                    Upcoming Exam Reminders
                  </Text>
                </View>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2 }}>
                  Smart countdown &amp; test announcements
                </Text>
              </View>

              {reminders.length === 0 ? (
                <View
                  style={{
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    paddingTop: 18,
                    paddingBottom: 8,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                    No upcoming exams scheduled
                  </Text>
                  <Text
                    style={{
                      fontSize: 12,
                      color: '#5a6b62',
                      textAlign: 'center',
                      marginTop: 4,
                      lineHeight: 17,
                    }}
                  >
                    Check your class diary for lecture notes and class updates.
                  </Text>
                </View>
              ) : (
                reminders.slice(0, 4).map((rem, idx) => {
                  const days = (rem as { daysLeft?: number }).daysLeft ?? rem.daysRemaining;
                  const countdownText =
                    days === 0
                      ? 'Today'
                      : days === 1
                        ? 'Tomorrow'
                        : days > 1
                          ? `In ${days} Days`
                          : rem.status || 'Upcoming';
                  return (
                    <View
                      key={rem.id || idx}
                      style={{
                        paddingVertical: 10,
                        borderTopWidth: 1,
                        borderTopColor: '#f1f5f9',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                          {rem.examTitle}
                        </Text>
                        <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                          {rem.subjectName} • {formatExamDate(rem.examDate)}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: days === 0 ? '#fff1f2' : '#fef8ec',
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: days === 0 ? '#be123c' : '#b45309',
                          }}
                        >
                          {countdownText}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* 8. Recent Class Diary Posts (when available) */}
            {recentDiaryEntries.length > 0 && (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  padding: 16,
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
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <FileText size={16} color="#0a4b32" />
                    <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                      Recent Class Diary Posts
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => router.push('/(teacher)/diary')}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                      View All
                    </Text>
                    <ArrowRight size={13} color="#0a4b32" />
                  </TouchableOpacity>
                </View>

                {recentDiaryEntries.map((entry, idx) => (
                  <View
                    key={entry.id}
                    style={{
                      paddingVertical: 10,
                      borderTopWidth: idx === 0 ? 1 : 1,
                      borderTopColor: '#f1f5f9',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                        {entry.subject?.code || entry.subjectCode || 'SUB'} •{' '}
                        {entry.subject?.name || entry.subjectName || 'Subject'}
                      </Text>
                      <Text style={{ fontSize: 10, color: '#64748b' }}>
                        {(entry.entryDate || entry.date || '').split('T')[0]}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={2}
                      style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600', marginTop: 4 }}
                    >
                      {entry.chapter ? `${entry.chapter}: ` : ''}
                      {entry.topicsCovered || entry.topicsTaught}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <MasterOverviewModal
        visible={masterPdfModalOpen}
        onClose={() => setMasterPdfModalOpen(false)}
        departmentId={departmentId}
        instituteName={instituteName}
        departmentName={departmentName}
      />
    </SafeAreaView>
  );
}
