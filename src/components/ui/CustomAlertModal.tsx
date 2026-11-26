import React, { useEffect, useRef } from 'react';
import { Modal, View, Text, TouchableOpacity, Animated, Easing, Platform } from 'react-native';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react-native';

export type AlertVariant = 'error' | 'warning' | 'success' | 'info';

interface CustomAlertModalProps {
  visible: boolean;
  title: string;
  message: string;
  variant?: AlertVariant;
  buttonText?: string;
  cancelText?: string;
  hideButton?: boolean;
  autoCloseMs?: number;
  onConfirm?: () => void;
  onClose: () => void;
}

export function formatAuthErrorMessage(err: unknown): { title: string; message: string } {
  const errorObj = err as { status?: number; message?: string };
  const status = errorObj?.status;
  const rawMsg = (errorObj?.message || '').trim();
  const lower = rawMsg.toLowerCase();

  if (status === 401 || lower.includes('invalid') || lower.includes('credential') || lower.includes('password')) {
    return {
      title: 'Invalid Email or Password',
      message:
        'The email or password you entered does not match our records. Please double-check and try again.',
    };
  }

  if (status === 404 || lower.includes('not found')) {
    return {
      title: 'Account Not Found',
      message:
        'We could not find an account with that email address. If you are a new student or teacher, please register or claim your roll first.',
    };
  }

  if (status === 403 || lower.includes('verify') || lower.includes('pending') || lower.includes('suspended')) {
    return {
      title: 'Account Access Restricted',
      message:
        rawMsg ||
        'Your account is currently pending verification or restricted. Please verify your email or contact your institute administrator.',
    };
  }

  if (lower.includes('network') || lower.includes('abort') || lower.includes('fetch')) {
    return {
      title: 'Connection Problem',
      message:
        'Unable to reach the bdEduNova server. Please check your internet connection and try again.',
    };
  }

  return {
    title: 'Sign In Failed',
    message: rawMsg || 'Something went wrong while signing in. Please try again.',
  };
}

export function CustomAlertModal({
  visible,
  title,
  message,
  variant = 'error',
  buttonText = 'Try Again',
  cancelText,
  hideButton = false,
  autoCloseMs,
  onConfirm,
  onClose,
}: CustomAlertModalProps) {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const circleScaleAnim = useRef(new Animated.Value(0.6)).current;
  const tipHeightAnim = useRef(new Animated.Value(0)).current;
  const longWidthAnim = useRef(new Animated.Value(0)).current;
  const ringScaleAnim = useRef(new Animated.Value(0.9)).current;
  const ringOpacityAnim = useRef(new Animated.Value(0.6)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    if (!visible) return;

    scaleAnim.setValue(0.85);
    opacityAnim.setValue(0);
    circleScaleAnim.setValue(0.6);
    tipHeightAnim.setValue(0);
    longWidthAnim.setValue(0);
    ringScaleAnim.setValue(0.9);
    ringOpacityAnim.setValue(0.6);

    const entranceAnim = Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 7,
        tension: 90,
        useNativeDriver,
      }),
      Animated.spring(circleScaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 110,
        useNativeDriver,
      }),
    ]);

    // SweetAlert2-style two-stroke checkmark draw animation
    const checkDrawAnim = Animated.sequence([
      Animated.delay(140),
      Animated.timing(tipHeightAnim, {
        toValue: 15,
        duration: 160,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(longWidthAnim, {
        toValue: 29,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]);

    const ringLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(ringScaleAnim, {
// step 1/3
