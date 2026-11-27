import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { secureStorage } from '../../services/secureStorage';
import { useAuthStore } from '../../store/authStore';
import { StudentDashboardSkeleton } from '../../components/ui/Skeleton';
import {
  Clock,
  Award,
  BookOpen,
  Calendar,
  ArrowRight,
  AlertCircle,
  GraduationCap,
  ChevronRight,
  CheckCircle2,
  XCircle,
  FileText,
  Sun,
  Moon,
  BadgeCheck,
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

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function StudentDashboard() {
  const queryClient = useQueryClient();
  const { user, currentInstitute } = useAuthStore();
  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(undefined);
  const [bannerMode, setBannerMode] = useState<'none' | 'new_user' | 'semester_change'>('none');

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-overview', selectedSemester],
    queryFn: () => studentApi.getOverview(selectedSemester),
  });

  const { data: reminders, refetch: refetchReminders } = useQuery({
    queryKey: ['student-upcoming-reminders'],
    queryFn: () => studentApi.getUpcomingReminders(),
  });

  const greeting = useMemo(() => getTimeGreeting(), []);
  const isEvening = useMemo(() => new Date().getHours() >= 17, []);

  const student = data?.student || user?.studentProfile;
  const studentName = data?.student?.name || user?.name || 'Student';
  const firstName = studentName.split(' ')[0];
  const semesterNum = data?.currentSemester || student?.semester || 1;
  const deptCode = student?.department?.code || 'CST';
  const semesterText = `${getOrdinalSuffix(semesterNum)} Semester ${deptCode}`.trim();
  const shiftText =
    student?.shift === 'SECOND_SHIFT' ? 'Shift 2 (Day)' : 'Shift 1 (Morning)';
  const rollNo = student?.rollNo || 'N/A';
  const regNo = student?.registrationNo || 'N/A';

  useEffect(() => {
    let active = true;
    async function evaluateBanners() {
      const userId = user?.id || student?.id || 'default';
      const now = Date.now();

      // 1. Check New Registration Banner (visible for 1 day / 24h)
      const regAtRaw = await secureStorage.getItem('edunova_registered_at');
      const createdAtMs = regAtRaw ? Number(regAtRaw) : NaN;
      if (!Number.isNaN(createdAtMs) && now - createdAtMs < ONE_DAY_MS) {
        if (active) setBannerMode('new_user');
        return;
      }

      // 2. Check Semester Change / Fresh Semester Banner (visible for 1 week / 7 days)
      const semKey = `edunova_sem_banner_${userId}`;
      const rawSem = await secureStorage.getItem(semKey);
      let stored: { semester: number; shownAt: number } | null = null;
      if (rawSem) {
        try {
          stored = JSON.parse(rawSem);
        } catch {
          stored = null;
        }
      }

      if (!stored || stored.semester !== semesterNum) {
        // Record when this semester was first seen on this device
        const nextRecord = { semester: semesterNum, shownAt: now };
        await secureStorage.setItem(semKey, JSON.stringify(nextRecord));
        // Show 1-week banner if semester actually changed from a previous one OR backend marks fresh semester
        if ((stored && stored.semester !== semesterNum) || data?.isFreshSemester) {
          if (active) setBannerMode('semester_change');
          return;
        }
      } else if (now - stored.shownAt < ONE_WEEK_MS && data?.isFreshSemester) {
        if (active) setBannerMode('semester_change');
        return;
      }

      if (active) setBannerMode('none');
    }

    evaluateBanners();
    return () => {
      active = false;
    };
  }, [user?.id, student?.id, semesterNum, data?.isFreshSemester]);

  const hasAttendanceRecords = (data?.metrics?.attendance?.totalClassesHeld ?? 0) > 0;
  const attendanceRateNum = data?.metrics?.attendance?.attendancePercentage ?? 0;
  const attendanceRate = hasAttendanceRecords
    ? `${Number.isInteger(attendanceRateNum) ? attendanceRateNum : attendanceRateNum.toFixed(1)}%`
    : '0%';

  const publishedCount = data?.metrics?.academics?.publishedResultsCount ?? 0;
  const cgpa =
    data?.metrics?.academics?.gpa != null ? data.metrics.academics.gpa.toFixed(2) : '0.00';

  const enrolledSubjects = data?.enrolledSubjects || [];
  const enrolledCount =
    data?.metrics?.academics?.totalEnrolledSubjects ?? enrolledSubjects.length;
  const creditHours =
    enrolledSubjects.reduce((acc, curr) => acc + (Number(curr.credit) || 0), 0) ||
    enrolledCount * 3;

  const recentResults = data?.recentResults || [];
  const recentAttendance = data?.recentAttendance || [];
  const upcomingExams = reminders || [];

  const availableSemesters =
    data?.availableSemesters && data.availableSemesters.length > 0
      ? data.availableSemesters
      : [1, 2, 3, 4, 5, 6, 7].filter((s) => s <= (student?.semester || 7));

  const isGoodAttendance = attendanceRateNum >= 75;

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
              refetch();
              refetchReminders();
              queryClient.invalidateQueries({ queryKey: ['student-notifications-unread'] });
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {isLoading && !data ? (
          <StudentDashboardSkeleton />
        ) : (
          <>
            {/* 1. Welcome Banner */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 22,
            padding: 18,
            marginBottom: 14,
            shadowColor: '#0a4b32',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.2,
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
                paddingVertical: 5,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.18)',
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
            <Text style={{ fontSize: 23, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
              {studentName}
            </Text>
          </View>

          <Text
            style={{
              fontSize: 12.5,
              color: 'rgba(209, 250, 229, 0.88)',
              marginTop: 6,
              lineHeight: 18,
            }}
          >
            {student?.institute?.name || currentInstitute.name} student portal is active. Review
            today&apos;s shift timetable, attendance standing, and upcoming exams.
          </Text>
        </View>

        {/* 2. Timed Welcome / Semester Change Banner */}
        {bannerMode === 'new_user' && (
          <View
            style={{
              backgroundColor: '#ecfdf5',
              borderRadius: 18,
              padding: 14,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#a7f3d0',
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 12,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: '#0a4b32',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BadgeCheck size={20} color="#c48b28" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0a4b32' }}>
                Welcome to bdEduNova, {firstName}!
              </Text>
              <Text style={{ fontSize: 11.5, color: '#3c4e45', marginTop: 3, lineHeight: 17 }}>
                Your student account is now active. Track your daily attendance, class diary notes,
                and published exam transcripts right here.
              </Text>
            </View>
          </View>
        )}

        {bannerMode === 'semester_change' && (
          <View
            style={{
              backgroundColor: '#ecfdf5',
              borderRadius: 18,
              padding: 14,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#a7f3d0',
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 12,
            }}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: '#0a4b32',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GraduationCap size={20} color="#c48b28" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0a4b32' }}>
                Welcome to Semester {semesterNum}! Fresh Academic Session Started
              </Text>
              <Text style={{ fontSize: 11.5, color: '#3c4e45', marginTop: 3, lineHeight: 17 }}>
                Your academic records for this term have begun with a clean slate. Attendance logs
                and examination marks will appear as your teachers publish them.
              </Text>
            </View>
          </View>
        )}

        {/* Semester Switcher (if multiple semesters available) */}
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
                const active = semesterNum === s;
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
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                Academic CGPA
              </Text>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: '#fef3c7',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Award size={14} color="#92400e" />
              </View>
            </View>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {cgpa}{' '}
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#94a3b8' }}>/4.00</Text>
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: '#c48b28',
                  marginRight: 5,
                }}
              />
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#92400e' }}>
                {data?.metrics?.academics?.publishedResultsCount ?? 0} Results Published
              </Text>
            </View>
          </TouchableOpacity>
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
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
              Enrolled Subjects
            </Text>
            <Text style={{ fontSize: 20, fontWeight: '900', color: '#0f1f17', marginTop: 6 }}>
              {enrolledCount} Courses
            </Text>
            <Text style={{ fontSize: 10, color: '#5a6b62', marginTop: 3 }}>
              {creditHours} Total Credit Hours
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
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
              Board Credentials
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0a4b32', marginTop: 6 }}>
              Roll: {rollNo}
            </Text>
            <Text style={{ fontSize: 10, color: '#5a6b62', marginTop: 3 }} numberOfLines={1}>
              Reg: {regNo}
            </Text>
          </View>
        </View>

        {/* 3. Upcoming Exams Widget */}
        {reminders && reminders.length > 0 && (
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
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Bell size={16} color="#c48b28" />
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginLeft: 6 }}>
                  Upcoming Exam Alerts
                </Text>
              </View>
              <TouchableOpacity onPress={() => router.push('/(student)/diary')}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>Diary →</Text>
              </TouchableOpacity>
            </View>

            {reminders.slice(0, 3).map((item) => (
              <View
                key={item.id}
                style={{
                  backgroundColor: item.isUrgent ? '#fef8ec' : '#f4f6f5',
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                  borderWidth: 1,
                  borderColor: item.isUrgent ? '#fde68a' : '#e2e8e4',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                    {item.examTitle}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                    {item.subjectCode} • {item.subjectName}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: item.isUrgent ? '#b45309' : '#0a4b32',
                    }}
                  >
                    {item.daysRemaining === 0 ? 'Today' : `${item.daysRemaining}d left`}
                  </Text>
                  <Text style={{ fontSize: 10, color: '#5a6b62', marginTop: 2 }}>
                    {item.examDate}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 4. Recent Published Results */}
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
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
              Recent Published Results
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(student)/results')}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>View All</Text>
              <ArrowRight size={13} color="#0a4b32" style={{ marginLeft: 3 }} />
            </TouchableOpacity>
          </View>

          {recentResults.length === 0 ? (
            <Text style={{ fontSize: 12, color: '#5a6b62', paddingVertical: 8 }}>
              No published results for this semester yet.
            </Text>
          ) : (
            recentResults.slice(0, 4).map((r) => (
              <View
                key={r.markId}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f1f5f9',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {r.subject.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                    {r.examName} • {r.subject.code}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                    {r.obtainedMarks}/{r.totalMarks}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#c48b28' }}>
                    Grade {r.grade} ({r.gradePoint.toFixed(2)})
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* 5. Recent Attendance Logs */}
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
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
              Recent Attendance
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(student)/attendance')}
              style={{ flexDirection: 'row', alignItems: 'center' }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>History</Text>
              <ArrowRight size={13} color="#0a4b32" style={{ marginLeft: 3 }} />
            </TouchableOpacity>
          </View>

          {recentAttendance.length === 0 ? (
            <Text style={{ fontSize: 12, color: '#5a6b62', paddingVertical: 8 }}>
              No attendance sessions recorded recently.
            </Text>
          ) : (
            recentAttendance.slice(0, 5).map((att) => {
              const isPresent = att.status === 'PRESENT';
              return (
                <View
                  key={att.id}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f1f5f9',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {att.subject.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                      {att.date?.split('T')[0]} • {att.sessionType}
                    </Text>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: isPresent ? '#ecfdf5' : '#fff1f2',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 12,
                    }}
                  >
                    {isPresent ? (
                      <CheckCircle2 size={12} color="#047857" />
                    ) : (
                      <XCircle size={12} color="#be123c" />
                    )}
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        color: isPresent ? '#047857' : '#be123c',
                        marginLeft: 4,
                      }}
                    >
                      {att.status}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* 6. Enrolled Subjects */}
        {enrolledSubjects.length > 0 && (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Calendar size={16} color="#0a4b32" />
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginLeft: 6 }}>
                Enrolled Subjects ({enrolledSubjects.length})
              </Text>
            </View>
            {enrolledSubjects.map((sub) => (
              <View
                key={sub.id}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 9,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f1f5f9',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {sub.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 1 }}>
                    Code: {sub.code}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: '#f0f7f3',
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                    {sub.credit} Cr
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
