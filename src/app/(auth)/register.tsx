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
// step 1/5
