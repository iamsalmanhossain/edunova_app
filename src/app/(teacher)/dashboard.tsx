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
import { academicFeaturesService, teacherApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import { TeacherDashboardSkeleton } from '../../components/ui/Skeleton';
import { MasterOverviewModal } from '../../components/ui/MasterOverviewModal';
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

  const designation =
    overview?.profile?.designation ||
    user?.teacherProfile?.designation ||
    'Faculty Member';

  const instituteName =
    overview?.scope?.instituteName ||
    overview?.profile?.institute?.name ||
    user?.teacherProfile?.institute?.name ||
    currentInstitute.name;

  const totalStudents = overview?.overview?.totalStudents ?? 0;
  const assignedClassesCount = overview?.overview?.assignedClasses ?? 0;
  const pendingEvaluations =
    overview?.overview?.pendingTasks?.pendingEvaluations ?? 0;

  const avgAttendance =
    stats?.subjects && stats.subjects.length > 0
      ? `${Math.round(
          stats.subjects.reduce((sum, s) => sum + (s.averageAttendanceRate || 0), 0) /
            stats.subjects.length
        )}%`
      : '0%';

  const todaysClasses = overview?.overview?.todaysClasses || [];
  const subjects = stats?.subjects || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
              refetchStats();
            }}
            tintColor="#0a4b32"
          />
        }
      >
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

        {/* 1. TeacherWelcomeBanner */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 24,
            padding: 20,
            marginBottom: 18,
            shadowColor: '#0a4b32',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.22,
            shadowRadius: 14,
            elevation: 6,
            borderWidth: 1,
            borderColor: '#0d593c',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                paddingHorizontal: 10,
                paddingVertical: 4,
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
                  backgroundColor: '#c48b28',
                  marginRight: 6,
                }}
              />
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#ffffff' }}>
                {instituteName}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', flex: 1 }}>
              Welcome back, {overview?.profile?.name || user?.name || 'Faculty'}!
            </Text>
            <Sparkles size={18} color="#c48b28" />
          </View>

          <Text
            style={{
              fontSize: 12,
              color: 'rgba(209, 250, 229, 0.85)',
              marginTop: 4,
              lineHeight: 18,
            }}
          >
            {designation} • {departmentName}
          </Text>

          {/* Shift Switcher */}
          <View
            style={{
              marginTop: 14,
              backgroundColor: 'rgba(0, 0, 0, 0.22)',
              borderRadius: 12,
              padding: 4,
              flexDirection: 'row',
            }}
          >
            <TouchableOpacity
              onPress={() => setActiveShift('FIRST_SHIFT')}
              style={{
                flex: 1,
                paddingVertical: 7,
                alignItems: 'center',
                borderRadius: 8,
                backgroundColor: activeShift === 'FIRST_SHIFT' ? '#ffffff' : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: activeShift === 'FIRST_SHIFT' ? '#0a4b32' : '#cbd5e1',
                }}
              >
                1st Shift (Morning)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveShift('SECOND_SHIFT')}
              style={{
                flex: 1,
                paddingVertical: 7,
                alignItems: 'center',
                borderRadius: 8,
                backgroundColor: activeShift === 'SECOND_SHIFT' ? '#ffffff' : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: activeShift === 'SECOND_SHIFT' ? '#0a4b32' : '#cbd5e1',
                }}
              >
                2nd Shift (Day)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {isLoading && (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
              Loading faculty overview...
            </Text>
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
            }}
          >
            <Text style={{ fontSize: 12, color: '#991b1b' }}>
              {error instanceof Error ? error.message : 'Unable to load faculty overview.'}
            </Text>
          </View>
        )}

        {/* 2. TeacherMetricsGrid (4-Card Grid) */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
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
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                Total Students
              </Text>
              <Users size={15} color="#0a4b32" />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {totalStudents}
            </Text>
            <Text style={{ fontSize: 10, color: '#5a6b62', marginTop: 2 }}>
              In assigned scope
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
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                Assigned Classes
              </Text>
              <BookOpen size={15} color="#0a4b32" />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {assignedClassesCount}
            </Text>
            <Text style={{ fontSize: 10, color: '#5a6b62', marginTop: 2 }}>
              Active subjects
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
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
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                Avg. Attendance
              </Text>
              <CheckCircle2 size={15} color="#10b981" />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {avgAttendance}
            </Text>
            <Text style={{ fontSize: 10, color: '#047857', marginTop: 2 }}>
              Across sessions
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
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                Pending Marks
              </Text>
              <ClipboardList size={15} color="#c48b28" />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {pendingEvaluations}
            </Text>
            <Text style={{ fontSize: 10, color: '#92400e', marginTop: 2 }}>
              Awaiting grading
            </Text>
          </View>
        </View>

        {/* Quick Actions */}
        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginBottom: 10 }}>
          Faculty Quick Tools
        </Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
          <TouchableOpacity
            onPress={() => router.push('/(teacher)/attendance')}
            style={{
              flex: 1,
              backgroundColor: '#0a4b32',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
            }}
          >
            <CheckSquare size={20} color="#c48b28" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', marginTop: 6 }}>
              Roll Call
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(teacher)/diary/create')}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Plus size={20} color="#0a4b32" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginTop: 6 }}>
              Post Diary
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(teacher)/results')}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <ClipboardList size={20} color="#0a4b32" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginTop: 6 }}>
              Submit Marks
            </Text>
          </TouchableOpacity>
        </View>

        {/* Today's Classes */}
        {todaysClasses.length > 0 && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 16,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Calendar size={16} color="#0a4b32" />
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginLeft: 6 }}>
                Today&apos;s Lecture Schedule
              </Text>
            </View>
            {todaysClasses.map((cls, idx) => (
              <View
                key={`${cls.subject}-${idx}`}
                style={{
                  paddingVertical: 10,
                  borderBottomWidth: idx === todaysClasses.length - 1 ? 0 : 1,
                  borderBottomColor: '#f1f5f9',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                    {cls.subject}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                    {cls.semester} • {cls.room} • {cls.studentsCount} Students
                  </Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                  {cls.time}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Subject Attendance Overview */}
        {subjects.length > 0 && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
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
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
                Subject Attendance Summary
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/(teacher)/attendance')}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>Roll Call</Text>
                <ArrowRight size={13} color="#0a4b32" style={{ marginLeft: 3 }} />
              </TouchableOpacity>
            </View>
            {subjects.map((sub) => (
              <View
                key={sub.subjectId}
                style={{
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f1f5f9',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {sub.subjectName}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                    {sub.subjectCode} • Sem {sub.semester} • {sub.totalSessionsHeld} Sessions
                  </Text>
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32' }}>
                  {Math.round(sub.averageAttendanceRate || 0)}%
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
