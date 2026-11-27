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
            refreshing={isRefetching}
            onRefresh={() => {
              void refetch();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {isLoading && !activeUser ? (
          <StudentProfileSkeleton />
        ) : (
          <>
            {isError && (
              <View
                style={{
                  backgroundColor: '#fef2f2',
                  borderRadius: 14,
                  padding: 12,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: '#fecaca',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <AlertCircle size={16} color="#dc2626" />
                <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
                  {error instanceof Error ? error.message : 'Unable to refresh profile.'}
                </Text>
              </View>
            )}

            {/* Digital Student ID Card */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 22,
                padding: 20,
                marginBottom: 16,
                shadowColor: '#0a4b32',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.22,
                shadowRadius: 14,
                elevation: 6,
              }}
            >
              {/* Top Row */}
              <View>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#c48b28' }}>
                  {studentProf?.institute?.name || currentInstitute.name}
                </Text>
                <Text style={{ fontSize: 11, color: '#d1fae5', marginTop: 1 }}>
                  BTEB Code: {studentProf?.institute?.code || currentInstitute.code}
                </Text>
              </View>

              {/* Avatar + Info */}
              <View style={{ flexDirection: 'row', marginTop: 18, alignItems: 'center', gap: 14 }}>
                <TouchableOpacity
                  onPress={() => setPhotoModalOpen(true)}
                  activeOpacity={0.85}
                  style={{ position: 'relative' }}
                >
                  <View
                    style={{
                      width: 70,
                      height: 70,
                      borderRadius: 35,
                      backgroundColor: '#ffffff',
                      borderWidth: 2.5,
                      borderColor: '#a7f3d0',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                    }}
                  >
                    {uploadingAvatar ? (
                      <ActivityIndicator size="small" color="#0a4b32" />
                    ) : avatarUrl ? (
                      <Image
                        source={{ uri: avatarUrl }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <UserIcon size={32} color="#0a4b32" />
                    )}
                  </View>

                  <View
                    style={{
                      position: 'absolute',
                      right: -2,
                      bottom: -2,
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: '#c48b28',
                      borderWidth: 2,
                      borderColor: '#0a4b32',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Camera size={12} color="#ffffff" />
                  </View>
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 19, fontWeight: '900', color: '#ffffff' }}>
                    {activeUser?.name || 'Student Profile'}
                  </Text>
                  <Text style={{ fontSize: 12, color: '#a7f3d0', marginTop: 2, fontWeight: '600' }}>
                    {studentProf?.department?.name || 'Department'} • Sem{' '}
                    {studentProf?.semester || 1}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#e2e8f0', marginTop: 3 }}>
                    Roll: {studentProf?.rollNo || 'N/A'} • Reg:{' '}
                    {studentProf?.registrationNo || 'N/A'}
                  </Text>
                </View>
              </View>

              {/* Card Footer */}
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
                <Text style={{ fontSize: 11, color: '#d1fae5' }}>
                  Shift:{' '}
                  <Text style={{ fontWeight: '800', color: '#ffffff' }}>
                    {studentProf?.shift === 'SECOND_SHIFT'
                      ? '2nd Shift (Day)'
                      : '1st Shift (Morning)'}
                  </Text>
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ShieldCheck size={13} color="#6ee7b7" />
                  <Text
                    style={{ fontSize: 10, color: '#6ee7b7', fontWeight: '800', marginLeft: 4 }}
                  >
                    VERIFIED BTEB
                  </Text>
                </View>
              </View>
            </View>

            {/* Personal & Contact Info Card */}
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
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '900', color: '#0f1f17' }}>
                  Personal Information
                </Text>
                <TouchableOpacity
                  onPress={openEditModal}
                  activeOpacity={0.8}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 9,
                  }}
                >
                  <Edit3 size={13} color="#0a4b32" />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                    Edit Profile
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Mail size={16} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>Email</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {activeUser?.email || '—'}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Phone size={16} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>Phone</Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {activeUser?.phone || 'Not added'}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Droplets size={16} color="#0a4b32" />
                    <View>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                        Blood Group
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                        {studentProf?.bloodGroup || '—'}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <UserIcon size={16} color="#0a4b32" />
                    <View>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                        Gender
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                        {studentProf?.gender || '—'}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Users size={16} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Guardian
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {studentProf?.guardianName || '—'}
                      {studentProf?.guardianPhone ? ` • ${studentProf.guardianPhone}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <MapPin size={16} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Address
                    </Text>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {studentProf?.address || 'Not added'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Security & Account Settings */}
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
              <Text style={{ fontSize: 14, fontWeight: '900', color: '#0f1f17', marginBottom: 10 }}>
                Security & Settings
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
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Fingerprint size={20} color="#0a4b32" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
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

              {/* Active Devices / Sessions */}
              <TouchableOpacity
                onPress={() => setSessionsModalOpen(true)}
                activeOpacity={0.7}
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
                      View and revoke logged-in devices
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>

              {/* Switch Institute */}
              <TouchableOpacity
                onPress={() => setShowInstituteModal(true)}
                activeOpacity={0.7}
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
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      {studentProf?.institute?.name || currentInstitute.name}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>

              {/* App Settings */}
              <TouchableOpacity
                onPress={() => router.push('/settings')}
                activeOpacity={0.7}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <Settings size={20} color="#0a4b32" />
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      App Settings & Preferences
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      Biometrics, haptics, cache & session security
                    </Text>
                  </View>
                </View>
                <ChevronRight size={18} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Sign Out */}
            <TouchableOpacity
              onPress={() => setShowLogoutModal(true)}
              activeOpacity={0.85}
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
          </>
        )}
      </ScrollView>

      {/* Profile Photo Preview & Change Modal */}
      <Modal
        visible={photoModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoModalOpen(false)}
      >
        <Pressable
          onPress={() => setPhotoModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.7)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 18,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: '#ffffff',
              borderRadius: 24,
              padding: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View
              style={{
                width: '100%',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 16,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Profile Photo
              </Text>
              <TouchableOpacity
                onPress={() => setPhotoModalOpen(false)}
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

            <View
              style={{
                width: 190,
                height: 190,
                borderRadius: 95,
                backgroundColor: '#f0f7f3',
                borderWidth: 3,
                borderColor: '#cce5d8',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                marginBottom: 18,
              }}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="large" color="#0a4b32" />
              ) : avatarUrl ? (
                <Image
                  source={{ uri: avatarUrl }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              ) : (
                <UserIcon size={76} color="#0a4b32" />
              )}
            </View>

            <View style={{ width: '100%', gap: 10 }}>
              <TouchableOpacity
                onPress={handlePickAndUploadAvatar}
                disabled={uploadingAvatar || updateProfileMutation.isPending}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#0a4b32',
                  paddingVertical: 12,
                  borderRadius: 12,
                  gap: 8,
                }}
              >
                <Camera size={16} color="#ffffff" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                  {avatarUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}
                </Text>
              </TouchableOpacity>

              {avatarUrl && (
                <TouchableOpacity
                  onPress={handleRemoveAvatar}
                  disabled={updateProfileMutation.isPending}
                  activeOpacity={0.85}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#fff1f2',
                    paddingVertical: 11,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: '#fecdd3',
                    gap: 6,
                  }}
                >
                  <Trash2 size={15} color="#be123c" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#be123c' }}>
                    Remove Photo
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Profile Modal */}
      <Modal
        visible={editModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalOpen(false)}
      >
        <Pressable
          onPress={() => setEditModalOpen(false)}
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
              maxWidth: 440,
              maxHeight: '85%',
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
                marginBottom: 14,
              }}
            >
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Edit Profile
              </Text>
              <TouchableOpacity
                onPress={() => setEditModalOpen(false)}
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

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              <View style={{ gap: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>Full Name</Text>
                <TextInput
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder="Your full name"
                  style={{
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ gap: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>Phone</Text>
                <TextInput
                  value={phoneInput}
                  onChangeText={setPhoneInput}
                  keyboardType="phone-pad"
                  placeholder="01XXXXXXXXX"
                  style={{
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>
                    Blood Group
                  </Text>
                  <TextInput
                    value={bloodGroupInput}
                    onChangeText={setBloodGroupInput}
                    placeholder="e.g. B+"
                    style={{
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      borderRadius: 11,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      fontSize: 13,
                      fontWeight: '600',
                      color: '#0f1f17',
                    }}
                  />
                </View>

                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>Gender</Text>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {GENDER_OPTIONS.map((g) => {
                      const active = genderInput === g.value;
                      return (
                        <TouchableOpacity
                          key={g.value}
                          onPress={() => setGenderInput(g.value)}
                          style={{
                            flex: 1,
                            paddingVertical: 10,
                            borderRadius: 10,
                            alignItems: 'center',
                            backgroundColor: active ? '#0a4b32' : '#f8faf9',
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
                            {g.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>

              <View style={{ gap: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>
                  Guardian Name
                </Text>
                <TextInput
                  value={guardianNameInput}
                  onChangeText={setGuardianNameInput}
                  placeholder="Father / Mother / Guardian name"
                  style={{
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ gap: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>
                  Guardian Phone
                </Text>
                <TextInput
                  value={guardianPhoneInput}
                  onChangeText={setGuardianPhoneInput}
                  keyboardType="phone-pad"
                  placeholder="01XXXXXXXXX"
                  style={{
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ gap: 5 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>Address</Text>
                <TextInput
                  value={addressInput}
                  onChangeText={setAddressInput}
                  placeholder="Present address"
                  multiline
                  style={{
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                    fontSize: 13,
                    fontWeight: '600',
                    color: '#0f1f17',
                    minHeight: 60,
                  }}
                />
              </View>

              <TouchableOpacity
                onPress={handleSaveProfile}
                disabled={updateProfileMutation.isPending}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#0a4b32',
                  paddingVertical: 13,
                  borderRadius: 12,
                  marginTop: 4,
                  gap: 6,
                }}
              >
                {updateProfileMutation.isPending ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Check size={16} color="#ffffff" />
                )}
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                  Save Changes
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Active Devices & Sessions Modal */}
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
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                        {[s.device, s.browser].filter(Boolean).join(' • ') || 'Mobile / Web Session'}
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
        visible={showLogoutModal}
        title="Sign Out"
        message="Are you sure you want to exit the bdEduNova portal?"
        variant="error"
        cancelText="Cancel"
        buttonText="Sign Out"
        onConfirm={confirmLogout}
        onClose={() => setShowLogoutModal(false)}
      />
    </SafeAreaView>
  );
}
