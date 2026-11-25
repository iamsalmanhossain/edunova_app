import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Switch,
} from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { InstitutePickerModal } from '../../components/ui/InstitutePickerModal';
import { CustomAlertModal } from '../../components/ui/CustomAlertModal';
import {
  Building2,
  Fingerprint,
  LogOut,
  GraduationCap,
  ChevronRight,
  ShieldCheck,
  Mail,
  Phone,
} from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function StudentProfile() {
  const { user, currentInstitute, biometricEnabled, setBiometricEnabled, logout } = useAuthStore();
  const [showInstituteModal, setShowInstituteModal] = useState(false);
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

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        {/* Digital ID Card matching edunova_frontend ProfileCard */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 22,
            padding: 22,
            marginBottom: 20,
            shadowColor: '#0a4b32',
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.25,
            shadowRadius: 14,
            elevation: 6,
          }}
        >
          {/* Top Row: Institute Brand */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#c48b28' }}>
                {currentInstitute.name}
              </Text>
              <Text style={{ fontSize: 11, color: '#e2e8f0', marginTop: 1 }}>
                BTEB Code: {currentInstitute.code}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 6,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#ffffff' }}>
                STUDENT ID
              </Text>
            </View>
          </View>

          {/* Student Profile Info */}
          <View style={{ flexDirection: 'row', marginTop: 20, alignItems: 'center' }}>
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <GraduationCap size={32} color="#0a4b32" />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: '#ffffff' }}>
                {user?.name || 'Student Profile'}
              </Text>
              <Text style={{ fontSize: 12, color: '#a7f3d0', marginTop: 2 }}>
                Dept: {user?.studentProfile?.department?.name || 'Department'} • Semester {user?.studentProfile?.semester || 1}
              </Text>
              <Text style={{ fontSize: 11, color: '#e2e8f0', marginTop: 2 }}>
                Roll: {user?.studentProfile?.rollNo || 'N/A'} • Reg: {user?.studentProfile?.registrationNo || 'N/A'}
              </Text>
            </View>
          </View>

          {/* Card Footer: Shift */}
          <View
            style={{
              marginTop: 18,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: 'rgba(255,255,255,0.15)',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 11, color: '#cbd5e1' }}>
              Shift: <Text style={{ fontWeight: '700', color: '#ffffff' }}>{user?.studentProfile?.shift === 'SECOND_SHIFT' ? '2nd Shift (Day)' : '1st Shift (Morning)'}</Text>
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <ShieldCheck size={13} color="#a7f3d0" />
              <Text style={{ fontSize: 10, color: '#a7f3d0', fontWeight: '800', marginLeft: 4 }}>
                VERIFIED BTEB
              </Text>
            </View>
          </View>
        </View>

        {/* Security & Quick Actions */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
            Device & Security
          </Text>

          {/* Biometrics Toggle */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Fingerprint size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Biometric Quick Login
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Fingerprint or FaceID unlock
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
              trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
            />
          </View>

          {/* Switch Institute */}
          <TouchableOpacity
            onPress={() => setShowInstituteModal(true)}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Building2 size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Connected Institute
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  {currentInstitute.name}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Sign Out Button */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#fee2e2',
            paddingVertical: 14,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: '#fca5a5',
          }}
        >
          <LogOut size={18} color="#b91c1c" />
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#b91c1c', marginLeft: 8 }}>
            Sign Out of Institute Portal
          </Text>
        </TouchableOpacity>

        {/* Modal */}
        <InstitutePickerModal
          visible={showInstituteModal}
          onClose={() => setShowInstituteModal(false)}
        />
        <CustomAlertModal
          visible={showLogoutModal}
          title="Sign Out"
          message="Are you sure you want to exit the bdEduNova portal?"
          variant="error"
          cancelText="Cancel"
          buttonText="Sign Out"
          onConfirm={confirmLogout}
          onClose={() => setShowLogoutModal(false)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
