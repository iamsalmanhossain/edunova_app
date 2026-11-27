import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Colors } from '../../constants/brand';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { ArrowLeft, CheckCircle2, ShieldAlert, Sparkles, Lock, Mail, Eye, EyeOff } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function ClaimAccountScreen() {
  const [rollNo, setRollNo] = useState('');
  const [departmentId, setDepartmentId] = useState('cst-dept-001');
  const [shift, setShift] = useState<'FIRST_SHIFT' | 'SECOND_SHIFT'>('FIRST_SHIFT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { currentInstitute } = useAuthStore();

  const handleClaim = async () => {
    setErrorMsg(null);

    if (!rollNo.trim() || !email.trim() || !password.trim()) {
      setErrorMsg('Please enter Roll Number, Email, and Password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.claimStudentAccount({
        departmentId,
        shift,
        rollNo: rollNo.trim(),
        email: email.trim().toLowerCase(),
        password: password.trim(),
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Account Claimed Successfully',
        res.message || 'Your institutional student account is activated. You can now log in.',
        [{ text: 'Go to Login', onPress: () => router.replace('/(auth)/login') }]
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Verification failed. Please check your roll number.';
      setErrorMsg(msg);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: '#fcfdfc' }}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          width: '91%',
          maxWidth: 440,
          alignSelf: 'center',
          paddingTop: 40,
          paddingBottom: 32,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: '#ffffff',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: '#e2e8e4',
            marginBottom: 16,
          }}
        >
          <ArrowLeft size={18} color="#0f1f17" />
        </TouchableOpacity>

        <Text
          style={{
            fontSize: 24,
            fontWeight: '900',
            color: '#0f1f17',
            marginBottom: 4,
          }}
        >
          Claim Student Account
        </Text>
        <Text
          style={{
            fontSize: 13,
            color: '#5a6b62',
            marginBottom: 20,
          }}
        >
          Activate your pre-enrolled student profile for {currentInstitute.shortName}
        </Text>

        {errorMsg && (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderWidth: 1,
              borderColor: '#fecaca',
              borderRadius: 10,
              padding: 10,
              marginBottom: 14,
            }}
          >
            <Text style={{ fontSize: 12, color: '#b91c1c', fontWeight: '500' }}>
              {errorMsg}
            </Text>
          </View>
        )}

        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 20,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          {/* Roll Number */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f1f17', marginBottom: 6 }}>
              Student Roll Number
            </Text>
            <TextInput
              value={rollNo}
              onChangeText={setRollNo}
              placeholder="e.g. 540401"
              placeholderTextColor="#94a3b8"
              keyboardType="number-pad"
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 46,
                fontSize: 14,
                color: '#0f1f17',
              }}
            />
          </View>

          {/* Shift Selection */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f1f17', marginBottom: 6 }}>
              Shift
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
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
                <Text style={{ fontSize: 12, fontWeight: '700', color: shift === 'FIRST_SHIFT' ? '#0a4b32' : '#5a6b62' }}>
                  1st Shift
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
                <Text style={{ fontSize: 12, fontWeight: '700', color: shift === 'SECOND_SHIFT' ? '#0a4b32' : '#5a6b62' }}>
                  2nd Shift
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Official Email */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f1f17', marginBottom: 6 }}>
              Personal / Official Email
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
                height: 46,
              }}
            >
              <Mail size={16} color="#5a6b62" />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="student@example.com"
                placeholderTextColor="#94a3b8"
                keyboardType="email-address"
                autoCapitalize="none"
                style={{ flex: 1, marginLeft: 8, fontSize: 14, color: '#0f1f17' }}
              />
            </View>
          </View>

          {/* Set Password with Eye Toggle */}
          <View style={{ marginBottom: 20 }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#0f1f17', marginBottom: 6 }}>
              Set New Password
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
                height: 46,
              }}
            >
              <Lock size={16} color="#5a6b62" />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Minimum 6 characters"
                placeholderTextColor="#94a3b8"
                secureTextEntry={!showPassword}
                style={{ flex: 1, marginLeft: 8, fontSize: 14, color: '#0f1f17' }}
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

          <TouchableOpacity
            onPress={handleClaim}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>
                Verify & Claim Account
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
