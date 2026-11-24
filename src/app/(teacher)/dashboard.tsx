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
  Users,
  CheckSquare,
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  GraduationCap,
  AlertCircle,
} from 'lucide-react-native';
import { router } from 'expo-router';

export default function TeacherDashboard() {
  const { user, currentInstitute, activeShift, setActiveShift } = useAuthStore();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const assignedSubjects: any[] = data?.assignedSubjects || (data as any)?.subjects || [];
  const todayClasses: any[] = data?.todayClasses || (data as any)?.routine || [];
  const activeStudentsCount = data?.quickStats?.activeStudentsCount ?? (data as any)?.totalStudents ?? 0;
  const pendingDiaryCount = data?.quickStats?.pendingDiaryEntries ?? 0;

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
        {/* Faculty Header Card */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 20,
            padding: 20,
            marginBottom: 20,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 13, color: '#c48b28', fontWeight: '800' }}>
                {currentInstitute.shortName} • Faculty Portal
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                {user?.name || 'Faculty Member'}
              </Text>
              <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                {user?.designation || 'Instructor'} • {user?.department || 'Department'}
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

          {/* Shift Switcher */}
          <View
            style={{
              marginTop: 16,
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 12,
              padding: 4,
              flexDirection: 'row',
            }}
          >
            <TouchableOpacity
              onPress={() => setActiveShift('FIRST_SHIFT')}
              style={{
                flex: 1,
                paddingVertical: 8,
                alignItems: 'center',
                borderRadius: 8,
                backgroundColor: activeShift === 'FIRST_SHIFT' ? '#ffffff' : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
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
                paddingVertical: 8,
                alignItems: 'center',
                borderRadius: 8,
                backgroundColor: activeShift === 'SECOND_SHIFT' ? '#ffffff' : 'transparent',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: activeShift === 'SECOND_SHIFT' ? '#0a4b32' : '#cbd5e1',
                }}
              >
                2nd Shift (Day)
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick Metrics */}
          <View
            style={{
              flexDirection: 'row',
              marginTop: 16,
              justifyContent: 'space-between',
            }}
          >
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1' }}>Assigned Courses</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#ffffff', marginTop: 2 }}>
                {assignedSubjects.length}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.15)' }} />
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1' }}>Students</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#a7f3d0', marginTop: 2 }}>
                {activeStudentsCount}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.15)' }} />
            <View style={{ alignItems: 'center', flex: 1 }}>
              <Text style={{ fontSize: 11, color: '#cbd5e1' }}>Pending Diary</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#c48b28', marginTop: 2 }}>
                {pendingDiaryCount}
              </Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching teacher routine & subjects...</Text>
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
              Failed to load teacher overview
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {(error as any)?.response?.data?.message || (error as any)?.message}
            </Text>
          </View>
        ) : null}

        {/* Assigned Subjects & Attendance Action */}
        <View style={{ marginBottom: 24 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#0f1f17' }}>
              Take Daily Attendance
            </Text>
            <TouchableOpacity onPress={() => router.push('/(teacher)/attendance')}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0a4b32' }}>
                View All
              </Text>
            </TouchableOpacity>
          </View>

          {assignedSubjects.length === 0 && !isLoading ? (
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
              <Users size={32} color="#94a3b8" />
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
                No Subjects Assigned Yet
              </Text>
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2, textAlign: 'center' }}>
                Department administrator will allocate semester courses to your faculty ID.
              </Text>
            </View>
          ) : (
            assignedSubjects.map((sub: any, idx: number) => (
              <TouchableOpacity
                key={sub.id || idx}
                activeOpacity={0.8}
                onPress={() =>
                  router.push({
                    pathname: '/(teacher)/attendance/session',
                    params: {
                      subjectId: sub.id,
                      subjectName: sub.name || sub.subjectName,
                      subjectCode: sub.code || sub.subjectCode,
                      semester: sub.semester || 1,
                      shift: sub.shift || activeShift,
                    },
                  })
                }
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f1f17' }}>
                    {sub.name || sub.subjectName}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 3 }}>
                    Code: {sub.code || sub.subjectCode} • Semester {sub.semester || 1} •{' '}
                    {sub.shift === 'SECOND_SHIFT' ? '2nd Shift' : '1st Shift'}
                  </Text>
                  {sub.totalEnrolled != null && (
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32', marginTop: 4 }}>
                      {sub.totalEnrolled} Students Registered
                    </Text>
                  )}
                </View>

                <View
                  style={{
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <CheckSquare size={16} color="#0a4b32" />
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32', marginLeft: 6 }}>
                    Start Call
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Quick Post Diary Action */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 18,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17' }}>
              Publish Class Diary & Notes
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
              Log topics covered today and upload lecture notes for students.
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(teacher)/diary/create')}
            style={{
              backgroundColor: '#0a4b32',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
              + Publish
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
