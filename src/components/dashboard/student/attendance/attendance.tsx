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
import { studentApi } from '@/services/portalApis';
import { syncEngine } from '@/offline/syncEngine';
import { StudentAttendanceSkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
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
              void syncEngine.syncNow().then(() => {
                void refetchStats();
                if (activeTab === 'history') void refetchHistory();
              });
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
            activeOpacity={0.85}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 10,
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
          loadingStats ? (
            <StudentAttendanceSkeleton mode="stats" />
          ) : (
            <>
              {isStatsError && (
                <View
                  style={{
                    backgroundColor: '#fef2f2',
                    borderRadius: 14,
                    padding: 14,
                    marginBottom: 14,
                    borderWidth: 1,
                    borderColor: '#fecaca',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <AlertCircle size={18} color="#dc2626" />
                  <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
                    {statsError instanceof Error
                      ? statsError.message
                      : 'Unable to load attendance stats.'}
                  </Text>
                  <TouchableOpacity
                    onPress={() => refetchStats()}
                    style={{
                      backgroundColor: '#fee2e2',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#991b1b' }}>
                      Retry
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Incomplete profile notice if returned by backend */}
              {stats?.message && (
                <View
                  style={{
                    backgroundColor: '#fffbeb',
                    borderRadius: 14,
                    padding: 12,
                    marginBottom: 14,
                    borderWidth: 1,
                    borderColor: '#fde68a',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <AlertCircle size={16} color="#d97706" />
                  <Text style={{ fontSize: 12, color: '#92400e', flex: 1 }}>
                    {stats.message}
                  </Text>
                </View>
              )}

              {/* Overall Standing Hero Card */}
              <View
                style={{
                  backgroundColor: '#0a4b32',
                  borderRadius: 22,
                  padding: 18,
                  marginBottom: 16,
                  shadowColor: '#0a4b32',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.16,
                  shadowRadius: 12,
                  elevation: 4,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        color: '#a7f3d0',
                        letterSpacing: 0.8,
                      }}
                    >
                      OVERALL ATTENDANCE RATE
                    </Text>
                    <Text
                      style={{
                        fontSize: 34,
                        fontWeight: '900',
                        color: '#ffffff',
                        marginTop: 4,
                      }}
                    >
                      {hasClasses ? `${overallPercentage.toFixed(1)}%` : '0%'}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                      {hasClasses
                        ? `${attendedClasses} Present out of ${totalClasses} Finalized Classes`
                        : 'No finalized attendance sessions recorded yet'}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: !hasClasses
                        ? 'rgba(255,255,255,0.14)'
                        : isEligible
                          ? 'rgba(16,185,129,0.22)'
                          : 'rgba(244,63,94,0.28)',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 14,
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: !hasClasses
                        ? 'rgba(255,255,255,0.2)'
                        : isEligible
                          ? 'rgba(110,231,183,0.35)'
                          : 'rgba(253,164,175,0.4)',
                    }}
                  >
                    {!hasClasses ? (
                      <Sparkles size={18} color="#fde68a" />
                    ) : isEligible ? (
                      <ShieldCheck size={18} color="#6ee7b7" />
                    ) : (
                      <ShieldAlert size={18} color="#fda4af" />
                    )}
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '900',
                        color: !hasClasses
                          ? '#fef3c7'
                          : isEligible
                            ? '#6ee7b7'
                            : '#fda4af',
                        marginTop: 4,
                      }}
                    >
                      {!hasClasses ? 'PENDING' : isEligible ? 'ELIGIBLE' : 'AT RISK'}
                    </Text>
                  </View>
                </View>

                {/* Progress Bar toward 75% BTEB minimum */}
                <View style={{ marginTop: 14 }}>
                  <View
                    style={{
                      height: 8,
                      backgroundColor: 'rgba(255,255,255,0.16)',
                      borderRadius: 4,
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <View
                      style={{
                        height: '100%',
                        width: `${Math.min(100, Math.max(0, overallPercentage))}%`,
                        backgroundColor: !hasClasses
                          ? '#94a3b8'
                          : isEligible
                            ? '#34d399'
                            : '#fb7185',
                        borderRadius: 4,
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        left: '75%',
                        top: 0,
                        bottom: 0,
                        width: 2,
                        backgroundColor: '#fde68a',
                      }}
                    />
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      marginTop: 5,
                    }}
                  >
                    <Text style={{ fontSize: 10, color: '#a7f3d0', fontWeight: '600' }}>
                      0%
                    </Text>
                    <Text style={{ fontSize: 10, color: '#fde68a', fontWeight: '700' }}>
                      BTEB Min: 75%
                    </Text>
                    <Text style={{ fontSize: 10, color: '#a7f3d0', fontWeight: '600' }}>
                      100%
                    </Text>
                  </View>
                </View>

                {/* 3 Mini Summary Tiles */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: 'rgba(255,255,255,0.1)',
                      borderRadius: 12,
                      paddingVertical: 9,
                      paddingHorizontal: 10,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#a7f3d0' }}>
                      Held
                    </Text>
                    <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                      {totalClasses}
                    </Text>
                  </View>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: 'rgba(16,185,129,0.16)',
                      borderRadius: 12,
                      paddingVertical: 9,
                      paddingHorizontal: 10,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#6ee7b7' }}>
                      Present
                    </Text>
                    <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                      {attendedClasses}
                    </Text>
                  </View>
                  <View
                    style={{
                      flex: 1,
                      backgroundColor: 'rgba(244,63,94,0.18)',
                      borderRadius: 12,
                      paddingVertical: 9,
                      paddingHorizontal: 10,
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#fda4af' }}>
                      Absent
                    </Text>
                    <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                      {absentClasses}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Subject Breakdown Header */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <BookOpen size={16} color="#0a4b32" />
                  <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                    Subject-wise Breakdown
                  </Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                  {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'}
                </Text>
              </View>

              {subjects.length === 0 ? (
                <View
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 18,
                    padding: 28,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                  }}
                >
                  <BookOpen size={28} color="#94a3b8" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
                    No Subject Attendance Recorded Yet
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
                    Your subject-wise attendance stats will appear here once teachers finalize
                    attendance sessions.
                  </Text>
                </View>
              ) : (
                subjects.map((sub) => {
                  const pct = Number(sub.attendancePercentage || 0);
                  const subHasClasses = sub.totalClassesHeld > 0;
                  const ok = !subHasClasses || pct >= 75;
                  return (
                    <View
                      key={sub.subjectId}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 18,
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
                          gap: 10,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                              marginBottom: 5,
                            }}
                          >
                            <View
                              style={{
                                backgroundColor: '#ecfdf5',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32' }}>
                                {sub.subjectCode}
                              </Text>
                            </View>
                            <View
                              style={{
                                backgroundColor: '#f1f5f9',
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                              }}
                            >
                              <Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>
                                {sub.credit} Credits
                              </Text>
                            </View>
                          </View>

                          <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
                            {sub.subjectName}
                          </Text>
                          <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 3 }}>
                            {subHasClasses
                              ? `${sub.presentClasses}/${sub.totalClassesHeld} Present • ${sub.absentClasses} Absent`
                              : 'No finalized classes held yet'}
                          </Text>
                        </View>

                        <View
                          style={{
                            backgroundColor: !subHasClasses
                              ? '#f1f5f9'
                              : ok
                                ? '#ecfdf5'
                                : '#fff1f2',
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: 10,
                            alignItems: 'center',
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              fontWeight: '900',
                              color: !subHasClasses
                                ? '#475569'
                                : ok
                                  ? '#047857'
                                  : '#be123c',
                            }}
                          >
                            {subHasClasses ? `${pct.toFixed(1)}%` : '—'}
                          </Text>
                        </View>
                      </View>

                      {/* Progress bar */}
                      <View
                        style={{
                          height: 6,
                          backgroundColor: '#f1f5f9',
                          borderRadius: 3,
                          marginTop: 12,
                          overflow: 'hidden',
                        }}
                      >
                        <View
                          style={{
                            height: '100%',
                            width: `${Math.min(100, Math.max(0, pct))}%`,
                            backgroundColor: !subHasClasses
                              ? '#cbd5e1'
                              : ok
                                ? '#0a4b32'
                                : '#f43f5e',
                            borderRadius: 3,
                          }}
                        />
                      </View>

                      {/* Theory / Practical breakdown */}
                      {sub.breakdown && (
                        <View
                          style={{
                            flexDirection: 'row',
                            gap: 8,
                            marginTop: 12,
                          }}
                        >
                          <View
                            style={{
                              flex: 1,
                              backgroundColor: '#f8faf9',
                              borderRadius: 10,
                              paddingVertical: 8,
                              paddingHorizontal: 10,
                              borderWidth: 1,
                              borderColor: '#edf2ef',
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                              THEORY
                            </Text>
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '800',
                                color: '#0f1f17',
                                marginTop: 2,
                              }}
                            >
                              {sub.breakdown.theory.present}/{sub.breakdown.theory.classesHeld} (
                              {sub.breakdown.theory.percentage.toFixed(0)}%)
                            </Text>
                          </View>

                          <View
                            style={{
                              flex: 1,
                              backgroundColor: '#f8faf9',
                              borderRadius: 10,
                              paddingVertical: 8,
                              paddingHorizontal: 10,
                              borderWidth: 1,
                              borderColor: '#edf2ef',
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                              PRACTICAL
                            </Text>
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '800',
                                color: '#0f1f17',
                                marginTop: 2,
                              }}
                            >
                              {sub.breakdown.practical.present}/
                              {sub.breakdown.practical.classesHeld} (
                              {sub.breakdown.practical.percentage.toFixed(0)}%)
                            </Text>
                          </View>
                        </View>
                      )}

                      <TouchableOpacity
                        onPress={() => handleSelectSubjectLogs(sub.subjectId)}
                        activeOpacity={0.75}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          marginTop: 10,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: '#f1f5f9',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                          View Subject Logs
                        </Text>
                        <ChevronRight size={14} color="#0a4b32" />
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </>
          )
        ) : (
          <>
            {/* Filter Controls for Attendance History */}
            <View style={{ marginBottom: 12, gap: 10 }}>
              {/* Session Type Chips */}
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(['ALL', 'THEORY', 'PRACTICAL'] as const).map((t) => {
                  const active = typeFilter === t;
                  return (
                    <TouchableOpacity
                      key={t}
                      onPress={() => {
                        setTypeFilter(t);
                        setPage(1);
                      }}
                      activeOpacity={0.85}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: active ? '#0a4b32' : '#ffffff',
                        borderWidth: 1,
                        borderColor: active ? '#0a4b32' : '#dce3df',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: active ? '#ffffff' : '#475569',
                        }}
                      >
                        {t === 'ALL' ? 'All Types' : t === 'THEORY' ? 'Theory' : 'Practical'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Subject Dropdown Filter */}
              <TouchableOpacity
                onPress={() => setSubjectDropdownOpen(true)}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: subjectFilter ? '#0a4b32' : '#dce3df',
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 11,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Filter size={15} color="#0a4b32" />
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: subjectFilter ? '#0a4b32' : '#0f1f17',
                      flex: 1,
                    }}
                  >
                    {subjectFilter
                      ? (() => {
                          const found = subjects.find((s) => s.subjectId === subjectFilter);
                          return found
                            ? `${found.subjectCode} • ${found.subjectName}`
                            : 'Selected Subject';
                        })()
                      : 'All Subjects'}
                  </Text>
                </View>
                <ChevronDown size={16} color="#5a6b62" />
              </TouchableOpacity>
            </View>

            {loadingHistory ? (
              <StudentAttendanceSkeleton mode="history" />
            ) : isHistoryError ? (
              <View
                style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: 16,
                  padding: 18,
                  borderWidth: 1,
                  borderColor: '#fecaca',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={24} color="#dc2626" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#991b1b' }}>
                  Failed to Load Attendance Logs
                </Text>
                <Text style={{ fontSize: 12, color: '#991b1b', textAlign: 'center' }}>
                  {historyError instanceof Error
                    ? historyError.message
                    : 'Please check your connection and try again.'}
                </Text>
                <TouchableOpacity
                  onPress={() => refetchHistory()}
                  style={{
                    marginTop: 4,
                    backgroundColor: '#dc2626',
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                    Retry
                  </Text>
                </TouchableOpacity>
              </View>
            ) : historyRecords.length === 0 ? (
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 28,
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <Calendar size={28} color="#94a3b8" />
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
                  No Attendance History Found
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
                  {subjectFilter || typeFilter !== 'ALL'
                    ? 'No logs match the selected filter.'
                    : 'Your finalized class check-in records will appear here.'}
                </Text>
                {(subjectFilter || typeFilter !== 'ALL') && (
                  <TouchableOpacity
                    onPress={() => {
                      setSubjectFilter(undefined);
                      setTypeFilter('ALL');
                      setPage(1);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginTop: 12,
                      backgroundColor: '#ecfdf5',
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    <RotateCcw size={13} color="#0a4b32" />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                      Reset Filters
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                    paddingHorizontal: 2,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
                    Showing {historyRecords.length} of {totalHistoryCount} records
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                    Page {meta?.page ?? page} of {totalPages}
                  </Text>
                </View>

                {historyRecords.map((item) => {
                  const isPresent = item.status === 'PRESENT';
                  const isLate = item.status === 'LATE';
                  const isExcused = item.status === 'EXCUSED';
                  const statusBg = isPresent
                    ? '#ecfdf5'
                    : isLate
                      ? '#fffbeb'
                      : isExcused
                        ? '#eff6ff'
                        : '#fff1f2';
                  const statusColor = isPresent
                    ? '#047857'
                    : isLate
                      ? '#b45309'
                      : isExcused
                        ? '#1d4ed8'
                        : '#be123c';

                  return (
                    <View
                      key={item.id}
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 16,
                        padding: 14,
                        marginBottom: 10,
                        borderWidth: 1,
                        borderColor: '#e2e8e4',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            marginBottom: 4,
                            flexWrap: 'wrap',
                          }}
                        >
                          <View
                            style={{
                              backgroundColor: '#f1f5f9',
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#334155' }}>
                              {item.session.subject.code}
                            </Text>
                          </View>
                          <View
                            style={{
                              backgroundColor: '#ecfdf5',
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32' }}>
                              {item.session.type}
                            </Text>
                          </View>
                        </View>

                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                          {item.session.subject.name}
                        </Text>

                        <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 3 }}>
                          {formatDateLabel(item.session.date)}
                        </Text>

                        {item.session.teacher?.user?.name && (
                          <Text style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                            By {item.session.teacher.user.name}
                            {item.session.teacher.designation
                              ? ` (${item.session.teacher.designation})`
                              : ''}
                          </Text>
                        )}

                        {item.remarks ? (
                          <Text style={{ fontSize: 11, color: '#475569', marginTop: 3 }}>
                            Note: {item.remarks}
                          </Text>
                        ) : null}
                      </View>

                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          backgroundColor: statusBg,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 10,
                        }}
                      >
                        {isPresent ? (
                          <CheckCircle2 size={14} color={statusColor} />
                        ) : isLate || isExcused ? (
                          <Clock size={14} color={statusColor} />
                        ) : (
                          <XCircle size={14} color={statusColor} />
                        )}
                        <Text
                          style={{
                            fontSize: 11,
                            fontWeight: '800',
                            color: statusColor,
                            marginLeft: 5,
                          }}
                        >
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  );
                })}

                {/* Reusable Numbered Pagination */}
                <Pagination
                  currentPage={meta?.page ?? page}
                  totalPages={totalPages}
                  totalItems={totalHistoryCount}
                  pageSize={HISTORY_PAGE_SIZE}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Subject Filter Dropdown Modal */}
      <Modal
        visible={subjectDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubjectDropdownOpen(false)}
      >
        <Pressable
          onPress={() => setSubjectDropdownOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 420,
              maxHeight: '75%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              Filter by Subject
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 12 }}>
              Select a subject to view its attendance history
            </Text>

            <ScrollView showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                onPress={() => {
                  setSubjectFilter(undefined);
                  setPage(1);
                  setSubjectDropdownOpen(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  backgroundColor: !subjectFilter ? '#ecfdf5' : '#f8faf9',
                  borderWidth: 1,
                  borderColor: !subjectFilter ? '#0a4b32' : '#edf2ef',
                  marginBottom: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: !subjectFilter ? '#0a4b32' : '#0f1f17',
                  }}
                >
                  All Subjects
                </Text>
                {!subjectFilter && <Check size={16} color="#0a4b32" />}
              </TouchableOpacity>

              {subjects.map((sub) => {
                const active = subjectFilter === sub.subjectId;
                return (
                  <TouchableOpacity
                    key={sub.subjectId}
                    onPress={() => {
                      setSubjectFilter(sub.subjectId);
                      setPage(1);
                      setSubjectDropdownOpen(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: active ? '#ecfdf5' : '#ffffff',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                      marginBottom: 8,
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 10,
                          fontWeight: '800',
                          color: '#0a4b32',
                          marginBottom: 2,
                        }}
                      >
                        {sub.subjectCode}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: active ? '#0a4b32' : '#0f1f17',
                        }}
                      >
                        {sub.subjectName}
                      </Text>
                    </View>
                    {active && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
