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
import { CalendarCheck, AlertCircle } from 'lucide-react-native';

export default function StudentAttendance() {
  const [selectedSemester, setSelectedSemester] = useState(6);

  const { data: stats, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-attendance-stats'],
    queryFn: () => studentApi.getAttendanceStats(),
  });

  const subjectBreakdown: any[] = stats?.subjectBreakdown || stats?.subjects || [];
  const overallPercentage = stats?.overallPercentage ?? stats?.percentage ?? 0;
  const totalClasses = stats?.totalClasses ?? 0;
  const attendedClasses = stats?.attendedClasses ?? stats?.presentCount ?? 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        <Text style={{ fontSize: 24, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
          Attendance Tracking
        </Text>
        <Text style={{ fontSize: 13, color: '#5a6b62', marginBottom: 16 }}>
          Subject-wise institutional presence records & BTEB exam eligibility
        </Text>

        {/* Semester Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const isSel = sem === selectedSemester;
            return (
              <TouchableOpacity
                key={sem}
                onPress={() => setSelectedSemester(sem)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? '#0a4b32' : '#e2e8e4',
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: isSel ? '#ffffff' : '#5a6b62',
                  }}
                >
                  Semester {sem}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Cumulative Rate Banner */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 18,
            padding: 20,
            marginBottom: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <Text style={{ fontSize: 12, color: '#a7f3d0', fontWeight: '700' }}>
              Cumulative Rate (Semester {selectedSemester})
            </Text>
            <Text style={{ fontSize: 32, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
              {Number(overallPercentage).toFixed(1)}%
            </Text>
            <Text style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2 }}>
              {attendedClasses} of {totalClasses} classes attended
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 10,
              backgroundColor: Number(overallPercentage) >= 80 ? 'rgba(16, 185, 129, 0.25)' : 'rgba(244, 63, 94, 0.25)',
              borderWidth: 1,
              borderColor: Number(overallPercentage) >= 80 ? '#10b981' : '#f43f5e',
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: Number(overallPercentage) >= 80 ? '#6ee7b7' : '#fda4af',
              }}
            >
              {Number(overallPercentage) >= 80 ? 'EXAM ELIGIBLE' : 'CRITICAL'}
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching attendance stats...</Text>
          </View>
        ) : isError ? (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 14,
              padding: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#b91c1c' }}>
              Failed to load attendance records
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {(error as any)?.response?.data?.message || (error as any)?.message}
            </Text>
            <TouchableOpacity
              onPress={() => refetch()}
              style={{
                marginTop: 8,
                backgroundColor: '#dc2626',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#ffffff' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Subject-Wise Attendance Breakdown */}
        <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
          Subject Breakdown
        </Text>

        {subjectBreakdown.length === 0 && !isLoading ? (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 24,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <CalendarCheck size={32} color="#94a3b8" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
              No Subject Attendance Recorded
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, textAlign: 'center' }}>
              Roll-call sessions conducted by teachers will automatically populate here.
            </Text>
          </View>
        ) : (
          subjectBreakdown.map((sub: any, idx: number) => {
            const pct = sub.percentage ?? (sub.total > 0 ? (sub.attended / sub.total) * 100 : 0);
            const isGood = pct >= 80;
            return (
              <View
                key={sub.subjectCode || sub.subjectId || idx}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 18,
                  marginBottom: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                      {sub.subjectName || sub.subject?.name || 'Subject'}
                    </Text>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#5a6b62', marginTop: 2 }}>
                      Code: {sub.subjectCode || sub.subject?.code || 'N/A'}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: isGood ? '#ecfdf5' : '#fff1f2',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 8,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: isGood ? '#10b981' : '#f43f5e',
                      }}
                    >
                      {pct.toFixed(1)}%
                    </Text>
                  </View>
                </View>

                {/* Progress Bar Track */}
                <View
                  style={{
                    height: 8,
                    backgroundColor: '#eef2ef',
                    borderRadius: 4,
                    marginTop: 12,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.min(100, pct)}%`,
                      backgroundColor: isGood ? '#10b981' : '#f43f5e',
                      borderRadius: 4,
                    }}
                  />
                </View>

                {/* Counters */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 }}>
                  <Text style={{ fontSize: 12, color: '#3c4e45' }}>
                    Present: <Text style={{ fontWeight: '700', color: '#10b981' }}>{sub.attended || sub.presentCount || 0}</Text>
                  </Text>
                  <Text style={{ fontSize: 12, color: '#3c4e45' }}>
                    Absent: <Text style={{ fontWeight: '700', color: '#f43f5e' }}>{sub.absentCount || 0}</Text>
                  </Text>
                  <Text style={{ fontSize: 12, color: '#3c4e45' }}>
                    Late: <Text style={{ fontWeight: '700', color: '#f59e0b' }}>{sub.lateCount || 0}</Text>
                  </Text>
                  <Text style={{ fontSize: 12, color: '#3c4e45' }}>
                    Total: <Text style={{ fontWeight: '700', color: '#0f1f17' }}>{sub.totalClasses || sub.total || 0}</Text>
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
