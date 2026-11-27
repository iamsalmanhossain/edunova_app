import React, { useState } from 'react';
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
import { router } from 'expo-router';
import { authService } from '../../services/authService';
import { CustomAlertModal, formatAuthErrorMessage } from '../../components/ui/CustomAlertModal';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  KeyRound,
  Mail,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    autoCloseMs?: number;
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    autoCloseMs?: number,
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, autoCloseMs, onDone });
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      showPopup('Email Required', 'Please enter your registered institutional email address.');
      return;
    }
    if (!cleanEmail.includes('@')) {
      showPopup('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword({ email: cleanEmail });
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }
      router.push({
        pathname: '/(auth)/verify-email',
        params: { email: cleanEmail, mode: 'reset-password' },
      });
    } catch (err: unknown) {
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      }
      const formatted = formatAuthErrorMessage(err);
      showPopup(
        formatted.title === 'Sign In Failed' ? 'Request Failed' : formatted.title,
        (err as { message?: string })?.message || formatted.message
      );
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
                  router.replace('/(auth)/login');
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
          <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 20 }}>
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 16,
                backgroundColor: '#f0f7f3',
                borderWidth: 1,
                borderColor: '#dce3df',
                alignItems: 'center',
                justifyContent: 'center',
                alignSelf: 'center',
                marginBottom: 14,
              }}
            >
              <KeyRound size={26} color="#0a4b32" />
            </View>

            <Text
              style={{
                fontSize: 23,
                fontWeight: '900',
                color: '#0f1f17',
                textAlign: 'center',
                letterSpacing: -0.4,
              }}
            >
              Reset Account Password
            </Text>
            <Text
              style={{
                fontSize: 13,
                color: '#5a6b62',
                textAlign: 'center',
                marginTop: 6,
                lineHeight: 19,
                paddingHorizontal: 8,
                marginBottom: 24,
              }}
            >
              Enter your verified institutional email address and we&apos;ll send a 6-digit
              recovery PIN.
            </Text>

            {/* Email Input */}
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
                marginBottom: 8,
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
            <Text style={{ fontSize: 11, color: '#5a6b62', marginBottom: 20, lineHeight: 16 }}>
              Enter the email address registered with your student or teacher profile.
            </Text>

            <TouchableOpacity
              onPress={handleSubmit}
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
                  <KeyRound size={16} color="#ffffff" style={{ marginRight: 8 }} />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 6 }}>
                    Send Recovery PIN
                  </Text>
                  <ArrowRight size={16} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.replace('/(auth)/login')}
              style={{ alignItems: 'center', marginTop: 20, paddingVertical: 6 }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                Return to Portal Sign In
              </Text>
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
