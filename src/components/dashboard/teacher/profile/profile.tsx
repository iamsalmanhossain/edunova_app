import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { commonService } from '@/services/commonService';
import { authService } from '@/services/authService';
import { InstitutePickerModal } from '@/components/common/InstitutePickerModal';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import { StudentProfileSkeleton } from '@/components/common/Skeleton';
import { ProfilePhotoModal } from '@/components/dashboard/teacher/profile/ProfilePhotoModal';
import { EditProfileModal } from '@/components/dashboard/teacher/profile/EditProfileModal';
import { ActiveSessionsModal } from '@/components/dashboard/teacher/profile/ActiveSessionsModal';
import { GenderType, ShiftType, UpdateUserProfilePayload } from '@/types';
import {
  Award,
  Briefcase,
  Building2,
  Camera,
  ChevronRight,
  Droplets,
  Edit3,
  Fingerprint,
  GraduationCap,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react-native';

const GENDER_OPTIONS: Array<{ value: GenderType; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

export default function TeacherProfile() {
  const queryClient = useQueryClient();
  const { height: windowHeight } = useWindowDimensions();
  const {
    user,
    updateUser,
    currentInstitute,
    activeShift,
    setActiveShift,
    biometricEnabled,
    setBiometricEnabled,
    logout,
  } = useAuthStore();

  const [showInstituteModal, setShowInstituteModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [sessionsModalOpen, setSessionsModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Edit form state
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [designationInput, setDesignationInput] = useState('');
  const [qualificationInput, setQualificationInput] = useState('');
  const [bloodGroupInput, setBloodGroupInput] = useState('');
  const [genderInput, setGenderInput] = useState<GenderType | undefined>(undefined);
  const [shiftInput, setShiftInput] = useState<ShiftType>('FIRST_SHIFT');
  const [dobInput, setDobInput] = useState('');
  const [dojInput, setDojInput] = useState('');
  const [bioInput, setBioInput] = useState('');

  // Feedback alert modal
  const [alertModal, setAlertModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'success' | 'error' | 'info';
  }>({ visible: false, title: '', message: '', variant: 'info' });

  const showAlert = (title: string, message: string, variant: 'success' | 'error' | 'info') => {
    setAlertModal({ visible: true, title, message, variant });
  };

  const {
    data: profile,
    isLoading,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['teacher-my-profile'],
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

  useEffect(() => {
    if (profile) {
      updateUser({
        name: profile.name,
        phone: profile.phone ?? undefined,
        avatarUrl: profile.avatarUrl ?? undefined,
        teacherProfile: profile.teacherProfile
          ? {
              ...user?.teacherProfile,
              id: profile.teacherProfile.id || user?.teacherProfile?.id || '',
              designation: profile.teacherProfile.designation ?? undefined,
              qualification: profile.teacherProfile.qualification ?? undefined,
              shift: profile.teacherProfile.shift ?? undefined,
              bio: profile.teacherProfile.bio ?? undefined,
              institute: profile.teacherProfile.institute ?? user?.teacherProfile?.institute,
              department: profile.teacherProfile.department ?? user?.teacherProfile?.department,
            }
          : user?.teacherProfile,
      });
    }
  }, [profile]);

  const activeUser = profile || user;
  const teacherProf = profile?.teacherProfile || user?.teacherProfile;
  const avatarUrl = activeUser?.avatarUrl || null;

  const updateProfileMutation = useMutation({
    mutationFn: (payload: UpdateUserProfilePayload) => commonService.updateMyProfile(payload),
    onSuccess: (updated) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      queryClient.setQueryData(['teacher-my-profile'], updated);
      updateUser({
        name: updated.name,
        phone: updated.phone ?? undefined,
        avatarUrl: updated.avatarUrl ?? undefined,
        teacherProfile: updated.teacherProfile
          ? {
              ...user?.teacherProfile,
              id: updated.teacherProfile.id || user?.teacherProfile?.id || '',
              designation: updated.teacherProfile.designation ?? undefined,
              qualification: updated.teacherProfile.qualification ?? undefined,
              shift: updated.teacherProfile.shift ?? undefined,
              bio: updated.teacherProfile.bio ?? undefined,
              institute: updated.teacherProfile.institute ?? user?.teacherProfile?.institute,
              department: updated.teacherProfile.department ?? user?.teacherProfile?.department,
            }
          : user?.teacherProfile,
      });
      setEditModalOpen(false);
      setPhotoModalOpen(false);
      showAlert('Profile Updated', 'Your faculty profile has been updated.', 'success');
    },
    onError: (err) => {
      showAlert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update profile.',
        'error'
      );
    },
  });

  const revokeSessionMutation = useMutation({
    mutationFn: (id: string) => authService.revokeSession(id),
    onSuccess: () => void refetchSessions(),
  });

  const openEditModal = () => {
    setNameInput(activeUser?.name || '');
    setPhoneInput(activeUser?.phone || '');
    setDesignationInput(teacherProf?.designation || '');
    setQualificationInput(teacherProf?.qualification || '');
    setBloodGroupInput(profile?.teacherProfile?.bloodGroup || '');
    setGenderInput(profile?.teacherProfile?.gender || undefined);
    const rawShift = String(teacherProf?.shift || activeShift || 'FIRST_SHIFT');
    setShiftInput(rawShift.includes('SECOND') ? 'SECOND_SHIFT' : 'FIRST_SHIFT');
    setDobInput((profile?.teacherProfile?.dateOfBirth || '').split('T')[0]);
    setDojInput((profile?.teacherProfile?.dateOfJoining || '').split('T')[0]);
    setBioInput(teacherProf?.bio || '');
    setEditModalOpen(true);
  };

  const handleSaveProfile = () => {
    if (!nameInput.trim()) {
      showAlert('Validation Error', 'Name cannot be empty.', 'error');
      return;
    }

    setActiveShift(shiftInput);
    const payload: UpdateUserProfilePayload = {
      name: nameInput.trim(),
      phone: phoneInput.trim() || null,
      teacherProfile: {
        shift: shiftInput,
        ...(designationInput.trim() ? { designation: designationInput.trim() } : {}),
        ...(qualificationInput.trim() ? { qualification: qualificationInput.trim() } : {}),
        ...(bloodGroupInput.trim() ? { bloodGroup: bloodGroupInput.trim() } : {}),
        ...(genderInput ? { gender: genderInput } : {}),
        ...(dobInput.trim() ? { dateOfBirth: dobInput.trim() } : {}),
        ...(dojInput.trim() ? { dateOfJoining: dojInput.trim() } : {}),
        ...(bioInput.trim() ? { bio: bioInput.trim() } : {}),
      },
    };
    updateProfileMutation.mutate(payload);
  };

  const handleShiftChange = (nextShift: ShiftType) => {
    setActiveShift(nextShift);
    updateProfileMutation.mutate({
      teacherProfile: { shift: nextShift },
    });
  };

  const handlePickAndUploadAvatar = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert(
        'Permission Required',
        'Please allow photo library access to update your profile photo.',
        'info'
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
      showAlert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Unable to upload profile picture.',
        'error'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = () => {
    setPhotoModalOpen(false);
    updateProfileMutation.mutate({ avatarUrl: null });
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    if (Platform.OS !== 'web') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
    }
    router.replace('/(auth)/login');
  };

  const instituteName = teacherProf?.institute?.name || currentInstitute.name;
  const instituteCode = teacherProf?.institute?.code || currentInstitute.code;
  const departmentName = teacherProf?.department?.name || 'Department';

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 10,
          paddingBottom: 110,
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
            {/* Faculty ID Hero Card */}
            <View
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 22,
                padding: 20,
                marginBottom: 16,
                shadowColor: '#0a4b32',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.18,
                shadowRadius: 12,
                elevation: 4,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '800', color: '#fde68a', flex: 1 }}>
                  {instituteName}
                </Text>
                <View
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.16)',
                    paddingHorizontal: 9,
                    paddingVertical: 4,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#ffffff' }}>
                    {profile?.teacherProfile?.approvalStatus || 'FACULTY'}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', marginTop: 18, alignItems: 'center', gap: 14 }}>
                <TouchableOpacity
                  onPress={() => setPhotoModalOpen(true)}
                  activeOpacity={0.85}
                  style={{ position: 'relative' }}
                >
                  <View
                    style={{
                      width: 68,
                      height: 68,
                      borderRadius: 34,
                      backgroundColor: '#ffffff',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      borderWidth: 2,
                      borderColor: '#a7f3d0',
                    }}
                  >
                    {avatarUrl ? (
                      <Image
                        source={{ uri: avatarUrl }}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <GraduationCap size={34} color="#0a4b32" />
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
                      backgroundColor: '#fde68a',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 2,
                      borderColor: '#0a4b32',
                    }}
                  >
                    <Camera size={12} color="#0a4b32" />
                  </View>
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 19, fontWeight: '900', color: '#ffffff' }}>
                    {activeUser?.name || 'Faculty Member'}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#a7f3d0', marginTop: 2 }}>
                    {teacherProf?.designation || 'Instructor'}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#e2e8f0', marginTop: 2 }}>
                    {departmentName} • Code: {instituteCode}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: 'rgba(255,255,255,0.14)',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 11.5, color: '#d1fae5' }}>
                  Shift:{' '}
                  <Text style={{ fontWeight: '800', color: '#ffffff' }}>
                    {String(teacherProf?.shift || activeShift).includes('SECOND')
                      ? '2nd Shift (Day)'
                      : '1st Shift (Morning)'}
                  </Text>
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <ShieldCheck size={13} color="#6ee7b7" />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>
                    Verified Faculty
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={openEditModal}
                activeOpacity={0.85}
                style={{
                  marginTop: 14,
                  backgroundColor: 'rgba(255,255,255,0.16)',
                  borderRadius: 12,
                  paddingVertical: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Edit3 size={14} color="#ffffff" />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                  Edit Faculty Profile
                </Text>
              </TouchableOpacity>
            </View>

            {/* Faculty Information */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 16,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 12,
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#0f1f17' }}>
                Personal & Academic Details
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Mail size={16} color="#0a4b32" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#5a6b62' }}>EMAIL</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {activeUser?.email || '—'}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Phone size={16} color="#0a4b32" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#5a6b62' }}>PHONE</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {activeUser?.phone || 'Not provided'}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Award size={16} color="#0a4b32" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#5a6b62' }}>
                    QUALIFICATION
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {teacherProf?.qualification || 'Not specified'}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Droplets size={16} color="#0a4b32" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#5a6b62' }}>
                    BLOOD GROUP & GENDER
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {profile?.teacherProfile?.bloodGroup || '—'} •{' '}
                    {profile?.teacherProfile?.gender || '—'}
                  </Text>
                </View>
              </View>

              {(profile?.teacherProfile?.dateOfBirth || profile?.teacherProfile?.dateOfJoining) && (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1, backgroundColor: '#f8faf9', borderRadius: 10, padding: 9 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      DATE OF BIRTH
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0f1f17', marginTop: 2 }}>
                      {profile?.teacherProfile?.dateOfBirth
                        ? profile.teacherProfile.dateOfBirth.split('T')[0]
                        : '—'}
                    </Text>
                  </View>
                  <View style={{ flex: 1, backgroundColor: '#f8faf9', borderRadius: 10, padding: 9 }}>
                    <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      JOINED ON
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0f1f17', marginTop: 2 }}>
                      {profile?.teacherProfile?.dateOfJoining
                        ? profile.teacherProfile.dateOfJoining.split('T')[0]
                        : '—'}
                    </Text>
                  </View>
                </View>
              )}

              {!!teacherProf?.bio && (
                <View
                  style={{
                    backgroundColor: '#f8faf9',
                    borderRadius: 12,
                    padding: 11,
                    borderLeftWidth: 3,
                    borderLeftColor: '#0a4b32',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32' }}>BIO</Text>
                  <Text style={{ fontSize: 12.5, color: '#334155', marginTop: 2, lineHeight: 18 }}>
                    {teacherProf.bio}
                  </Text>
                </View>
              )}
            </View>

            {/* Preferences & Security */}
            <View
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 16,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 14,
              }}
            >
              <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#0f1f17' }}>
                Settings & Security
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Fingerprint size={18} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0f1f17' }}>
                      Biometric Unlock
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      Use fingerprint or Face ID for quick sign-in
                    </Text>
                  </View>
                </View>
                <Switch
                  value={biometricEnabled}
                  onValueChange={setBiometricEnabled}
                  trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
                  thumbColor="#ffffff"
                />
              </View>

              <TouchableOpacity
                onPress={() => setShowInstituteModal(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: '#f1f5f3',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <Building2 size={18} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0f1f17' }}>
                      Institute
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 11.5, color: '#5a6b62' }}>
                      {instituteName}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={17} color="#94a3b8" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSessionsModalOpen(true)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: '#f1f5f3',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <ShieldCheck size={18} color="#0a4b32" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#0f1f17' }}>
                      Active Sessions
                    </Text>
                    <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                      Manage signed-in devices
                    </Text>
                  </View>
                </View>
                <ChevronRight size={17} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            {/* Sign Out */}
            <TouchableOpacity
              onPress={() => setShowLogoutModal(true)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#fff1f2',
                paddingVertical: 14,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#fecdd3',
                gap: 8,
              }}
            >
              <LogOut size={18} color="#be123c" />
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#be123c' }}>
                Sign Out Faculty Account
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <ProfilePhotoModal
        visible={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        avatarUrl={avatarUrl}
        uploadingAvatar={uploadingAvatar}
        isUpdating={updateProfileMutation.isPending}
        onPickAndUpload={() => void handlePickAndUploadAvatar()}
        onRemoveAvatar={handleRemoveAvatar}
      />

      <EditProfileModal
        visible={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        nameInput={nameInput}
        setNameInput={setNameInput}
        phoneInput={phoneInput}
        setPhoneInput={setPhoneInput}
        designationInput={designationInput}
        setDesignationInput={setDesignationInput}
        bloodGroupInput={bloodGroupInput}
        setBloodGroupInput={setBloodGroupInput}
        qualificationInput={qualificationInput}
        setQualificationInput={setQualificationInput}
        shiftInput={shiftInput}
        setShiftInput={setShiftInput}
        genderInput={genderInput}
        setGenderInput={setGenderInput}
        dobInput={dobInput}
        setDobInput={setDobInput}
        dojInput={dojInput}
        setDojInput={setDojInput}
        bioInput={bioInput}
        setBioInput={setBioInput}
        isSaving={updateProfileMutation.isPending}
        onSave={handleSaveProfile}
      />

      <ActiveSessionsModal
        visible={sessionsModalOpen}
        onClose={() => setSessionsModalOpen(false)}
        loadingSessions={loadingSessions}
        sessions={sessions}
        onRevoke={(id) => revokeSessionMutation.mutate(id)}
      />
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

      <CustomAlertModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        variant={alertModal.variant}
        buttonText="OK"
        onClose={() => setAlertModal((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
}
