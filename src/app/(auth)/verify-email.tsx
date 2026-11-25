import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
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
  const params = useLocalSearchParams<{ email?: string }>();
  const email = (params.email || '').trim().toLowerCase() || 'student@edunova.ac.bd';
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

  const handleDigitChange = (text: string, index: number) => {
    if (text.length > 0 && /[^0-9]/.test(text)) {
      showPopup(
        'Numbers Only',
        'Please enter digits (0–9) only. Letters or special characters are not allowed in the 6-digit security PIN.'
      );
      return;
    }

    const cleaned = text.replace(/\D/g, '');
    if (cleaned.length > 1) {
      // Handle pasting full 6-digit OTP
      const next = [...digits];
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = cleaned[i] || '';
      }
      setDigits(next);
      const focusIdx = Math.min(cleaned.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async () => {
    if (!email) {
      showPopup('Missing Email', 'Email address is missing. Please register again.');
      return;
    }
    if (!isComplete) {
      showPopup('Incomplete PIN', 'Please enter all 6 digits of your verification PIN.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.verifyEmailOtp({ email, otp: otpCode });
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      showPopup(
        'Email Verified!',
        res.message || 'Your institutional email is verified. Redirecting to Sign In...',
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

  const handleResendOtp = async () => {
    if (secondsLeft > 0 || resending || !email) return;
    setResending(true);
    try {
      const res = await authService.resendEmailOtp({ email });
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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View
          style={{
            flex: 1,
            paddingHorizontal: 16,
            paddingTop: 10,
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
                  router.replace('/(auth)/register');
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
