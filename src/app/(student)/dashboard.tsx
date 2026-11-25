import React, { useState } from 'react';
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
import { studentApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import {
  Clock,
  Award,
  BookOpen,
  Calendar,
  Sparkles,
  Bell,
  ArrowRight,
  AlertCircle,
  FileText,
  CheckCircle2,
  XCircle,
} from 'lucide-react-native';
import { router } from 'expo-router';

function getOrdinalSuffix(num: number): string {
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) return `${num}st`;
  if (j === 2 && k !== 12) return `${num}nd`;
  if (j === 3 && k !== 13) return `${num}rd`;
  return `${num}th`;
}

export default function StudentDashboard() {
  const { user, currentInstitute } = useAuthStore();
  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(undefined);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-overview', selectedSemester],
    queryFn: () => studentApi.getOverview(selectedSemester),
  });

  const { data: reminders, refetch: refetchReminders } = useQuery({
    queryKey: ['student-upcoming-reminders'],
    queryFn: () => studentApi.getUpcomingReminders(),
  });

  const student = data?.student || user?.studentProfile;
  const studentName = data?.student?.name || user?.name || 'Student';
  const semesterNum = student?.semester || 1;
  const deptCode = student?.department?.code || 'CST';
  const semesterText = `${getOrdinalSuffix(semesterNum)} Semester ${deptCode}`.trim();
  const shiftText =
    student?.shift === 'SECOND_SHIFT' ? 'Shift 2 (Day)' : 'Shift 1 (Morning)';
  const rollNo = student?.rollNo || 'N/A';
  const regNo = student?.registrationNo || 'N/A';

  const attendanceRateNum = data?.metrics?.attendance?.attendancePercentage ?? 0;
  const attendanceRate = `${attendanceRateNum.toFixed(1)}%`;
  const cgpa = data?.metrics?.academics?.gpa != null ? data.metrics.academics.gpa.toFixed(2) : '0.00';
  const enrolledSubjects = data?.enrolledSubjects || [];
  const enrolledCount =
    data?.metrics?.academics?.totalEnrolledSubjects ?? enrolledSubjects.length;
  const creditHours =
    enrolledSubjects.reduce((acc, curr) => acc + (Number(curr.credit) || 0), 0) ||
    enrolledCount * 3;

  const recentResults = data?.recentResults || [];
  const recentAttendance = data?.recentAttendance || [];
  const availableSemesters =
    data?.availableSemesters && data.availableSemesters.length > 0
      ? data.availableSemesters
      : [1, 2, 3, 4, 5, 6, 7].filter((s) => s <= (student?.semester || 7));

  const isGoodAttendance = attendanceRateNum >= 75;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
              refetchReminders();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* 1. StudentWelcomeBanner */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 24,
            padding: 20,
            marginBottom: 16,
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
                {shiftText} • {semesterText}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', flex: 1 }}>
              Welcome back, {studentName.split(' ')[0]}!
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
            {student?.institute?.name || currentInstitute.name} student portal is active. Review your
            attendance standing, CGPA, and upcoming exams.
          </Text>

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 16 }}>
            <TouchableOpacity
              onPress={() => router.push('/(student)/attendance')}
              activeOpacity={0.85}
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.25)',
                paddingVertical: 9,
                paddingHorizontal: 14,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <FileText size={14} color="#c48b28" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', marginLeft: 6 }}>
                Attendance Logs
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/(student)/results')}
              activeOpacity={0.85}
              style={{
                backgroundColor: '#c48b28',
                paddingVertical: 9,
                paddingHorizontal: 14,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Award size={14} color="#ffffff" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff', marginLeft: 6 }}>
                Transcripts
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Fresh Semester Banner */}
        {data?.isFreshSemester && (
          <View
            style={{
              backgroundColor: '#ecfdf5',
              borderRadius: 16,
              padding: 14,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#a7f3d0',
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 10,
            }}
          >
            <View
              style={{
                padding: 8,
                borderRadius: 10,
                backgroundColor: '#0a4b32',
              }}
            >
              <Sparkles size={16} color="#c48b28" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                Welcome to Semester {data.currentSemester || semesterNum}! Fresh Session Started
              </Text>
              <Text style={{ fontSize: 11, color: '#3c4e45', marginTop: 2, lineHeight: 16 }}>
                Attendance logs and examination marks will appear here as your teachers publish them.
              </Text>
            </View>
          </View>
        )}

        {/* Semester Switcher Bar */}
        {availableSemesters.length > 1 && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 12,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <BookOpen size={14} color="#0a4b32" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginLeft: 6 }}>
                Academic Term:
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {availableSemesters.map((s) => {
                const active = (selectedSemester ?? data?.currentSemester ?? semesterNum) === s;
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => setSelectedSemester(s)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 10,
                      backgroundColor: active ? '#0a4b32' : '#f4f6f5',
                      marginRight: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: active ? '#ffffff' : '#5a6b62',
                      }}
                    >
                      Sem {s}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {isLoading && (
          <View style={{ padding: 24, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
              Syncing academic dashboard...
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
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertCircle size={16} color="#dc2626" />
            <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
              {error instanceof Error ? error.message : 'Failed to load student overview.'}
            </Text>
          </View>
        )}

        {/* 2. 4-Card Metrics Grid */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/(student)/attendance')}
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
                Overall Attendance
              </Text>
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
                <Clock size={14} color="#0a4b32" />
              </View>
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {attendanceRate}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: isGoodAttendance ? '#10b981' : '#f43f5e',
                  marginRight: 5,
                }}
              />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: isGoodAttendance ? '#047857' : '#e11d48',
                }}
              >
                {isGoodAttendance ? 'BTEB Eligible' : 'Low (<75%)'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/(student)/results')}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 16,