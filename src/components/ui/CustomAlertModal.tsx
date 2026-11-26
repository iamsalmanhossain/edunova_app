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
            toValue: 1.38,
            duration: 950,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
          Animated.timing(ringOpacityAnim, {
            toValue: 0,
            duration: 950,
            easing: Easing.out(Easing.cubic),
            useNativeDriver,
          }),
        ]),
        Animated.parallel([
          Animated.timing(ringScaleAnim, {
            toValue: 0.9,
            duration: 0,
            useNativeDriver,
          }),
          Animated.timing(ringOpacityAnim, {
            toValue: 0.55,
            duration: 0,
            useNativeDriver,
          }),
        ]),
      ])
    );

    const startTimer = setTimeout(() => {
      entranceAnim.start();
      if (variant === 'success') {
        checkDrawAnim.start();
        ringLoop.start();
      }
    }, 20);

    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    if (autoCloseMs && autoCloseMs > 0) {
      closeTimer = setTimeout(() => {
        onClose();
      }, autoCloseMs);
    }

    return () => {
      clearTimeout(startTimer);
      if (closeTimer) clearTimeout(closeTimer);
      entranceAnim.stop();
      checkDrawAnim.stop();
      ringLoop.stop();
    };
  }, [visible, autoCloseMs, variant]);

  const isError = variant === 'error';
  const isSuccess = variant === 'success';
  const isWarning = variant === 'warning';

  const iconBg = isError
    ? '#fef2f2'
    : isSuccess
    ? '#ecfdf5'
    : isWarning
    ? '#fef8ec'
    : '#f0f7f3';

  const iconColor = isError
    ? '#dc2626'
    : isSuccess
    ? '#0a4b32'
    : isWarning
    ? '#c48b28'
    : '#0a4b32';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 20,
        }}
      >
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 380,
            backgroundColor: '#ffffff',
            borderRadius: 22,
            padding: 22,
            borderWidth: 1,
            borderColor: isSuccess ? '#a7f3d0' : '#e2e8e4',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 12 },
            shadowOpacity: 0.18,
            shadowRadius: 20,
            elevation: 10,
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          }}
        >
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              padding: 4,
            }}
          >
            <X size={18} color="#5a6b62" />
          </TouchableOpacity>

          <View
            style={{
              width: 84,
              height: 84,
              alignItems: 'center',
              justifyContent: 'center',
              alignSelf: 'center',
              marginBottom: 14,
            }}
          >
            {isSuccess && (
              <Animated.View
                style={{
                  position: 'absolute',
                  width: 72,
                  height: 72,
                  borderRadius: 36,
                  borderWidth: 2,
                  borderColor: '#10b981',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  transform: [{ scale: ringScaleAnim }],
                  opacity: ringOpacityAnim,
                }}
              />
            )}
            <Animated.View
// step 2/3
