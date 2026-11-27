import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { biometricService } from '../../services/biometricService';
import { secureStorage } from '../../services/secureStorage';
import {
  CustomAlertModal,
  formatAuthErrorMessage,
} from '../../components/ui/CustomAlertModal';
import {
  Lock,
  Mail,
  Fingerprint,
  LogIn,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  GraduationCap,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const { setUser } = useAuthStore();

  useEffect(() => {
    biometricService.isHardwareAvailable().then(setHasBiometrics);
  }, []);

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, onDone });
  };

  const navigateByRole = (role: string) => {
    if (role === 'STUDENT') {
      router.replace('/(student)/dashboard');
    } else if (role === 'TEACHER') {
      router.replace('/(teacher)/dashboard');
    } else if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      router.replace('/(admin)/dashboard');
    } else {
      router.replace('/(student)/dashboard');
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail) {
      showPopup(
        'Email Required',
        'Please enter your institutional email address to sign in.'
      );
      return;
    }

    if (!cleanEmail.includes('@')) {
      showPopup(
        'Invalid Email Format',
        'Please enter a valid email address (for example, user@kigpi.gov.bd).'
      );
      return;
    }

    if (!cleanPassword) {
      showPopup(
        'Password Required',
        'Please enter your account password to continue.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({ email: cleanEmail, password: cleanPassword });
      const loggedUser = res.user;
      setUser(loggedUser);
      if (hasBiometrics) {
        await secureStorage.setBiometricCredentials({
          email: cleanEmail,
          password: cleanPassword,
        });
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      showPopup(
        'Sign In Successful',
        `Welcome back, ${loggedUser.name}! Your digital campus portal is ready.`,
        'success',
        () => navigateByRole(loggedUser.role)
      );
    } catch (err: unknown) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const formatted = formatAuthErrorMessage(err);
      showPopup(formatted.title, formatted.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    const bioEnabled = await secureStorage.isBiometricEnabled();
    const creds = await secureStorage.getBiometricCredentials();
    const existingToken = await secureStorage.getAccessToken();

    if (!bioEnabled && !existingToken) {
      showPopup(
        'Biometric Login Disabled',
        'Please sign in with your email and password first, then enable Biometric Quick Login in Settings.'
      );
      return;
    }

    const success = await biometricService.authenticate('Unlock bdEduNova Portal');
    if (!success) return;

    setLoading(true);
    try {
      if (existingToken) {
        try {
          const me = await authService.getMe();
          if (me) {
            setUser(me);
            showPopup(
              'Biometric Verified',
              `Welcome back, ${me.name}!`,
              'success',
              () => navigateByRole(me.role)
            );
            return;
          }
        } catch {
          // Existing token expired; fall through to saved biometric credentials
        }
      }

      if (creds) {
        const res = await authService.login(creds);
        const loggedUser = res.user;
        setUser(loggedUser);
        showPopup(
          'Biometric Verified',
          `Welcome back, ${loggedUser.name}!`,
          'success',
          () => navigateByRole(loggedUser.role)
        );
        return;
      }

      showPopup(
        'Session Expired',
        'Please sign in with your email and password once to save your credentials for Biometric Quick Login.'
      );
    } catch (err: unknown) {
      const formatted = formatAuthErrorMessage(err);
      showPopup(formatted.title, formatted.message, 'error');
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
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            width: '91%',
            maxWidth: 440,
            alignSelf: 'center',
            paddingVertical: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {/* bdEduNova Brand Logo + Name */}
          <View style={{ alignItems: 'center', marginBottom: 18 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#f3f8f5',
                borderWidth: 1,
                borderColor: '#dce8e1',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 16,
                marginBottom: 14,
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#0a4b32',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 9,
                }}
              >
                <GraduationCap size={19} color="#c48b28" />
              </View>
              <Text style={{ fontSize: 19, fontWeight: '900', color: '#0f1f17' }}>
                bd<Text style={{ color: '#0a4b32' }}>EduNova</Text>
              </Text>
            </View>

            <Text
              style={{
                fontSize: 25,
                fontWeight: '900',
                color: '#0f1f17',
                letterSpacing: -0.5,
              }}
            >
              Welcome Back
            </Text>
            <Text
              style={{
                fontSize: 12.5,
                color: '#5a6b62',
                marginTop: 6,
                textAlign: 'center',
                lineHeight: 18,
                paddingHorizontal: 6,
              }}
            >
              Sign in to your account to access student records, shift routines, marks, and
              administrative portals.
            </Text>
          </View>

          {/* Claim Account Notice Banner */}
          <TouchableOpacity
            onPress={() => router.push('/(auth)/claim-account')}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#ecfdf5',
              borderWidth: 1,
              borderColor: '#a7f3d0',
              borderRadius: 14,
              paddingHorizontal: 12,
              paddingVertical: 10,
              marginBottom: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
              <Sparkles size={16} color="#c48b28" />
              <Text
                numberOfLines={1}
                style={{ fontSize: 12, fontWeight: '600', color: '#064e3b', marginLeft: 7, flex: 1 }}
              >
                Teacher added your roll for attendance?
              </Text>
            </View>
            <View
              style={{
                backgroundColor: '#ffffff',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: '#6ee7b7',
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32', marginRight: 4 }}>
                Claim Here
              </Text>
              <ArrowRight size={12} color="#c48b28" />
            </View>
          </TouchableOpacity>

          {/* Email Field */}
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
              Institutional Email Address *
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ffffff',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 48,
              }}
            >
              <Mail size={17} color="#5a6b62" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="e.g. user@kigpi.gov.bd"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  flex: 1,
                  marginLeft: 10,
                  fontSize: 14,
                  color: '#0f1f17',
                }}
              />
            </View>
          </View>

          {/* Password Field */}
          <View style={{ marginBottom: 22 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                Password *
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/(auth)/forgot-password')}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ffffff',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 48,
              }}
            >
              <Lock size={17} color="#5a6b62" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your account password"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPassword}
                style={{
                  flex: 1,
                  marginLeft: 10,
                  fontSize: 14,
                  color: '#0f1f17',
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={{ padding: 4 }}
              >
                {showPassword ? (
                  <EyeOff size={17} color="#5a6b62" />
                ) : (
                  <Eye size={17} color="#5a6b62" />
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Primary Sign In Button */}
          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              height: 50,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#0a4b32',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.22,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <LogIn size={17} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#ffffff' }}>
                  Sign In to Digital Campus
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* Quick Biometrics */}
          {hasBiometrics && (
            <TouchableOpacity
              onPress={handleBiometricLogin}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 12,
                paddingVertical: 11,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#dce3df',
                backgroundColor: '#f7faf8',
              }}
            >
              <Fingerprint size={18} color="#0a4b32" />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: '#0a4b32',
                  marginLeft: 6,
                }}
              >
                Quick Biometric Unlock
              </Text>
            </TouchableOpacity>
          )}

          {/* Register Footer */}
          <View style={{ alignItems: 'center', marginTop: 22 }}>
            <Text style={{ fontSize: 13, color: '#5a6b62' }}>
              Don&apos;t have an institutional account yet?
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/(auth)/register')}
              style={{ marginTop: 4, padding: 4 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#0a4b32' }}>
                Register Student or Teacher
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Custom Error / Success Popup */}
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
