import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import {
  BookOpen,
  Users,
  CheckCircle2,
  ClipboardList,
  Sparkles,
  Calendar,
  CheckSquare,
  ArrowRight,
  Plus,
  AlertTriangle,
} from 'lucide-react-native';
import { router } from 'expo-router';

export default function TeacherDashboard() {
  const { user, currentInstitute, activeShift, setActiveShift } = useAuthStore();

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