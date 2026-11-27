import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { StudentAttendanceSkeleton } from '../../components/ui/Skeleton';
import { Pagination } from '../../components/ui/Pagination';
import {
  BarChart3,
  Clock,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  BookOpen,
  Calendar,
  ChevronRight,
  ChevronDown,
  Check,
  RotateCcw,
  Sparkles,
  Filter,
} from 'lucide-react-native';

const HISTORY_PAGE_SIZE = 15;

function formatDateLabel(rawDate?: string): string {
  if (!rawDate) return '—';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate.split('T')[0];
  return parsed.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export default function StudentAttendance() {
  const [activeTab, setActiveTab] = useState<'stats' | 'history'>('stats');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'THEORY' | 'PRACTICAL'>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string | undefined>(undefined);
  const [subjectDropdownOpen, setSubjectDropdownOpen] = useState(false);
  const [page, setPage] = useState(1);

  const {
    data: stats,
    isLoading: loadingStats,
    isError: isStatsError,
    error: statsError,
    refetch: refetchStats,
    isRefetching: refetchingStats,
  } = useQuery({
    queryKey: ['student-attendance-stats'],
    queryFn: () => studentApi.getAttendanceStats(),
  });

  const {
    data: historyData,
    isLoading: loadingHistory,
    isError: isHistoryError,
    error: historyError,
    refetch: refetchHistory,
    isRefetching: refetchingHistory,
  } = useQuery({
    queryKey: ['student-attendance-history', subjectFilter, typeFilter, page],
    queryFn: () =>
      studentApi.getAttendanceHistory({
        subjectId: subjectFilter,
        type: typeFilter,
        page,
        limit: HISTORY_PAGE_SIZE,
      }),
    enabled: activeTab === 'history',
  });

  const subjects = stats?.subjects || [];
  const overallPercentage = Number(
    stats?.summary?.overallPercentage ??
      stats?.summary?.attendancePercentage ??
      stats?.overallPercentage ??
      0
  );
  const totalClasses = stats?.summary?.totalClassesHeld ?? 0;
  const attendedClasses = stats?.summary?.totalPresent ?? 0;
  const absentClasses = stats?.summary?.totalAbsent ?? Math.max(0, totalClasses - attendedClasses);
  const hasClasses = totalClasses > 0;
  const isEligible = !hasClasses || overallPercentage >= 75;

  const studentInfo = stats?.student;
  const semesterBadge = studentInfo?.semester
    ? `${getOrdinal(studentInfo.semester)} Sem • ${
        studentInfo.shift === 'SECOND_SHIFT' ? 'Shift 2' : 'Shift 1'
      }`
    : undefined;

  const historyRecords = historyData?.data || [];
  const meta = historyData?.meta;
  const totalHistoryCount = meta?.total ?? historyRecords.length;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  const handleSelectSubjectLogs = (subjectId: string) => {
    setSubjectFilter(subjectId);
    setPage(1);
    setActiveTab('history');
  };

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
            refreshing={refetchingStats || refetchingHistory}
            onRefresh={() => {
              refetchStats();
              if (activeTab === 'history') refetchHistory();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* Header */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
              Attendance Records
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, lineHeight: 17 }}>
              Subject standing, BTEB 75% eligibility & class check-in logs
            </Text>
          </View>

          {semesterBadge && (
            <View
              style={{
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#cce5d8',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                marginTop: 2,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                {semesterBadge}
              </Text>
            </View>
          )}
        </View>

        {/* Tab Switcher */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#eef5f1',
            borderRadius: 14,
            padding: 4,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <TouchableOpacity
            onPress={() => setActiveTab('stats')}
            activeOpacity={0.85}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 10,
              backgroundColor: activeTab === 'stats' ? '#ffffff' : 'transparent',
              borderWidth: activeTab === 'stats' ? 1 : 0,
              borderColor: '#dce3df',
            }}
          >
            <BarChart3 size={15} color={activeTab === 'stats' ? '#0a4b32' : '#5a6b62'} />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: activeTab === 'stats' ? '#0a4b32' : '#5a6b62',
                marginLeft: 6,
              }}
            >
              Stats Breakdown
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('history')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 9,
              borderRadius: 8,
              backgroundColor: activeTab === 'history' ? '#ffffff' : 'transparent',
              borderWidth: activeTab === 'history' ? 1 : 0,
              borderColor: '#dce3df',
            }}
          >
            <Clock size={15} color={activeTab === 'history' ? '#0a4b32' : '#5a6b62'} />
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: activeTab === 'history' ? '#0a4b32' : '#5a6b62',
                marginLeft: 6,
              }}
            >
              Attendance History
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'stats' ? (
          <>
            {loadingStats && (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0a4b32" />
                <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
                  Calculating attendance breakdown...
                </Text>
              </View>
            )}

            {isStatsError && (
              <View
                style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: 12,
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
                  {statsError instanceof Error ? statsError.message : 'Unable to load stats.'}
                </Text>
              </View>
            )}

            {/* Overall Standing Card */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 20,
                padding: 18,
                marginBottom: 16,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>
                    OVERALL ATTENDANCE RATE
                  </Text>
                  <Text style={{ fontSize: 32, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                    {Number(overallPercentage).toFixed(1)}%
                  </Text>
                  <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                    {attendedClasses} Present out of {totalClasses} Held Classes
                  </Text>
                </View>

                <View
                  style={{
                    backgroundColor: isEligible ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.25)',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 12,
                    alignItems: 'center',
                  }}
                >
                  <ShieldCheck size={18} color={isEligible ? '#6ee7b7' : '#fda4af'} />
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: '800',
                      color: isEligible ? '#6ee7b7' : '#fda4af',
                      marginTop: 4,
                    }}
                  >
                    {isEligible ? 'ELIGIBLE' : 'AT RISK'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Subject Breakdown */}
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginBottom: 10 }}>
              Subject-wise Breakdown
            </Text>

            {subjects.length === 0 && !loadingStats ? (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 24,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  No Subject Attendance Recorded Yet
                </Text>
              </View>
            ) : (
              subjects.map((sub) => {
                const pct = Number(sub.attendancePercentage || 0);
                const ok = pct >= 75;
                return (
                  <View
                    key={sub.subjectId}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 16,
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
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                          {sub.subjectName}
                        </Text>
                        <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                          Code: {sub.subjectCode} • {sub.presentClasses}/{sub.totalClassesHeld} Present
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: ok ? '#ecfdf5' : '#fff1f2',
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 8,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '900',
                            color: ok ? '#047857' : '#be123c',
                          }}
                        >
                          {pct.toFixed(1)}%
                        </Text>
                      </View>
                    </View>

                    {/* Progress bar */}
                    <View
                      style={{
                        height: 6,
                        backgroundColor: '#f1f5f9',
                        borderRadius: 3,
                        marginTop: 10,
                        overflow: 'hidden',
                      }}
                    >
                      <View
                        style={{
                          height: '100%',
                          width: `${Math.min(100, Math.max(0, pct))}%`,
                          backgroundColor: ok ? '#0a4b32' : '#f43f5e',
                          borderRadius: 3,
                        }}
                      />
                    </View>

                    {/* Theory / Practical breakdown */}
                    {sub.breakdown && (
                      <View
                        style={{
                          flexDirection: 'row',
                          gap: 10,
                          marginTop: 10,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: '#f1f5f9',
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                            Theory: {sub.breakdown.theory.present}/{sub.breakdown.theory.classesHeld} (
                            {sub.breakdown.theory.percentage.toFixed(0)}%)
                          </Text>
                        </View>
                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                          <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                            Practical: {sub.breakdown.practical.present}/
                            {sub.breakdown.practical.classesHeld} (
                            {sub.breakdown.practical.percentage.toFixed(0)}%)
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })
            )}
          </>
        ) : (
          <>
            {loadingHistory ? (
              <View style={{ padding: 30, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0a4b32" />
                <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
                  Fetching attendance logs...
                </Text>
              </View>
            ) : historyRecords.length === 0 ? (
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
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                  No Attendance History Found
                </Text>
              </View>
            ) : (
              historyRecords.map((item) => {
                const isPresent = item.status === 'PRESENT';
                return (
                  <View
                    key={item.id}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 14,
                      padding: 14,
                      marginBottom: 10,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                        {item.session.subject.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                        {item.session.date?.split('T')[0]} • {item.session.type} •{' '}
                        {item.session.subject.code}
                      </Text>
                      {item.session.teacher?.user?.name && (
                        <Text style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                          By {item.session.teacher.user.name}
                        </Text>
                      )}
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: isPresent ? '#ecfdf5' : '#fff1f2',
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 10,
                      }}
                    >
                      {isPresent ? (
                        <CheckCircle2 size={13} color="#047857" />
                      ) : (
                        <XCircle size={13} color="#be123c" />
                      )}
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: isPresent ? '#047857' : '#be123c',
                          marginLeft: 4,
                        }}
                      >
                        {item.status}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
