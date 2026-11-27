import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { authService } from '../../services/authService';
import { CustomAlertModal, formatAuthErrorMessage } from '../../components/ui/CustomAlertModal';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  ShieldCheck,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string; otp?: string }>();
  const email = (params.email || '').trim().toLowerCase();
  const otp = (params.otp || '').trim();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    autoCloseMs?: number;
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const strength = useMemo(() => {
    let score = 0;
    if (newPassword.length >= 8) score++;
    if (/[A-Z]/.test(newPassword) && /[a-z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;
    return score;
  }, [newPassword]);

  const strengthInfo = useMemo(() => {
    if (!newPassword) return { label: 'None', color: '#cbd5e1' };
    if (strength <= 1) return { label: 'Weak', color: '#dc2626' };
    if (strength <= 3) return { label: 'Medium', color: '#c48b28' };
    return { label: 'Strong', color: '#0a4b32' };
  }, [newPassword, strength]);

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    autoCloseMs?: number,
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, autoCloseMs, onDone });
  };

  const handleReset = async () => {
    if (!email || !otp) {
      showPopup(
        'Session Missing',
        'Verification details are missing. Please restart the password recovery process.',
        'error',
        undefined,
        () => router.replace('/(auth)/forgot-password')
      );
      return;
    }

    if (newPassword.length < 8) {
      showPopup('Weak Password', 'Password must be at least 8 characters long.');
      return;
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(newPassword)) {
      showPopup(
        'Password Requirements',
        'Password must include uppercase, lowercase, a number, and a special character (e.g. @, #, !).'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      showPopup('Password Mismatch', 'New password and confirm password do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword({
        email,
        otp,
        newPassword,
      });
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      showPopup(
        'Password Updated!',
        res.message || `Password for ${email} has been updated successfully.`,
        'success',
        1500,
        () => router.replace('/(auth)/login')
      );
    } catch (err: unknown) {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
      const rawMsg = (err as { message?: string })?.message || '';
      const lower = rawMsg.toLowerCase();
      if (lower.includes('otp') || lower.includes('expired') || lower.includes('invalid')) {
        showPopup(
          'Invalid or Expired PIN',
          'Your recovery PIN is invalid or has expired. Please verify your PIN again.',
          'error',
          undefined,
          () =>
            router.replace({
              pathname: '/(auth)/verify-email',
              params: { email, mode: 'reset-password' },
            })
        );
      } else {
        showPopup('Reset Failed', rawMsg || formatAuthErrorMessage(err).message);
      }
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
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'space-between',
            width: '91%',
            maxWidth: 440,
            alignSelf: 'center',
            paddingTop: 10,
          }}
        >
          {/* Top Bar */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(auth)/forgot-password');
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

          {/* Main Centered Form */}
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 16 }}>
            <Text
              style={{
                fontSize: 23,
                fontWeight: '900',
                color: '#0f1f17',
                textAlign: 'center',
                letterSpacing: -0.4,
              }}
            >
              Create New Password
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: '#5a6b62',
                textAlign: 'center',
                marginTop: 6,
                lineHeight: 19,
                paddingHorizontal: 8,
              }}
            >
              Your email has been verified. Set a strong new password for your account.
            </Text>

            {/* Verified Email Badge */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#a7f3d0',
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
                marginTop: 16,
                marginBottom: 18,
              }}
            >
              <CheckCircle2 size={17} color="#0a4b32" />
              <Text
                numberOfLines={1}
                style={{ fontSize: 12, fontWeight: '700', color: '#064e3b', marginLeft: 8, flex: 1 }}
              >
                Verified: {email || 'user@kigpi.gov.bd'}
              </Text>
            </View>

            {/* New Password */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                New Password *
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: strengthInfo.color }}>
                Strength: {strengthInfo.label}
              </Text>
            </View>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 48,
                marginBottom: 8,
              }}
            >
              <Lock size={16} color="#5a6b62" />
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPassword}
                style={{ flex: 1, marginLeft: 9, fontSize: 14, color: '#0f1f17' }}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
                {showPassword ? (
                  <EyeOff size={16} color="#5a6b62" />
                ) : (
                  <Eye size={16} color="#5a6b62" />
                )}
              </TouchableOpacity>
            </View>

            {/* Strength Bar */}
            <View style={{ flexDirection: 'row', gap: 5, marginBottom: 14 }}>
              {[1, 2, 3, 4].map((lvl) => (
                <View
                  key={lvl}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: strength >= lvl ? strengthInfo.color : '#e2e8e4',
                  }}
                />
              ))}
            </View>

            {/* Confirm Password */}
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
              Confirm New Password *
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: 12,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 48,
                marginBottom: 20,
              }}
            >
              <ShieldCheck size={16} color="#5a6b62" />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter new password"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showConfirm}
                style={{ flex: 1, marginLeft: 9, fontSize: 14, color: '#0f1f17' }}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={{ padding: 4 }}>
                {showConfirm ? (
                  <EyeOff size={16} color="#5a6b62" />
                ) : (
                  <Eye size={16} color="#5a6b62" />
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleReset}
              disabled={loading}
              activeOpacity={0.85}
              style={{
                backgroundColor: '#0a4b32',
                borderRadius: 12,
                height: 50,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#ffffff', marginRight: 6 }}>
                    Update Password
                  </Text>
                  <ArrowRight size={16} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Bottom Legal Footer */}
          <View
            style={{
              paddingVertical: 10,
              marginTop: 12,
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
              Authorized access only for verified students, faculty &amp; administrators.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        hideButton={alertState.variant === 'success'}
        autoCloseMs={alertState.autoCloseMs}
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
