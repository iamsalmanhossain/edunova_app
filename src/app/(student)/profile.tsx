import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
  Switch,
  Image,
  Modal,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { commonService } from '../../services/commonService';
import { authService } from '../../services/authService';
import { InstitutePickerModal } from '../../components/ui/InstitutePickerModal';
import { CustomAlertModal } from '../../components/ui/CustomAlertModal';
import { StudentProfileSkeleton } from '../../components/ui/Skeleton';
import { GenderType, UpdateUserProfilePayload } from '../../types';
import {
  Building2,
  Fingerprint,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Mail,
  Phone,
  User as UserIcon,
  Camera,
  Edit3,
  Droplets,
  MapPin,
  Users,
  Smartphone,
  Trash2,
  X,
  Check,
  AlertCircle,
  Settings,
} from 'lucide-react-native';

const GENDER_OPTIONS: Array<{ value: GenderType; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

export default function StudentProfile() {
  const queryClient = useQueryClient();
  const { user, updateUser, currentInstitute, biometricEnabled, setBiometricEnabled, logout } =
    useAuthStore();

  const [showInstituteModal, setShowInstituteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [sessionsModalOpen, setSessionsModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Edit form state
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [bloodGroupInput, setBloodGroupInput] = useState('');
  const [guardianNameInput, setGuardianNameInput] = useState('');
  const [guardianPhoneInput, setGuardianPhoneInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [genderInput, setGenderInput] = useState<GenderType | undefined>(undefined);

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['student-my-profile'],
    queryFn: () => commonService.getMyProfile(),
  });

  const {
    data: sessions = [],
    isLoading: loadingSessions,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['auth-active-sessions'],
    queryFn: () => authService.getActiveSessions(),
    enabled: sessionsModalOpen,
  });

  // Keep authStore synced with latest fetched profile
  useEffect(() => {
    if (profile) {
      updateUser({
        name: profile.name,
        phone: profile.phone ?? undefined,
        avatarUrl: profile.avatarUrl ?? undefined,
        studentProfile: profile.studentProfile ?? user?.studentProfile,
      });
    }
  }, [profile]);

  const activeUser = profile || user;
  const studentProf = activeUser?.studentProfile;
  const avatarUrl = activeUser?.avatarUrl || null;

  const updateProfileMutation = useMutation({
    mutationFn: (payload: UpdateUserProfilePayload) => commonService.updateMyProfile(payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(['student-my-profile'], updated);
      updateUser({
        name: updated.name,
        phone: updated.phone ?? undefined,
        avatarUrl: updated.avatarUrl ?? undefined,
        studentProfile: updated.studentProfile ?? user?.studentProfile,
      });
      setEditModalOpen(false);
      setPhotoModalOpen(false);
    },
    onError: (err) => {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update profile.'
      );
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => refetchSessions(),
  });

  const openEditModal = () => {
    setNameInput(activeUser?.name || '');
    setPhoneInput(activeUser?.phone || '');
    setBloodGroupInput(studentProf?.bloodGroup || '');
    setGuardianNameInput(studentProf?.guardianName || '');
    setGuardianPhoneInput(studentProf?.guardianPhone || '');
    setAddressInput(studentProf?.address || '');
    setGenderInput(studentProf?.gender || undefined);
    setEditModalOpen(true);
  };

  const handleSaveProfile = () => {
    if (!nameInput.trim()) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }

    const payload: UpdateUserProfilePayload = {
      name: nameInput.trim(),
      phone: phoneInput.trim() || null,
      studentProfile: {
        ...(bloodGroupInput.trim() ? { bloodGroup: bloodGroupInput.trim() } : {}),
        ...(guardianNameInput.trim() ? { guardianName: guardianNameInput.trim() } : {}),
        ...(guardianPhoneInput.trim() ? { guardianPhone: guardianPhoneInput.trim() } : {}),
        ...(addressInput.trim() ? { address: addressInput.trim() } : {}),
        ...(genderInput ? { gender: genderInput } : {}),
      },
    };
    updateProfileMutation.mutate(payload);
  };

  const handlePickAndUploadAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Required',
        'Please allow photo library access to update your profile photo.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    setUploadingAvatar(true);
    try {
      const uploaded = await commonService.uploadAsset({
        uri: asset.uri,
        name: asset.fileName || `avatar-${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        file: (asset as unknown as { file?: File }).file,
      });
      const imageUrl = uploaded.secureUrl || uploaded.url;
      await updateProfileMutation.mutateAsync({ avatarUrl: imageUrl });
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload profile picture.'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    Alert.alert('Remove Photo', 'Remove your profile picture and use the default icon?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => updateProfileMutation.mutate({ avatarUrl: null }),
      },
    ]);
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
