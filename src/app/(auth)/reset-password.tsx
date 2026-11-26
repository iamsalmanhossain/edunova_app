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
// step 2/6
