import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { authService } from '../../services/authService';
import { commonService } from '../../services/commonService';
import { secureStorage } from '../../services/secureStorage';
import { useAuthStore } from '../../store/authStore';
import { GenderType, ShiftType } from '../../types';
import { CustomAlertModal, formatAuthErrorMessage } from '../../components/ui/CustomAlertModal';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  RotateCcw,
  User,
  UserPlus,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

type RoleOption = 'student' | 'teacher';

const GENDERS: Array<{ label: string; value: GenderType }> = [
  { label: 'Male', value: 'MALE' },
  { label: 'Female', value: 'FEMALE' },
  { label: 'Other', value: 'OTHER' },
];

const SEMESTERS = [
  { label: 'Semester 1 (1st)', value: 1 },
  { label: 'Semester 2 (2nd)', value: 2 },
  { label: 'Semester 3 (3rd)', value: 3 },
  { label: 'Semester 4 (4th)', value: 4 },
  { label: 'Semester 5 (5th)', value: 5 },
  { label: 'Semester 6 (6th)', value: 6 },
  { label: 'Semester 7 (7th)', value: 7 },
  { label: 'Semester 8 (8th)', value: 8 },
];

export default function RegisterScreen() {
  const { availableInstitutes } = useAuthStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<RoleOption>('student');

  // Step 1
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<GenderType>('MALE');

  // Step 2
  const [instituteId, setInstituteId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [shift, setShift] = useState<ShiftType>('FIRST_SHIFT');

  // Step 3 - Student
  const [rollNo, setRollNo] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [semester, setSemester] = useState<number>(4);
  const [session, setSession] = useState('2022-2023');

  // Step 3 - Teacher
  const [designation, setDesignation] = useState('Senior Instructor');
  const [qualification, setQualification] = useState('');

  // Pickers & Modals
  const [pickerModal, setPickerModal] = useState<
    null | 'gender' | 'institute' | 'department' | 'semester'
  >(null);
  const [loading, setLoading] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const { data: remoteInstitutes } = useQuery({
    queryKey: ['public-institutes'],
    queryFn: () => commonService.getInstitutes(),
  });

  const institutesList =
    remoteInstitutes && remoteInstitutes.length > 0 ? remoteInstitutes : availableInstitutes;
  const selectedInstitute = institutesList.find((i) => i.id === instituteId);

  const { data: remoteDepartments, isLoading: loadingDepts } = useQuery({
    queryKey: ['public-departments', instituteId],
    queryFn: () => commonService.getDepartments(instituteId),
    enabled: !!instituteId,
  });

  const departmentsList =
    remoteDepartments && remoteDepartments.length > 0
      ? remoteDepartments
      : selectedInstitute?.departments || [];
  const selectedDepartment = departmentsList.find((d) => d.id === departmentId);

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, onDone });
  };

  const handleReset = () => {
    setStep(1);
    setName('');
    setEmail('');
    setPassword('');
    setPhone('');
    setGender('MALE');
    setInstituteId('');
    setDepartmentId('');
    setShift('FIRST_SHIFT');
    setRollNo('');
    setRegistrationNo('');
    setSemester(4);
    setSession('2022-2023');
    setDesignation('Senior Instructor');
    setQualification('');
  };

  const handleNextFromStep1 = () => {
    if (!name.trim()) {
      showPopup('Full Name Required', 'Please enter your full name to continue.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      showPopup('Valid Email Required', 'Please enter a valid institutional or personal email.');
      return;
    }
    if (password.trim().length < 8) {
      showPopup('Weak Password', 'Password must be at least 8 characters long.');
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    if (!instituteId) {
      showPopup('Institute Required', 'Please select your academic institute.');
      return;
    }
    if (!departmentId) {
      showPopup('Department Required', 'Please select your department or program.');
      return;
    }
    setStep(3);
  };

  const handleSubmit = async () => {
    if (role === 'student' && !rollNo.trim()) {
      showPopup('Roll Number Required', 'Please enter your BTEB Roll Number.');
      return;
    }
    if (role === 'teacher' && !designation.trim()) {
      showPopup('Designation Required', 'Please enter your faculty designation.');
      return;
    }

    setLoading(true);
    try {
      if (role === 'student') {
        const res = await authService.registerStudent({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          phone: phone.trim() || undefined,
          instituteId,
          departmentId,
          rollNo: rollNo.trim(),
          registrationNo: registrationNo.trim() || undefined,
          semester,
          shift,
          session: session.trim() || undefined,
          gender,
        });
        await secureStorage.setItem('edunova_registered_at', String(Date.now()));
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showPopup(
          'Registration Complete',
          res.message || 'Verification PIN sent to your email. Please verify to activate your account.',
          'success',
          () =>
            router.replace({
              pathname: '/(auth)/verify-email',
              params: { email: email.trim().toLowerCase() },
            })
        );
      } else {
        const res = await authService.registerTeacher({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          phone: phone.trim() || undefined,
          instituteId,
          departmentId,
          shift,
          designation: designation.trim(),
          qualification: qualification.trim() || undefined,
          gender,
        });
        await secureStorage.setItem('edunova_registered_at', String(Date.now()));
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showPopup(
          'Faculty Registration Submitted',
          res.message || 'Verification PIN sent to your email. Please verify your email address.',
          'success',
          () =>
            router.replace({
              pathname: '/(auth)/verify-email',
              params: { email: email.trim().toLowerCase() },
            })
        );
      }
    } catch (err: unknown) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const formatted = formatAuthErrorMessage(err);
      showPopup(formatted.title === 'Sign In Failed' ? 'Registration Failed' : formatted.title, formatted.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            width: '91%',
            maxWidth: 440,
            alignSelf: 'center',
            paddingTop: 8,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View>
          {/* Top Bar */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 10,
            }}
          >
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(auth)/welcome');
                }
              }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}
            >
              <ArrowLeft size={16} color="#5a6b62" />
              <Text style={{ fontSize: 13, fontWeight: '600', color: '#5a6b62', marginLeft: 5 }}>
                Back
              </Text>
            </TouchableOpacity>

            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 9,
                  backgroundColor: '#0a4b32',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 7,
                }}
              >
                <GraduationCap size={17} color="#ffffff" />
              </View>
              <Text style={{ fontSize: 17, fontWeight: '900', color: '#0f1f17' }}>
                bd<Text style={{ color: '#0a4b32' }}>EduNova</Text>
              </Text>
            </View>
          </View>

          {/* Header */}
          <View style={{ alignItems: 'center', marginBottom: 10 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: '900',
                color: '#0f1f17',
                textAlign: 'center',
                letterSpacing: -0.4,
              }}
            >
              Create Digital Campus Account
            </Text>
            <Text
              style={{
                fontSize: 11.5,
                color: '#5a6b62',
                textAlign: 'center',
                marginTop: 3,
                lineHeight: 16,
                paddingHorizontal: 10,
              }}
            >
              Choose your role as Student or Teacher and enter verified academic credentials.
            </Text>
          </View>

          {/* 3-Step Progress Stepper */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#ffffff',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              paddingHorizontal: 12,
              paddingVertical: 7,
              marginBottom: 12,
            }}
          >
            {[1, 2, 3].map((num, idx) => {
              const isCompleted = step > num;
              const isActive = step === num;
              return (
                <React.Fragment key={num}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: isCompleted || isActive ? '#0a4b32' : '#f1f5f9',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {isCompleted ? (
                      <Check size={14} color="#ffffff" />
                    ) : (
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: isActive ? '#ffffff' : '#5a6b62',
                        }}
                      >
                        {num}
                      </Text>
                    )}
                  </View>
                  {idx < 2 && (
                    <View
                      style={{
                        flex: 1,
                        height: 2,
                        backgroundColor: step > num ? '#0a4b32' : '#e2e8e4',
                        marginHorizontal: 8,
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}

            <TouchableOpacity
              onPress={handleReset}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={{ marginLeft: 12, padding: 2 }}
            >
              <RotateCcw size={15} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          {/* ================= STEP 1 ================= */}
          {step === 1 && (
            <View>
              {/* Role Cards */}
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                <TouchableOpacity
                  onPress={() => setRole('student')}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 10,
                    borderRadius: 12,
                    borderWidth: role === 'student' ? 1.5 : 1,
                    borderColor: role === 'student' ? '#0a4b32' : '#dce3df',
                    backgroundColor: role === 'student' ? '#f0f7f3' : '#ffffff',
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      backgroundColor: role === 'student' ? '#0a4b32' : '#f4f6f5',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 8,
                    }}
                  >
                    <GraduationCap
                      size={16}
                      color={role === 'student' ? '#ffffff' : '#5a6b62'}
                    />
                  </View>
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                      Student
                    </Text>
                    <Text style={{ fontSize: 10, color: '#5a6b62' }}>Enrollment</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setRole('teacher')}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 10,
                    borderRadius: 12,
                    borderWidth: role === 'teacher' ? 1.5 : 1,
                    borderColor: role === 'teacher' ? '#0a4b32' : '#dce3df',
                    backgroundColor: role === 'teacher' ? '#f0f7f3' : '#ffffff',
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      backgroundColor: role === 'teacher' ? '#0a4b32' : '#f4f6f5',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 8,
                    }}
                  >
                    <Briefcase
                      size={16}
                      color={role === 'teacher' ? '#ffffff' : '#5a6b62'}
                    />
                  </View>
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                      Teacher
                    </Text>
                    <Text style={{ fontSize: 10, color: '#5a6b62' }}>Faculty</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Full Name */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                Full Name *
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 11,
                  height: 42,
                  marginBottom: 10,
                }}
              >
                <User size={15} color="#5a6b62" />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Enter your full name"
                  placeholderTextColor="#94a3b8"
                  style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                />
              </View>

              {/* Email Address */}
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                Email Address *
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 11,
                  height: 42,
                  marginBottom: 10,
                }}
              >
                <Mail size={15} color="#5a6b62" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="e.g. user@kigpi.gov.bd"
                  placeholderTextColor="#94a3b8"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                />
              </View>

              {/* Password */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 4,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17' }}>
                  Password *
                </Text>
                <Text style={{ fontSize: 10.5, color: '#5a6b62' }}>Min 8 chars</Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 11,
                  height: 42,
                  marginBottom: 10,
                }}
              >
                <Lock size={15} color="#5a6b62" />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••••••"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry={!showPassword}
                  style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                  {showPassword ? (
                    <EyeOff size={15} color="#5a6b62" />
                  ) : (
                    <Eye size={15} color="#5a6b62" />
                  )}
                </TouchableOpacity>
              </View>

              {/* Phone & Gender */}
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                <View style={{ flex: 1.2 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                    Phone
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      paddingHorizontal: 10,
                      height: 42,
                    }}
                  >
                    <Phone size={14} color="#5a6b62" />
                    <TextInput
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="+88017..."
                      placeholderTextColor="#94a3b8"
                      keyboardType="phone-pad"
                      style={{ flex: 1, marginLeft: 6, fontSize: 12.5, color: '#0f1f17' }}
                    />
                  </View>
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                    Gender
                  </Text>
                  <TouchableOpacity
                    onPress={() => setPickerModal('gender')}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      borderRadius: 11,
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      paddingHorizontal: 11,
                      height: 42,
                    }}
                  >
                    <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600' }}>
                      {GENDERS.find((g) => g.value === gender)?.label}
                    </Text>
                    <ChevronDown size={14} color="#5a6b62" />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleNextFromStep1}
                activeOpacity={0.85}
                style={{
                  backgroundColor: '#0a4b32',
                  borderRadius: 11,
                  height: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 8 }}>
                  Continue to Campus Details
                </Text>
                <ArrowRight size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}

          {/* ================= STEP 2 ================= */}
          {step === 2 && (
            <View>
              {/* Academic Institute */}
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
                Academic Institute *
              </Text>
              <TouchableOpacity
                onPress={() => setPickerModal('institute')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 12,
                  height: 48,
                  marginBottom: 14,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
                  <Building2 size={16} color="#5a6b62" />
                  <Text
                    numberOfLines={1}
                    style={{
                      marginLeft: 9,
                      fontSize: 13,
                      color: selectedInstitute ? '#0f1f17' : '#94a3b8',
                      fontWeight: selectedInstitute ? '600' : '400',
                    }}
                  >
                    {selectedInstitute
                      ? selectedInstitute.name
                      : '-- Select an Academic Institute * --'}
                  </Text>
                </View>
                <ChevronDown size={16} color="#5a6b62" />
              </TouchableOpacity>

              {/* Department / Program */}
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
                Department / Program *
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (!instituteId) {
                    showPopup('Select Institute First', 'Please select an academic institute above.');
                    return;
                  }
                  setPickerModal('department');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  backgroundColor: !instituteId ? '#f8fafc' : '#ffffff',
                  paddingHorizontal: 12,
                  height: 48,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
                  <GraduationCap size={16} color="#5a6b62" />
                  <Text
                    numberOfLines={1}
                    style={{
                      marginLeft: 9,
                      fontSize: 13,
                      color: selectedDepartment ? '#0f1f17' : '#94a3b8',
                      fontWeight: selectedDepartment ? '600' : '400',
                    }}
                  >
                    {loadingDepts
                      ? 'Loading departments...'
                      : selectedDepartment
                      ? `${selectedDepartment.name} (${selectedDepartment.code})`
                      : instituteId
                      ? '-- Select Department / Program --'
                      : '-- Please select an institute first --'}
                  </Text>
                </View>
                <ChevronDown size={16} color="#5a6b62" />
              </TouchableOpacity>
              <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 5, marginBottom: 16 }}>
                Select an academic institute above to load its offered departments.
              </Text>

              {/* Academic Shift */}
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 8 }}>
                Academic Shift *
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
                <TouchableOpacity
                  onPress={() => setShift('FIRST_SHIFT')}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 14,
                    borderWidth: shift === 'FIRST_SHIFT' ? 1.5 : 1,
                    borderColor: shift === 'FIRST_SHIFT' ? '#0a4b32' : '#dce3df',
                    backgroundColor: shift === 'FIRST_SHIFT' ? '#f0f7f3' : '#ffffff',
                  }}
                >
                  <Clock
                    size={16}
                    color={shift === 'FIRST_SHIFT' ? '#0a4b32' : '#5a6b62'}
                    style={{ marginRight: 8 }}
                  />
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                      First Shift
                    </Text>
                    <Text style={{ fontSize: 10, color: '#5a6b62' }}>Morning Schedule</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShift('SECOND_SHIFT')}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: 12,
                    borderRadius: 14,
                    borderWidth: shift === 'SECOND_SHIFT' ? 1.5 : 1,
                    borderColor: shift === 'SECOND_SHIFT' ? '#0a4b32' : '#dce3df',
                    backgroundColor: shift === 'SECOND_SHIFT' ? '#f0f7f3' : '#ffffff',
                  }}
                >
                  <Clock
                    size={16}
                    color={shift === 'SECOND_SHIFT' ? '#0a4b32' : '#5a6b62'}
                    style={{ marginRight: 8 }}
                  />
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                      Second Shift
                    </Text>
                    <Text style={{ fontSize: 10, color: '#5a6b62' }}>Afternoon Schedule</Text>
                  </View>
                </TouchableOpacity>
              </View>

              {/* Step 2 Buttons */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setStep(1)}
                  style={{
                    flex: 0.9,
                    borderRadius: 12,
                    height: 48,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ArrowLeft size={15} color="#0f1f17" />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginLeft: 5 }}>
                    Back
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNextFromStep2}
                  style={{
                    flex: 1.6,
                    backgroundColor: '#0a4b32',
                    borderRadius: 12,
                    height: 48,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 6 }}>
                    Continue to Profile
                  </Text>
                  <ArrowRight size={15} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* ================= STEP 3 ================= */}
          {step === 3 && (
            <View>
              <View
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  marginBottom: 14,
                }}
              >
                {role === 'student' ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                          Roll Number *
                        </Text>
                        <TextInput
                          value={rollNo}
                          onChangeText={setRollNo}
                          placeholder="e.g. 619820"
                          placeholderTextColor="#94a3b8"
                          keyboardType="number-pad"
                          style={{
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            paddingHorizontal: 10,
                            height: 42,
                            fontSize: 13,
                            color: '#0f1f17',
                          }}
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                          Registration No
                        </Text>
                        <TextInput
                          value={registrationNo}
                          onChangeText={setRegistrationNo}
                          placeholder="e.g. 1502123456"
                          placeholderTextColor="#94a3b8"
                          keyboardType="number-pad"
                          style={{
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            paddingHorizontal: 10,
                            height: 42,
                            fontSize: 13,
                            color: '#0f1f17',
                          }}
                        />
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                          Semester *
                        </Text>
                        <TouchableOpacity
                          onPress={() => setPickerModal('semester')}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            paddingHorizontal: 10,
                            height: 42,
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '600', color: '#0f1f17' }}>
                            {SEMESTERS.find((s) => s.value === semester)?.label}
                          </Text>
                          <ChevronDown size={14} color="#5a6b62" />
                        </TouchableOpacity>
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                          Academic Session
                        </Text>
                        <TextInput
                          value={session}
                          onChangeText={setSession}
                          placeholder="e.g. 2022-2023"
                          placeholderTextColor="#94a3b8"
                          style={{
                            borderRadius: 10,
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            paddingHorizontal: 10,
                            height: 42,
                            fontSize: 13,
                            color: '#0f1f17',
                          }}
                        />
                      </View>
                    </View>
                  </>
                ) : (
                  <>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                      Designation *
                    </Text>
                    <TextInput
                      value={designation}
                      onChangeText={setDesignation}
                      placeholder="e.g. Senior Instructor"
                      placeholderTextColor="#94a3b8"
                      style={{
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 12,
                        height: 44,
                        fontSize: 13,
                        color: '#0f1f17',
                        marginBottom: 12,
                      }}
                    />

                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                      Academic Qualification
                    </Text>
                    <TextInput
                      value={qualification}
                      onChangeText={setQualification}
                      placeholder="e.g. B.Sc. in Computer Science & Engineering"
                      placeholderTextColor="#94a3b8"
                      style={{
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 12,
                        height: 44,
                        fontSize: 13,
                        color: '#0f1f17',
                      }}
                    />
                  </>
                )}
              </View>

              {/* Summary Strip */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#f8fafc',
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 18,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <FileText size={14} color="#0a4b32" />
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginLeft: 6 }}
                  >
                    {name.trim()} • {role}
                  </Text>
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>{shift}</Text>
              </View>

              {/* Step 3 Buttons */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setStep(2)}
                  style={{
                    flex: 0.85,
                    borderRadius: 12,
                    height: 48,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ArrowLeft size={15} color="#0f1f17" />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginLeft: 5 }}>
                    Back
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={loading}
                  style={{
                    flex: 1.7,
                    backgroundColor: '#0a4b32',
                    borderRadius: 12,
                    height: 48,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <UserPlus size={16} color="#ffffff" style={{ marginRight: 7 }} />
                      <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>
                        Complete Registration
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

            {/* Footer Sign In */}
            <View style={{ alignItems: 'center', marginTop: 14 }}>
              <Text style={{ fontSize: 13, color: '#5a6b62' }}>
                Already have an active account?{' '}
                <Text
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ fontWeight: '800', color: '#0a4b32' }}
                >
                  Sign In to Portal
                </Text>
              </Text>
            </View>
          </View>

          {/* Bottom Legal Footer (at bottom normally, scrolls with page when keyboard opens) */}
          <View
            style={{
              paddingVertical: 12,
              marginTop: 16,
              borderTopWidth: 1,
              borderTopColor: '#f1f5f9',
            }}
          >
            <Text
              style={{
                fontSize: 11,
                color: '#94a3b8',
                textAlign: 'center',
                lineHeight: 16,
              }}
            >
              Authorized access only for verified students, faculty &amp; administrators of
              Kishoreganj Government Polytechnic Institute (KIGPI).
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Dropdown Picker Modal */}
      <Modal
        visible={pickerModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal(null)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setPickerModal(null)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            paddingHorizontal: 20,
          }}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 16,
              maxHeight: '70%',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17', marginBottom: 12 }}>
              {pickerModal === 'gender'
                ? 'Select Gender'
                : pickerModal === 'institute'
                ? 'Select Academic Institute'
                : pickerModal === 'department'
                ? 'Select Department / Program'
                : 'Select Semester'}
            </Text>
            <ScrollView>
              {pickerModal === 'gender' &&
                GENDERS.map((g) => (
                  <TouchableOpacity
                    key={g.value}
                    onPress={() => {
                      setGender(g.value);
                      setPickerModal(null);
                    }}
                    style={{
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: '#f1f5f9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f1f17' }}>
                      {g.label}
                    </Text>
                    {gender === g.value && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                ))}

              {pickerModal === 'institute' &&
                institutesList.map((inst) => (
                  <TouchableOpacity
                    key={inst.id}
                    onPress={() => {
                      setInstituteId(inst.id);
                      setDepartmentId('');
                      setPickerModal(null);
                    }}
                    style={{
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: '#f1f5f9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                        {inst.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62' }}>Code: {inst.code}</Text>
                    </View>
                    {instituteId === inst.id && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                ))}

              {pickerModal === 'department' &&
                departmentsList.map((dept) => (
                  <TouchableOpacity
                    key={dept.id}
                    onPress={() => {
                      setDepartmentId(dept.id);
                      setPickerModal(null);
                    }}
                    style={{
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: '#f1f5f9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                        {dept.name}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62' }}>{dept.code}</Text>
                    </View>
                    {departmentId === dept.id && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                ))}

              {pickerModal === 'semester' &&
                SEMESTERS.map((sem) => (
                  <TouchableOpacity
                    key={sem.value}
                    onPress={() => {
                      setSemester(sem.value);
                      setPickerModal(null);
                    }}
                    style={{
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: '#f1f5f9',
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: '#0f1f17' }}>
                      {sem.label}
                    </Text>
                    {semester === sem.value && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom Alert Popup */}
      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        hideButton={alertState.variant === 'success'}
        autoCloseMs={alertState.variant === 'success' ? 1500 : undefined}
        buttonText="OK, Got It"
        onClose={() => {
          const cb = alertState.onDone;
          if (cb) {
            cb();
            setTimeout(() => {
              setAlertState((prev) => ({ ...prev, visible: false, onDone: undefined }));
            }, 150);
          } else {
            setAlertState((prev) => ({ ...prev, visible: false, onDone: undefined }));
          }
        }}
      />
    </SafeAreaView>
  );
}
