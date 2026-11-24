import React, { useEffect, useState } from 'react';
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
import { biometricService } from '../../services/biometricService';
import { InstitutePickerModal } from '../../components/ui/InstitutePickerModal';
import {
  Building2,
  ChevronDown,
  Lock,
  Mail,
  Fingerprint,
  GraduationCap,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showInstituteModal, setShowInstituteModal] = useState(false);
  const [hasBiometrics, setHasBiometrics] = useState(false);

  const { currentInstitute, setUser } = useAuthStore();

  useEffect(() => {
    biometricService.isHardwareAvailable().then(setHasBiometrics);
  }, []);

  const handleLogin = async () => {
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setErrorMsg('Please enter your institutional email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({ email: cleanEmail, password: cleanPassword });
      const loggedUser = res.user;
      setUser(loggedUser);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Route directly based on user role returned from API
      if (loggedUser.role === 'STUDENT') {
        router.replace('/(student)/dashboard');
      } else if (loggedUser.role === 'TEACHER') {
        router.replace('/(teacher)/dashboard');
      } else if (loggedUser.role === 'ADMIN') {
        router.replace('/(admin)/dashboard');
      } else {
        router.replace('/(student)/dashboard');
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Invalid email or password.';
      setErrorMsg(msg);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricLogin = async () => {
    const success = await biometricService.authenticate('Unlock bdEduNova Portal');
    if (success) {
      try {
        const me = await authService.getMe();
        if (me) {
          setUser(me);
          if (me.role === 'STUDENT') router.replace('/(student)/dashboard');
          else if (me.role === 'TEACHER') router.replace('/(teacher)/dashboard');
          else if (me.role === 'ADMIN') router.replace('/(admin)/dashboard');
        }
      } catch {
        setErrorMsg('Biometric authentication succeeded, but session expired. Please enter password.');
      }
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#fcfdfc', justifyContent: 'center' }}
    >
      <View style={{ paddingHorizontal: 24 }}>
        {/* Header Branding matching edunova_frontend */}
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 18,
              backgroundColor: '#0a4b32',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#0a4b32',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.25,
              shadowRadius: 10,
              elevation: 6,
              marginBottom: 10,
            }}
          >
            <GraduationCap size={34} color="#c48b28" />
          </View>

          <Text
            style={{
              fontSize: 26,
              fontWeight: '900',
              color: '#0f1f17',
              letterSpacing: -0.5,
            }}
          >
            bdEduNova
          </Text>

          <Text
            style={{
              fontSize: 13,
              color: '#5a6b62',
              marginTop: 2,
              fontWeight: '500',
              textAlign: 'center',
            }}
          >
            Digital Campus & Institutional Portal
          </Text>

          {/* Dynamic Institute Selector Chip */}
          <TouchableOpacity
            onPress={() => setShowInstituteModal(true)}
            activeOpacity={0.8}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#f0f7f3',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20,
              marginTop: 10,
              borderWidth: 1,
              borderColor: '#dce3df',
            }}
          >
            <Building2 size={13} color="#0a4b32" />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: '#0a4b32',
                marginHorizontal: 5,
              }}
            >
              {currentInstitute.shortName} • {currentInstitute.name}
            </Text>
            <ChevronDown size={13} color="#0a4b32" />
          </TouchableOpacity>
        </View>

        {/* Claim Account Notice Banner */}
        <TouchableOpacity
          onPress={() => router.push('/(auth)/claim-account')}
          activeOpacity={0.85}
          style={{
            backgroundColor: '#ecfdf5',
            borderWidth: 1,
            borderColor: '#a7f3d0',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 9,
            marginBottom: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 6 }}>
            <Sparkles size={15} color="#c48b28" />
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#064e3b', marginLeft: 6 }}>
              Roll added for attendance?
            </Text>
          </View>
          <View
            style={{
              backgroundColor: '#ffffff',
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: '#6ee7b7',
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>Claim PIN</Text>
          </View>
        </TouchableOpacity>

        {/* Sign In Card */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 20,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
          }}
        >
          {/* Error Message */}
          {errorMsg && (
            <View
              style={{
                backgroundColor: '#fef2f2',
                borderWidth: 1,
                borderColor: '#fecaca',
                borderRadius: 8,
                padding: 8,
                marginBottom: 12,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <AlertCircle size={15} color="#dc2626" />
              <Text style={{ fontSize: 11, color: '#b91c1c', marginLeft: 6, flex: 1, fontWeight: '500' }}>
                {errorMsg}
              </Text>
            </View>
          )}

          {/* Email Input */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
              Official / Personal Email
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ffffff',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 44,
              }}
            >
              <Mail size={16} color="#5a6b62" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="e.g. student@kigpi.gov.bd"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                style={{
                  flex: 1,
                  marginLeft: 8,
                  fontSize: 14,
                  color: '#0f1f17',
                }}
              />
            </View>
          </View>

          {/* Password Input with Eye Icon */}
          <View style={{ marginBottom: 18 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
              Password
            </Text>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#ffffff',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 44,
              }}
            >
              <Lock size={16} color="#5a6b62" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••••••"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPassword}
                style={{
                  flex: 1,
                  marginLeft: 8,
                  fontSize: 14,
                  color: '#0f1f17',
                }}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={{ padding: 4 }}
              >
                {showPassword ? <EyeOff size={16} color="#5a6b62" /> : <Eye size={16} color="#5a6b62" />}
              </TouchableOpacity>
            </View>
          </View>

          {/* Authenticate Button */}
          <TouchableOpacity
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              height: 46,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#0a4b32',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '700',
                    color: '#ffffff',
                    marginRight: 8,
                  }}
                >
                  Sign In to Portal
                </Text>
                <ArrowRight size={16} color="#ffffff" />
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
                paddingVertical: 10,
                borderRadius: 10,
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
        </View>

        {/* Create Account Link */}
        <View style={{ alignItems: 'center', marginTop: 18 }}>
          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
            style={{ padding: 6 }}
          >
            <Text style={{ fontSize: 13, color: '#3c4e45' }}>
              Don't have an account?{' '}
              <Text style={{ fontWeight: '800', color: '#0a4b32' }}>
                Create Account
              </Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Modal */}
        <InstitutePickerModal
          visible={showInstituteModal}
          onClose={() => setShowInstituteModal(false)}
        />
      </View>
    </KeyboardAvoidingView>
  );
}
