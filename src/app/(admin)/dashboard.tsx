import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../../components/ui/CustomAlertModal';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import {
  Users,
  GraduationCap,
  LogOut,
  Building2,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function AdminDashboard() {
  const { currentInstitute, logout } = useAuthStore();
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => adminApi.getOverview(),
  });

  const instituteName = data?.institute?.name || currentInstitute.name;
  const instituteCode = data?.institute?.code || currentInstitute.code;

  const totalStudents = data?.metrics?.students?.total ?? 0;
  const activeStudents = data?.metrics?.students?.active ?? 0;
  const totalTeachers = data?.metrics?.teachers?.total ?? 0;
  const pendingTeachers = data?.metrics?.teachers?.pending ?? 0;
  const departmentsCount = data?.metrics?.academics?.departmentsCount ?? 0;
  const subjectsCount = data?.metrics?.academics?.subjectsCount ?? 0;
  const pendingApprovals = data?.pendingApprovals ?? [];
  const recentActivity = data?.recentActivity ?? [];

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    if (Platform.OS !== 'web') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
    router.replace('/(auth)/login');
  };

  const handleApproveTeacher = async (teacherId: string, name: string) => {
    try {
      await adminApi.approveTeacher(teacherId);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      refetch();
      Alert.alert('Approved', `${name} has been approved.`);
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to approve teacher.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 12,
          paddingBottom: 36,
        }}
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
            borderRadius: 22,
            padding: 20,
            marginBottom: 18,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 12, color: '#c48b28', fontWeight: '800' }}>
                EXECUTIVE INSTITUTIONAL PORTAL
              </Text>
              <Text style={{ fontSize: 20, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
                {instituteName}
              </Text>
              <Text style={{ fontSize: 12, color: '#d1fae5', marginTop: 2 }}>
                Institute Code: {instituteCode} • Verified BTEB Campus
              </Text>
            </View>
            <TouchableOpacity onPress={handleLogout} style={{ padding: 6 }}>
              <LogOut size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Pending Approvals Alert */}
        {pendingTeachers > 0 && (
          <View
            style={{
              backgroundColor: '#fef8ec',
              borderRadius: 16,
              padding: 14,
              marginBottom: 16,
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
                {pendingTeachers} Faculty {pendingTeachers === 1 ? 'Registration' : 'Registrations'} Pending
              </Text>
              <Text style={{ fontSize: 11, color: '#b45309', marginTop: 2 }}>
                Review pending faculty below or in the Teachers tab.
              </Text>
            </View>
          </View>
        )}

        {isLoading && (
          <View style={{ padding: 30, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
              Fetching campus overview metrics...
            </Text>
          </View>
        )}

        {isError && (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 14,
              padding: 14,
              marginBottom: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#b91c1c' }}>
              API Connection Error
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {error instanceof Error ? error.message : 'Unable to fetch admin overview.'}
            </Text>
          </View>
        )}

        {/* KPI Cards Grid */}
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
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
            <Users size={20} color="#0a4b32" />
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {totalStudents}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
              Students ({activeStudents} Active)
            </Text>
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
            <GraduationCap size={20} color="#c48b28" />
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {totalTeachers}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
              Faculty ({pendingTeachers} Pending)
            </Text>
          </View>
        </View>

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
            <Building2 size={20} color="#0a4b32" />
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {departmentsCount}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>Departments</Text>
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
            <BookOpen size={20} color="#0a4b32" />
            <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
              {subjectsCount}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>Active Subjects</Text>
          </View>
        </View>

        {/* Pending Approvals List */}
        {pendingApprovals.length > 0 && (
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
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
              Pending Faculty Approvals
            </Text>
            {pendingApprovals.map((t) => (
              <View
                key={t.teacherId}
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
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                    {t.name}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                    {t.designation} • {t.department}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleApproveTeacher(t.teacherId, t.name)}
                  style={{
                    backgroundColor: '#0a4b32',
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 10,
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <CheckCircle2 size={13} color="#ffffff" />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#ffffff', marginLeft: 4 }}>
                    Approve
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Recent Audit Activity */}
        {recentActivity.length > 0 && (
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
              <Clock size={16} color="#0a4b32" />
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginLeft: 6 }}>
                Recent Campus Activity
              </Text>
            </View>
            {recentActivity.slice(0, 6).map((act) => (
              <View
                key={act.id}
                style={{
                  paddingVertical: 9,
                  borderBottomWidth: 1,
                  borderBottomColor: '#f1f5f9',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  {act.action}
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                  By {act.performedBy} ({act.role}) • {act.timestamp?.split('T')[0]}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <CustomAlertModal
        visible={showLogoutModal}
        title="Sign Out"
        message="Sign out of institutional administration?"
        variant="error"
        cancelText="Cancel"
        buttonText="Sign Out"
        onConfirm={confirmLogout}
        onClose={() => setShowLogoutModal(false)}
      />
    </SafeAreaView>
  );
}
