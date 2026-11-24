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
import { studentApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import {
  Calendar,
  Clock,
  MapPin,
  Bell,
  Sparkles,
  ChevronRight,
  GraduationCap,
  AlertCircle,
  FileText,
} from 'lucide-react-native';
import { router } from 'expo-router';

export default function StudentDashboard() {
  const { user, currentInstitute } = useAuthStore();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-overview'],
    queryFn: () => studentApi.getOverview(),
  });

  const classesToday = data?.classesToday || (data as any)?.routine || [];
  const recentNotices = data?.recentNotices || (data as any)?.notices || [];
  const attendancePct = data?.overallAttendancePercentage ?? (data as any)?.attendanceSummary?.percentage ?? 0;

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
        {/* Institutional Header Banner matching edunova_frontend */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 20,
            padding: 20,
            marginBottom: 20,
            shadowColor: '#0a4b32',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.2,
            shadowRadius: 10,
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 13, color: '#c48b28', fontWeight: '800' }}>
                {currentInstitute.shortName} • {user?.department || 'Department'}
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                {user?.name || 'Student Portal'}
              </Text>
              <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                Roll: {user?.rollNo || 'N/A'} • Sem: {user?.semester || 1}th • {user?.shift === 'SECOND_SHIFT' ? '2nd Shift' : '1st Shift'}
              </Text>
            </View>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: 'rgba(255,255,255,0.15)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <GraduationCap size={26} color="#ffffff" />
            </View>
          </View>

          {/* Quick Metrics Cards */}
          <View
            style={{
              flexDirection: 'row',
              marginTop: 18,
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 14,
              padding: 12,
              justifyContent: 'space-around',
            }}
          >
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1', fontWeight: '600' }}>Attendance</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#10b981', marginTop: 2 }}>
                {attendancePct}%
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.15)' }} />
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1', fontWeight: '600' }}>Today Classes</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', marginTop: 2 }}>
                {classesToday.length}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.15)' }} />
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1', fontWeight: '600' }}>Notices</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#c48b28', marginTop: 2 }}>
                {recentNotices.length}
              </Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching official student records...</Text>
          </View>
        ) : isError ? (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 14,
              padding: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
              marginBottom: 20,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AlertCircle size={18} color="#dc2626" />
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#b91c1c', marginLeft: 8 }}>
                Notice
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {(error as any)?.response?.data?.message || (error as any)?.message || 'Could not connect to API server.'}
            </Text>
            <TouchableOpacity
              onPress={() => refetch()}
              style={{
                marginTop: 10,
                backgroundColor: '#dc2626',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
                alignSelf: 'flex-start',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#ffffff' }}>Retry Connection</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Today's Schedule */}
        <View style={{ marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#0f1f17' }}>
              Today's Class Routine
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#0a4b32' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
            </Text>
          </View>

          {classesToday.length === 0 && !isLoading ? (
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
              <Calendar size={32} color="#94a3b8" />
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
                No Classes Scheduled Today
              </Text>
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                Enjoy your off-period or review published lecture notes.
              </Text>
            </View>
          ) : (
            classesToday.map((cls: any, idx: number) => (
              <View
                key={cls.id || idx}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 12,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 14,
                  }}
                >
                  <Clock size={20} color="#0a4b32" />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                      {cls.subjectName || cls.subject?.name || 'Subject'}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>
                      {cls.subjectCode || cls.subject?.code}
                    </Text>
                  </View>

                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                    {cls.teacherName || cls.teacher?.user?.name || 'Faculty Member'}
                  </Text>

                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                    <Clock size={12} color="#94a3b8" />
                    <Text style={{ fontSize: 11, color: '#5a6b62', marginLeft: 4, marginRight: 12 }}>
                      {cls.startTime || '09:00 AM'} - {cls.endTime || '10:30 AM'}
                    </Text>
                    {cls.roomNo && (
                      <>
                        <MapPin size={12} color="#94a3b8" />
                        <Text style={{ fontSize: 11, color: '#5a6b62', marginLeft: 4 }}>
                          {cls.roomNo}
                        </Text>
                      </>
                    )}
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Notices */}
        <View style={{ marginBottom: 24 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
            Campus Notices & Directives
          </Text>

          {recentNotices.length === 0 && !isLoading ? (
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 14,
                padding: 20,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <Bell size={28} color="#94a3b8" />
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#5a6b62', marginTop: 6 }}>
                No active notices published at this moment.
              </Text>
            </View>
          ) : (
            recentNotices.map((n: any, idx: number) => (
              <View
                key={n.id || idx}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View
                    style={{
                      backgroundColor: n.category === 'EXAM' ? '#fef3c7' : '#ecfdf5',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '800',
                        color: n.category === 'EXAM' ? '#92400e' : '#0a4b32',
                      }}
                    >
                      {n.category || 'NOTICE'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#5a6b62' }}>{n.date || n.createdAt?.split('T')[0]}</Text>
                </View>

                <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
                  {n.title}
                </Text>
                {n.content && (
                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4 }}>
                    {n.content}
                  </Text>
                )}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
