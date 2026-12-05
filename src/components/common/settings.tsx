import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
  Modal,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { secureStorage } from '@/services/secureStorage';
import { authService } from '@/services/authService';
import { InstitutePickerModal } from '@/components/common/InstitutePickerModal';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import {
  ArrowLeft,
  Fingerprint,
  Smartphone,
  Building2,
  Trash2,
  ChevronRight,
  Vibrate,
  ShieldAlert,
  Info,
  X,
  LogOut,
} from 'lucide-react-native';

const HAPTICS_KEY = 'edunova_haptics_enabled';

export default function SettingsScreen() {
  const queryClient = useQueryClient();
  const {
    currentInstitute,
    biometricEnabled,
    setBiometricEnabled,
    logout,
  } = useAuthStore();

  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [biometricSupported, setBiometricSupported] = useState<boolean | null>(null);
  const [showInstituteModal, setShowInstituteModal] = useState(false);
  const [sessionsModalOpen, setSessionsModalOpen] = useState(false);
  const [showLogoutAllModal, setShowLogoutAllModal] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      const savedHaptics = await secureStorage.getItem(HAPTICS_KEY);
      if (active && savedHaptics !== null) {
        setHapticsEnabled(savedHaptics === 'true');
      }

      if (Platform.OS !== 'web') {
        const hasHardware = await LocalAuthentication.hasHardwareAsync().catch(() => false);
        const isEnrolled = await LocalAuthentication.isEnrolledAsync().catch(() => false);
        if (active) setBiometricSupported(hasHardware && isEnrolled);
      } else if (active) {
        setBiometricSupported(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const {
    data: sessions = [],
    isLoading: loadingSessions,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['auth-active-sessions'],
    queryFn: () => authService.getActiveSessions(),
    enabled: sessionsModalOpen,
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => refetchSessions(),
  });

  const handleToggleBiometric = async (nextValue: boolean) => {
    if (!nextValue) {
      await setBiometricEnabled(false);
      await secureStorage.clearBiometricCredentials();
      return;
    }

    if (Platform.OS === 'web') {
      Alert.alert(
        'Not Available on Web',
        'Biometric lock works on Android & iOS devices with Fingerprint or Face ID.'
      );
      return;
    }

    const hasHardware = await LocalAuthentication.hasHardwareAsync().catch(() => false);
    const isEnrolled = await LocalAuthentication.isEnrolledAsync().catch(() => false);

    if (!hasHardware || !isEnrolled) {
      Alert.alert(
        'Biometrics Not Set Up',
        'Please enable Fingerprint or Face ID in your phone settings first.'
      );
      return;
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verify your identity to enable Quick Login',
      cancelLabel: 'Cancel',
    });

    if (result.success) {
      await setBiometricEnabled(true);
      if (hapticsEnabled) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
    } else {
      Alert.alert('Verification Cancelled', 'Biometric quick login was not enabled.');
    }
  };

  const handleToggleHaptics = async (nextValue: boolean) => {
    setHapticsEnabled(nextValue);
    await secureStorage.setItem(HAPTICS_KEY, String(nextValue));
    if (nextValue && Platform.OS !== 'web') {
      await Haptics.selectionAsync().catch(() => {});
    }
  };

  const handleClearCache = () => {
    queryClient.clear();
    Alert.alert('Cache Cleared', 'Local offline cache has been cleared.');
  };

  const handleLogoutAllDevices = async () => {
    setShowLogoutAllModal(false);
    await authService.logoutAllDevices();
    await logout();
    router.replace('/(auth)/login');
  };

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      {/* Top Bar */}
      <View
        style={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          paddingVertical: 12,
          gap: 12,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            backgroundColor: '#ffffff',
            borderWidth: 1,
            borderColor: '#e2e8e4',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={19} color="#0f1f17" />
        </TouchableOpacity>
        <View>
          <Text style={{ fontSize: 19, fontWeight: '900', color: '#0f1f17' }}>Settings</Text>
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>
            Security, device preferences & portal configuration
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 4,
          paddingBottom: 50,
          gap: 14,
        }}
      >
        {/* Security Card (Local + Existing Auth APIs) */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32', marginBottom: 8 }}>
            SECURITY & ACCESS
          </Text>

          {/* Biometrics */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
              <Fingerprint size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Biometric Quick Login
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  {biometricSupported === false
                    ? 'Unavailable on this device / web'
                    : 'Unlock with phone Fingerprint or Face ID'}
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleToggleBiometric}
              trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
            />
          </View>

          {/* Active Sessions */}
          <TouchableOpacity
            onPress={() => setSessionsModalOpen(true)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Smartphone size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Active Devices & Sessions
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Manage where your account is signed in
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </TouchableOpacity>

          {/* Logout All Devices */}
          <TouchableOpacity
            onPress={() => setShowLogoutAllModal(true)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <ShieldAlert size={20} color="#dc2626" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#dc2626' }}>
                  Sign Out of All Devices
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Revoke all active login sessions
                </Text>
              </View>
            </View>
            <LogOut size={16} color="#dc2626" />
          </TouchableOpacity>
        </View>

        {/* Preferences Card (Local Device Settings) */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32', marginBottom: 8 }}>
            PREFERENCES & PORTAL
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 11,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Vibrate size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Haptic Feedback
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Subtle vibration on button taps
                </Text>
              </View>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={handleToggleHaptics}
              trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
            />
          </View>

          <TouchableOpacity
            onPress={() => setShowInstituteModal(true)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 12,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Building2 size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Connected Institute
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>{currentInstitute.name}</Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleClearCache}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Trash2 size={20} color="#0a4b32" />
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  Clear Cached Data
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Refresh stored dashboard, marks & diary data
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* About App Card */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Info size={20} color="#0a4b32" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
              BDEduNova Student Portal
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
              Version {appVersion} • Platform: {Platform.OS}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Active Sessions Modal */}
      <Modal
        visible={sessionsModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSessionsModalOpen(false)}
      >
        <Pressable
          onPress={() => setSessionsModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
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
              borderRadius: 22,
              padding: 18,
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
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Active Sessions
              </Text>
              <TouchableOpacity
                onPress={() => setSessionsModalOpen(false)}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 10,
                  backgroundColor: '#f1f5f9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} color="#334155" />
              </TouchableOpacity>
            </View>

            {loadingSessions ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0a4b32" />
              </View>
            ) : sessions.length === 0 ? (
              <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 20 }}>
                No active device sessions found.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {sessions.map((s) => (
                  <View
                    key={s.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 12,
                      borderRadius: 12,
                      backgroundColor: '#f8faf9',
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                      marginBottom: 8,
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        numberOfLines={1}
                        style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}
                      >
                        {[s.device, s.browser].filter(Boolean).join(' • ') ||
                          'Mobile / Web Session'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                        IP: {s.ipAddress || 'Unknown'} {s.isCurrent ? '• Current Device' : ''}
                      </Text>
                    </View>

                    {!s.isCurrent && (
                      <TouchableOpacity
                        onPress={() => revokeSessionMutation.mutate(s.id)}
                        style={{
                          backgroundColor: '#fff1f2',
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#be123c' }}>
                          Revoke
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      <InstitutePickerModal
        visible={showInstituteModal}
        onClose={() => setShowInstituteModal(false)}
      />

      <CustomAlertModal
        visible={showLogoutAllModal}
        title="Sign Out All Devices"
        message="This will log you out of every phone and browser currently signed into your account."
        variant="error"
        cancelText="Cancel"
        buttonText="Sign Out All"
        onConfirm={handleLogoutAllDevices}
        onClose={() => setShowLogoutAllModal(false)}
      />
    </SafeAreaView>
  );
}
