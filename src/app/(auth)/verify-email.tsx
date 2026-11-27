import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { authService } from '../../services/authService';
import { CustomAlertModal, formatAuthErrorMessage } from '../../components/ui/CustomAlertModal';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  Mail,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 120;

export default function VerifyEmailScreen() {
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ email?: string; mode?: string }>();
  const email = (params.email || '').trim().toLowerCase() || 'student@edunova.ac.bd';
  const isResetMode = params.mode === 'reset-password';
  const boxGap = 8;
  const containerWidth = Math.min(width, 440) - 32;
  const otpBoxWidth = Math.min(52, Math.floor((containerWidth - boxGap * (OTP_LENGTH - 1)) / OTP_LENGTH));

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const inputRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    autoCloseMs?: number;
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const otpCode = digits.join('');
  const isComplete = otpCode.length === OTP_LENGTH && digits.every((d) => /^\d$/.test(d));

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    autoCloseMs?: number,
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, autoCloseMs, onDone });
  };

  const verifyOtpCode = async (code: string) => {
    if (loading) return;
    if (!email) {
      showPopup('Missing Email', 'Email address is missing. Please register again.');
      return;
    }
    if (code.length !== OTP_LENGTH || !/^\d{6}$/.test(code)) {
      showPopup('Incomplete PIN', 'Please enter all 6 digits of your verification PIN.');
      return;
    }

    setLoading(true);
    try {
      if (isResetMode) {
        if (Platform.OS !== 'web') {
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        }
        showPopup(
          'PIN Verified!',
          `Your identity (${email}) is verified. Please create a new password.`,
          'success',
          1200,
          () =>
            router.replace({
              pathname: '/(auth)/reset-password',
              params: { email, otp: code },
            })
        );
        return;
      }

      const res = await authService.verifyEmailOtp({ email, otp: code });
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      showPopup(
        'Email Verified!',
        res.message || `Your email (${email}) has been verified successfully.`,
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
      const friendlyMsg =
        lower.includes('invalid') || lower.includes('expired') || lower.includes('otp') || lower.includes('pin')
          ? 'The 6-digit verification PIN you entered is incorrect or has expired. Please check your email and try again.'
          : rawMsg || formatAuthErrorMessage(err).message;

      showPopup('Invalid Verification PIN', friendlyMsg, 'error', undefined, () => {
        setDigits(Array(OTP_LENGTH).fill(''));
        inputRefs.current[0]?.focus();
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (text: string, index: number) => {
    if (text.length > 0 && /[^0-9]/.test(text)) {
      showPopup(
        'Numbers Only',
        'Please enter digits (0–9) only. Letters or special characters are not allowed in the 6-digit security PIN.'
      );
      return;
    }

    const cleaned = text.replace(/\D/g, '');

    // Handle pasting full OTP (4-6+ digits)
    if (cleaned.length >= OTP_LENGTH) {
      const next = Array(OTP_LENGTH).fill('');
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = cleaned[i] || '';
      }
      setDigits(next);
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      const fullCode = next.join('');
      if (fullCode.length === OTP_LENGTH) {
        verifyOtpCode(fullCode);
      }
      return;
    }

    // Handle deletion (empty string) -> clear current box and move focus back in 1 step
    if (cleaned.length === 0) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    // Ensure strictly 1 digit per box (if box already had a digit, keep only the newly typed digit)
    const singleDigit =
      cleaned.length > 1
        ? cleaned.replace(digits[index], '').slice(-1) || cleaned.slice(-1)
        : cleaned;

    const next = [...digits];
    next[index] = singleDigit;
    setDigits(next);

    if (singleDigit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    const fullCode = next.join('');
    if (singleDigit && fullCode.length === OTP_LENGTH && next.every((d) => /^\d$/.test(d))) {
      verifyOtpCode(fullCode);
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => verifyOtpCode(otpCode);

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || resending || !email) return;
    setResending(true);
    try {
      const res = isResetMode
        ? await authService.forgotPassword({ email })
        : await authService.resendEmailOtp({ email });
      setSecondsLeft(RESEND_SECONDS);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
      showPopup(
        'OTP Resent',
        res.message || `A new 6-digit confirmation PIN has been sent to ${email}.`,
        'success',
        1500
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to resend verification code.';
      showPopup('Resend Failed', msg, 'error');
    } finally {
      setResending(false);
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
            width: '91%',
            maxWidth: 440,
            alignSelf: 'center',
            paddingTop: 10,
            paddingBottom: 16,
            justifyContent: 'space-between',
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
                  router.replace(isResetMode ? '/(auth)/forgot-password' : '/(auth)/register');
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

          {/* Main Centered Content */}
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <Text
              style={{
                fontSize: 23,
                fontWeight: '900',
                color: '#0f1f17',
                textAlign: 'center',
                letterSpacing: -0.4,
              }}
            >
              {isResetMode ? 'Verify Recovery PIN' : 'Verify Institutional Email'}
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
              {isResetMode
                ? 'Please enter the 6-digit password recovery PIN sent to your email to reset your password.'
                : 'Please enter the 6-digit confirmation security PIN sent to your email to activate portal access.'}
            </Text>

            {/* Dispatched Email Card */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#f0f7f3',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 12,
                marginTop: 20,
                marginBottom: 22,
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: '#dcefe5',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <Mail size={18} color="#0a4b32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Verification PIN dispatched to:
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17', marginTop: 2 }}
                >
                  {email}
                </Text>
              </View>
            </View>

            {/* Label + Valid Timer */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                Enter 6-Digit Security PIN
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ShieldCheck size={13} color="#c48b28" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#c48b28', marginLeft: 4 }}>
                  Valid for 2 minutes
                </Text>
              </View>
            </View>

            {/* 6 OTP Boxes */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                gap: boxGap,
                marginBottom: 14,
              }}
            >
              {digits.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  value={digit}
                  onChangeText={(text) => handleDigitChange(text, index)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                  keyboardType="number-pad"
                  maxLength={6}
                  textAlign="center"
                  selectTextOnFocus
                  style={{
                    width: otpBoxWidth,
                    minWidth: 0,
                    height: 52,
                    borderRadius: 12,
                    borderWidth: digit ? 1.5 : 1,
                    borderColor: digit ? '#0a4b32' : '#dce3df',
                    backgroundColor: digit ? '#f0f7f3' : '#ffffff',
                    fontSize: 20,
                    fontWeight: '900',
                    color: '#0f1f17',
                    textAlign: 'center',
                    paddingHorizontal: 0,
                  }}
                />
              ))}
            </View>

            {/* Resend Code Row */}
            <View style={{ alignItems: 'flex-end', marginBottom: 18 }}>
              <TouchableOpacity
                onPress={handleResendOtp}
                disabled={secondsLeft > 0 || resending}
                style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4 }}
              >
                <RotateCcw
                  size={13}
                  color={secondsLeft > 0 ? '#94a3b8' : '#0a4b32'}
                  style={{ marginRight: 5 }}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: secondsLeft > 0 ? '600' : '800',
                    color: secondsLeft > 0 ? '#5a6b62' : '#0a4b32',
                  }}
                >
                  {resending
                    ? 'Sending...'
                    : secondsLeft > 0
                    ? `Resend code in ${formatTimer(secondsLeft)}`
                    : 'Resend Verification Code'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Confirm Button */}
            <TouchableOpacity
              onPress={handleVerify}
              disabled={!isComplete || loading}
              activeOpacity={0.85}
              style={{
                backgroundColor: isComplete ? '#0a4b32' : '#85a697',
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
                  <Mail size={16} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 6 }}>
                    {isResetMode ? 'Verify & Continue' : 'Confirm & Activate Account'}
                  </Text>
                  <ArrowRight size={15} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>

            {/* Return to Sign In */}
            <TouchableOpacity
              onPress={() => router.replace('/(auth)/login')}
              style={{ alignItems: 'center', marginTop: 20, paddingVertical: 6 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                Return to Portal Sign In
              </Text>
            </TouchableOpacity>
          </View>

          {/* Bottom Legal Footer (sits at bottom normally, scrolls with page when keyboard opens) */}
          <View
            style={{
              paddingVertical: 10,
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
        buttonText="Try Again"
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
