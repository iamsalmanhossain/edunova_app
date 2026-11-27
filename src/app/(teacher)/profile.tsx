import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/brand';
import { InstitutePickerModal } from '../../components/ui/InstitutePickerModal';
import { CustomAlertModal } from '../../components/ui/CustomAlertModal';
import {
  GraduationCap,
  Building2,
  LogOut,
  ChevronRight,
  Clock,
} from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function TeacherProfile() {
  const { user, currentInstitute, activeShift, setActiveShift, logout } = useAuthStore();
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
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 12,
          paddingBottom: 32,
        }}
      >
        {/* Faculty ID Card */}
        <View
          style={{
            backgroundColor: Colors.primary.deepForest,
            borderRadius: 22,
            padding: 22,
            marginBottom: 20,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: Colors.accent.academicGold }}>
              {currentInstitute.name}
            </Text>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#ffffff' }}>FACULTY CREDENTIAL</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', marginTop: 20, alignItems: 'center' }}>
            <View
              style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: '#ffffff',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 16,
              }}
            >
              <GraduationCap size={34} color={Colors.primary.deepForest} />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: '800', color: '#ffffff' }}>
                {user?.name || 'Engr. Rafiqul Islam'}
              </Text>
              <Text style={{ fontSize: 13, color: '#a7f3d0', marginTop: 2 }}>
                {user?.teacherProfile?.designation || 'Faculty Member'}
              </Text>
              <Text style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2 }}>
                Dept: {user?.teacherProfile?.department?.name || 'CST'} • Institute Code: {user?.teacherProfile?.institute?.code || currentInstitute.code}
              </Text>
            </View>
          </View>
        </View>

        {/* Shift Control */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            marginBottom: 16,
            borderWidth: 1,
            borderColor: Colors.border.soft,
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.text.primary, marginBottom: 12 }}>
            Active Teaching Shift
          </Text>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              onPress={() => setActiveShift('FIRST_SHIFT')}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: activeShift === 'FIRST_SHIFT' ? Colors.primary.deepForest : Colors.border.soft,
                backgroundColor: activeShift === 'FIRST_SHIFT' ? '#ecfdf5' : '#ffffff',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: activeShift === 'FIRST_SHIFT' ? Colors.primary.deepForest : Colors.text.secondary }}>
                1st Shift (Morning)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveShift('SECOND_SHIFT')}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                borderWidth: 1.5,
                borderColor: activeShift === 'SECOND_SHIFT' ? Colors.primary.deepForest : Colors.border.soft,
                backgroundColor: activeShift === 'SECOND_SHIFT' ? '#ecfdf5' : '#ffffff',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: activeShift === 'SECOND_SHIFT' ? Colors.primary.deepForest : Colors.text.secondary }}>
                2nd Shift (Day)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Switch Institute */}
        <TouchableOpacity
          onPress={() => setShowInstituteModal(true)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#ffffff',
            padding: 16,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: Colors.border.soft,
            marginBottom: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Building2 size={20} color={Colors.primary.deepForest} />
            <View style={{ marginLeft: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text.primary }}>
                Institute
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text.secondary }}>
                {currentInstitute.name}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={Colors.text.muted} />
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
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
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#b91c1c', marginLeft: 8 }}>
            Sign Out Faculty Account
          </Text>
        </TouchableOpacity>

        <InstitutePickerModal
          visible={showInstituteModal}
          onClose={() => setShowInstituteModal(false)}
        />
        <CustomAlertModal
          visible={showLogoutModal}
          title="Sign Out"
          message="Sign out of the faculty portal?"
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
