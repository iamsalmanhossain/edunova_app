import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import {
  Building2,
  Users,
  GraduationCap,
  Activity,
  LogOut,
  ShieldAlert,
} from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function AdminDashboard() {
  const { currentInstitute, logout } = useAuthStore();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => adminApi.getOverview(),
  });

  const totalStudents = data?.totalStudents ?? (data as any)?.studentCount ?? 0;
  const totalTeachers = data?.totalTeachers ?? (data as any)?.teacherCount ?? 0;
  const dailyAttendancePercentage = data?.dailyAttendancePercentage ?? (data as any)?.attendanceHealth ?? 0;
  const deptCounts = (data as any)?.departmentCounts || (data as any)?.departmentBreakdown || {};

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Sign out of institutional administration?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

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
        {/* Campus Header */}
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
                EXECUTIVE INSTITUTIONAL PORTAL
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                {currentInstitute.name}
              </Text>
              <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                Institute Code: {currentInstitute.code} • Verified BTEB Campus
              </Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={{ padding: 6 }}>
              <LogOut size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>

          {/* Big Attendance Health */}
          <View
            style={{
              marginTop: 18,
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 14,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View>
              <Text style={{ fontSize: 12, color: '#cbd5e1' }}>Daily Campus Attendance Health</Text>
              <Text style={{ fontSize: 26, fontWeight: '900', color: '#10b981', marginTop: 2 }}>
                {Number(dailyAttendancePercentage).toFixed(1)}%
              </Text>
            </View>
            <View
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.25)',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 8,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#6ee7b7' }}>LIVE MONITOR</Text>
            </View>
          </View>
        </View>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching campus overview metrics...</Text>
          </View>
        ) : isError ? (
          <View style={{ backgroundColor: '#fef2f2', borderRadius: 14, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#fecaca' }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#b91c1c' }}>API Connection Error</Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {(error as any)?.response?.data?.message || (error as any)?.message}
            </Text>
          </View>
        ) : null}

        {/* Quick KPI Cards Grid */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 20 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Users size={22} color="#0a4b32" />
            <Text style={{ fontSize: 24, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {totalStudents}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62' }}>Total Students</Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <GraduationCap size={22} color="#0a4b32" />
            <Text style={{ fontSize: 24, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {totalTeachers}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62' }}>Faculty Members</Text>
          </View>
        </View>

        {/* Accredited Department Student Strength */}
        <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
          Accredited Department Strength
        </Text>

        {(currentInstitute?.departments || []).map((dept) => {
          const count = deptCounts[dept.code] || (dept as any).totalStudents || 'Active';
          return (
            <View
              key={dept.id || dept.code}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 14,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                  {dept.code} - {dept.name}
                </Text>
                <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                  Operating Shifts: 1st & 2nd Shift
                </Text>
              </View>
              <View style={{ backgroundColor: '#ecfdf5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                  {typeof count === 'number' ? `${count} Enrolled` : count}
                </Text>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
