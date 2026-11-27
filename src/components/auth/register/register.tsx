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
import { authService } from '@/services/authService';
import { commonService } from '@/services/commonService';
import { secureStorage } from '@/services/secureStorage';
import { useAuthStore } from '@/store/authStore';
import { GenderType, ShiftType } from '@/types';
import { CustomAlertModal, formatAuthErrorMessage } from '@/components/common/CustomAlertModal';
import { RegisterStep1 } from '@/components/auth/register/step1';
import { RegisterStep2 } from '@/components/auth/register/step2';
import { RegisterStep3 } from '@/components/auth/register/step3';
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

          {step === 1 && (
            <RegisterStep1
              role={role}
              setRole={setRole}
              name={name}
              setName={setName}
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              phone={phone}
              setPhone={setPhone}
              gender={gender}
              onOpenGenderPicker={() => setPickerModal('gender')}
              onNext={handleNextFromStep1}
            />
          )}

          {step === 2 && (
            <RegisterStep2
              instituteId={instituteId}
              selectedInstitute={selectedInstitute}
              selectedDepartment={selectedDepartment}
              loadingDepts={loadingDepts}
              shift={shift}
              setShift={setShift}
              onOpenInstitutePicker={() => setPickerModal('institute')}
              onOpenDepartmentPicker={() => {
                if (!instituteId) {
                  showPopup('Select Institute First', 'Please select an academic institute above.');
                  return;
                }
                setPickerModal('department');
              }}
              onBack={() => setStep(1)}
              onNext={handleNextFromStep2}
            />
          )}

          {step === 3 && (
            <RegisterStep3
              role={role}
              name={name}
              shift={shift}
              rollNo={rollNo}
              setRollNo={setRollNo}
              registrationNo={registrationNo}
              setRegistrationNo={setRegistrationNo}
              semester={semester}
              onOpenSemesterPicker={() => setPickerModal('semester')}
              session={session}
              setSession={setSession}
              designation={designation}
              setDesignation={setDesignation}
              qualification={qualification}
              setQualification={setQualification}
              loading={loading}
              onBack={() => setStep(2)}
              onSubmit={handleSubmit}
            />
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
