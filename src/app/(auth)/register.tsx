import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Briefcase,
  Lock,
  Mail,
  User,
  Phone,
  Eye,
  EyeOff,
  Building2,
  Check,
  RotateCcw,
  AlertCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function RegisterScreen() {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [role, setRole] = useState<'student' | 'teacher'>('student');

  // Step 1: Account
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: Campus & Shift
  const [selectedDeptCode, setSelectedDeptCode] = useState('CST');
  const [shift, setShift] = useState<'FIRST_SHIFT' | 'SECOND_SHIFT'>('FIRST_SHIFT');

  // Step 3: Academic / Professional Details
  const [rollNo, setRollNo] = useState('');
  const [registrationNo, setRegNo] = useState('');
  const [semester, setSemester] = useState('4');
  const [session, setSession] = useState('2023-2024');

  const [designation, setDesignation] = useState('Senior Instructor');
  const [qualification, setQualification] = useState('B.Sc. in Engineering');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { currentInstitute } = useAuthStore();

  const handleNext = () => {
    setErrorMsg(null);

    if (currentStep === 1) {
      if (!name.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setErrorMsg('Please enter a valid email address.');
        return;
      }
      if (!password || password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handlePrev = () => {
    setErrorMsg(null);
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3);
    } else {
      router.back();
    }
  };

  const handleRegister = async () => {
    setErrorMsg(null);

    if (role === 'student') {
      if (!rollNo.trim()) {
        setErrorMsg('Student Roll Number is required.');
        return;
      }
    }

    setLoading(true);
    try {
      const activeDept =
        currentInstitute.departments.find((d) => d.code === selectedDeptCode) || currentInstitute.departments[0];
      const deptId = activeDept?.id || 'cst-dept-001';

      if (role === 'student') {
        const res = await authService.registerStudent({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          phone: phone.trim() || undefined,
          instituteId: currentInstitute.id,
          departmentId: deptId,
          rollNo: rollNo.trim(),
          registrationNo: registrationNo.trim() || undefined,
          semester: Number(semester) || 1,
          shift,
          session: session.trim() || undefined,
        });

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Registration Successful',
          res.message || 'Your student account has been registered. You can now sign in.',
          [{ text: 'Sign In', onPress: () => router.replace('/(auth)/login') }]
        );
      } else {
        const res = await authService.registerTeacher({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password: password.trim(),
          phone: phone.trim() || undefined,
          instituteId: currentInstitute.id,
          departmentId: deptId,
          shift,
          designation: designation.trim() || undefined,
          qualification: qualification.trim() || undefined,
        });

        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Teacher Registration Submitted',
          res.message || 'Your teacher profile has been registered.',
          [{ text: 'Sign In', onPress: () => router.replace('/(auth)/login') }]
        );
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Registration failed. Please check your data.';
      setErrorMsg(msg);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#fcfdfc', justifyContent: 'center' }}
    >
      <View style={{ paddingHorizontal: 22 }}>
        {/* Top Navigation Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <TouchableOpacity
            onPress={handlePrev}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#ffffff',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <ArrowLeft size={16} color="#0f1f17" />
          </TouchableOpacity>

          {/* Stepper Indicator matching edunova_frontend */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {[1, 2, 3].map((step) => {
              const isActive = step === currentStep;
              const isPast = step < currentStep;
              return (
                <View
                  key={step}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 14,
                    backgroundColor: isActive ? '#0a4b32' : isPast ? '#ecfdf5' : '#f1f5f9',
                    borderWidth: 1,
                    borderColor: isActive ? '#0a4b32' : isPast ? '#a7f3d0' : '#e2e8f0',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: isActive ? '#ffffff' : isPast ? '#0a4b32' : '#94a3b8',
                    }}
                  >
                    Step {step}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Header Title */}
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
            {currentStep === 1
              ? 'Personal & Security'
              : currentStep === 2
              ? 'Campus & Shift'
              : role === 'student'
              ? 'Academic Records'
              : 'Faculty Profile'}
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
            {currentInstitute.shortName} • Official Institutional Registration
          </Text>
        </View>

        {/* Error message */}
        {errorMsg && (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderWidth: 1,
              borderColor: '#fecaca',
              borderRadius: 8,
              padding: 8,
              marginBottom: 10,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <AlertCircle size={14} color="#dc2626" />
            <Text style={{ fontSize: 11, color: '#b91c1c', marginLeft: 6, flex: 1, fontWeight: '500' }}>
              {errorMsg}
            </Text>
          </View>
        )}

        {/* Step Card Container (Non-Scroll, compact layout) */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 18,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.04,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          {/* STEP 1: Personal & Security */}
          {currentStep === 1 && (
            <View>
              {/* Role Toggle */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#f0f7f3',
                  borderRadius: 10,
                  padding: 3,
                  marginBottom: 12,
                }}
              >
                <TouchableOpacity
                  onPress={() => setRole('student')}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 7,
                    borderRadius: 7,
                    backgroundColor: role === 'student' ? '#ffffff' : 'transparent',
                  }}
                >
                  <GraduationCap size={15} color={role === 'student' ? '#0a4b32' : '#5a6b62'} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: role === 'student' ? '#0a4b32' : '#5a6b62',
                      marginLeft: 5,
                    }}
                  >
                    Student
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setRole('teacher')}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 7,
                    borderRadius: 7,
                    backgroundColor: role === 'teacher' ? '#ffffff' : 'transparent',
                  }}
                >
                  <Briefcase size={15} color={role === 'teacher' ? '#0a4b32' : '#5a6b62'} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: role === 'teacher' ? '#0a4b32' : '#5a6b62',
                      marginLeft: 5,
                    }}
                  >
                    Teacher
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Name */}
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                  Full Name
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 40,
                  }}
                >
                  <User size={15} color="#5a6b62" />
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="e.g. Md. Salman Farsi"
                    placeholderTextColor="#94a3b8"
                    style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                  />
                </View>
              </View>

              {/* Email */}
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                  Official / Personal Email
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 40,
                  }}
                >
                  <Mail size={15} color="#5a6b62" />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="student@example.com"
                    placeholderTextColor="#94a3b8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                  />
                </View>
              </View>

              {/* Password with Eye Icon */}
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                  Password
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 40,
                  }}
                >
                  <Lock size={15} color="#5a6b62" />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor="#94a3b8"
                    secureTextEntry={!showPassword}
                    style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                    {showPassword ? <EyeOff size={16} color="#5a6b62" /> : <Eye size={16} color="#5a6b62" />}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Phone */}
              <View style={{ marginBottom: 14 }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                  Phone Number
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 40,
                  }}
                >
                  <Phone size={15} color="#5a6b62" />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="017XXXXXXXX"
                    placeholderTextColor="#94a3b8"
                    keyboardType="phone-pad"
                    style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleNext}
                activeOpacity={0.85}
                style={{
                  backgroundColor: '#0a4b32',
                  borderRadius: 10,
                  height: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginRight: 6 }}>
                  Next Step: Campus & Shift
                </Text>
                <ArrowRight size={15} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 2: Campus & Shift */}
          {currentStep === 2 && (
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
                Selected Institute
              </Text>
              <View
                style={{
                  backgroundColor: '#f8faf9',
                  padding: 10,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  marginBottom: 12,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                  {currentInstitute.name}
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>BTEB Code: {currentInstitute.code}</Text>
              </View>

              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
                Select Department
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                {(currentInstitute?.departments || []).map((dept) => {
                  const isSel = dept.code === selectedDeptCode;
                  return (
                    <TouchableOpacity
                      key={dept.code}
                      onPress={() => setSelectedDeptCode(dept.code)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 8,
                        backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                        borderWidth: 1,
                        borderColor: isSel ? '#0a4b32' : '#dce3df',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: isSel ? '#ffffff' : '#0f1f17',
                        }}
                      >
                        {dept.code}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
                Select Shift
              </Text>
              <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
                <TouchableOpacity
                  onPress={() => setShift('FIRST_SHIFT')}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: shift === 'FIRST_SHIFT' ? '#0a4b32' : '#dce3df',
                    backgroundColor: shift === 'FIRST_SHIFT' ? '#ecfdf5' : '#ffffff',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: shift === 'FIRST_SHIFT' ? '#0a4b32' : '#5a6b62',
                    }}
                  >
                    1st Shift (Morning)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setShift('SECOND_SHIFT')}
                  style={{
                    flex: 1,
                    paddingVertical: 10,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: shift === 'SECOND_SHIFT' ? '#0a4b32' : '#dce3df',
                    backgroundColor: shift === 'SECOND_SHIFT' ? '#ecfdf5' : '#ffffff',
                    alignItems: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: shift === 'SECOND_SHIFT' ? '#0a4b32' : '#5a6b62',
                    }}
                  >
                    2nd Shift (Day)
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={handleNext}
                activeOpacity={0.85}
                style={{
                  backgroundColor: '#0a4b32',
                  borderRadius: 10,
                  height: 44,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginRight: 6 }}>
                  Next Step: {role === 'student' ? 'Academic Details' : 'Faculty Details'}
                </Text>
                <ArrowRight size={15} color="#ffffff" />
              </TouchableOpacity>
            </View>
          )}

          {/* STEP 3: Student or Teacher Details */}
          {currentStep === 3 && (
            <View>
              {role === 'student' ? (
                <>
                  <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                        Roll Number
                      </Text>
                      <TextInput
                        value={rollNo}
                        onChangeText={setRollNo}
                        placeholder="e.g. 540401"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: '#dce3df',
                          paddingHorizontal: 10,
                          height: 40,
                          fontSize: 13,
                        }}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                        Semester
                      </Text>
                      <TextInput
                        value={semester}
                        onChangeText={setSemester}
                        placeholder="1 to 8"
                        placeholderTextColor="#94a3b8"
                        keyboardType="number-pad"
                        style={{
                          backgroundColor: '#ffffff',
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: '#dce3df',
                          paddingHorizontal: 10,
                          height: 40,
                          fontSize: 13,
                        }}
                      />
                    </View>
                  </View>

                  <View style={{ marginBottom: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                      Registration Number (Optional)
                    </Text>
                    <TextInput
                      value={registrationNo}
                      onChangeText={setRegNo}
                      placeholder="e.g. 1502123456"
                      placeholderTextColor="#94a3b8"
                      keyboardType="number-pad"
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        height: 40,
                        fontSize: 13,
                      }}
                    />
                  </View>

                  <View style={{ marginBottom: 14 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                      Session (e.g. 2023-2024)
                    </Text>
                    <TextInput
                      value={session}
                      onChangeText={setSession}
                      placeholder="YYYY-YYYY"
                      placeholderTextColor="#94a3b8"
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        height: 40,
                        fontSize: 13,
                      }}
                    />
                  </View>
                </>
              ) : (
                <>
                  <View style={{ marginBottom: 10 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                      Designation
                    </Text>
                    <TextInput
                      value={designation}
                      onChangeText={setDesignation}
                      placeholder="e.g. Senior Instructor / Head of Department"
                      placeholderTextColor="#94a3b8"
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        height: 40,
                        fontSize: 13,
                      }}
                    />
                  </View>

                  <View style={{ marginBottom: 14 }}>
                    <Text style={{ fontSize: 11, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
                      Academic Qualification
                    </Text>
                    <TextInput
                      value={qualification}
                      onChangeText={setQualification}
                      placeholder="e.g. B.Sc. / M.Sc. in Engineering"
                      placeholderTextColor="#94a3b8"
                      style={{
                        backgroundColor: '#ffffff',
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        height: 40,
                        fontSize: 13,
                      }}
                    />
                  </View>
                </>
              )}

              <TouchableOpacity
                onPress={handleRegister}
                disabled={loading}
                activeOpacity={0.85}
                style={{
                  backgroundColor: '#0a4b32',
                  borderRadius: 10,
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>
                    Complete Official Registration
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Bottom Login Link */}
        <View style={{ alignItems: 'center', marginTop: 14 }}>
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
            <Text style={{ fontSize: 12, color: '#3c4e45' }}>
              Already registered? <Text style={{ fontWeight: '800', color: '#0a4b32' }}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
