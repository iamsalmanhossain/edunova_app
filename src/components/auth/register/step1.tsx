import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { GenderType } from '@/types';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react-native';

const GENDERS: Array<{ value: GenderType; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

interface RegisterStep1Props {
  role: 'student' | 'teacher';
  setRole: (r: 'student' | 'teacher') => void;
  name: string;
  setName: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  showPassword: boolean;
  setShowPassword: (v: boolean) => void;
  phone: string;
  setPhone: (v: string) => void;
  gender: GenderType;
  onOpenGenderPicker: () => void;
  onNext: () => void;
}

export const RegisterStep1: React.FC<RegisterStep1Props> = ({
  role,
  setRole,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  phone,
  setPhone,
  gender,
  onOpenGenderPicker,
  onNext,
}) => {
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        <TouchableOpacity
          onPress={() => setRole('student')}
          activeOpacity={0.85}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            padding: 10,
            borderRadius: 12,
            borderWidth: role === 'student' ? 1.5 : 1,
            borderColor: role === 'student' ? '#0a4b32' : '#dce3df',
            backgroundColor: role === 'student' ? '#f0f7f3' : '#ffffff',
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              backgroundColor: role === 'student' ? '#0a4b32' : '#f4f6f5',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}
          >
            <GraduationCap size={16} color={role === 'student' ? '#ffffff' : '#5a6b62'} />
          </View>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>Student</Text>
            <Text style={{ fontSize: 10, color: '#5a6b62' }}>Enrollment</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setRole('teacher')}
          activeOpacity={0.85}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            padding: 10,
            borderRadius: 12,
            borderWidth: role === 'teacher' ? 1.5 : 1,
            borderColor: role === 'teacher' ? '#0a4b32' : '#dce3df',
            backgroundColor: role === 'teacher' ? '#f0f7f3' : '#ffffff',
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              backgroundColor: role === 'teacher' ? '#0a4b32' : '#f4f6f5',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 8,
            }}
          >
            <Briefcase size={16} color={role === 'teacher' ? '#ffffff' : '#5a6b62'} />
          </View>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>Teacher</Text>
            <Text style={{ fontSize: 10, color: '#5a6b62' }}>Faculty</Text>
          </View>
        </TouchableOpacity>
      </View>

      <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
        Full Name *
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 11,
          borderWidth: 1,
          borderColor: '#dce3df',
          paddingHorizontal: 11,
          height: 42,
          marginBottom: 10,
        }}
      >
        <User size={15} color="#5a6b62" />
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Enter your full name"
          placeholderTextColor="#94a3b8"
          style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
        />
      </View>

      <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
        Email Address *
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 11,
          borderWidth: 1,
          borderColor: '#dce3df',
          paddingHorizontal: 11,
          height: 42,
          marginBottom: 10,
        }}
      >
        <Mail size={15} color="#5a6b62" />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="e.g. user@kigpi.gov.bd"
          placeholderTextColor="#94a3b8"
          keyboardType="email-address"
          autoCapitalize="none"
          style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
        />
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17' }}>Password *</Text>
        <Text style={{ fontSize: 10.5, color: '#5a6b62' }}>Min 8 chars</Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          borderRadius: 11,
          borderWidth: 1,
          borderColor: '#dce3df',
          paddingHorizontal: 11,
          height: 42,
          marginBottom: 10,
        }}
      >
        <Lock size={15} color="#5a6b62" />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••••••"
          placeholderTextColor="#94a3b8"
          secureTextEntry={!showPassword}
          style={{ flex: 1, marginLeft: 8, fontSize: 13, color: '#0f1f17' }}
        />
        <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 4 }}>
          {showPassword ? <EyeOff size={15} color="#5a6b62" /> : <Eye size={15} color="#5a6b62" />}
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1.2 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
            Phone
          </Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderRadius: 11,
              borderWidth: 1,
              borderColor: '#dce3df',
              paddingHorizontal: 10,
              height: 42,
            }}
          >
            <Phone size={14} color="#5a6b62" />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+88017..."
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
              style={{ flex: 1, marginLeft: 6, fontSize: 12.5, color: '#0f1f17' }}
            />
          </View>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 4 }}>
            Gender
          </Text>
          <TouchableOpacity
            onPress={onOpenGenderPicker}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderRadius: 11,
              borderWidth: 1,
              borderColor: '#dce3df',
              paddingHorizontal: 11,
              height: 42,
            }}
          >
            <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600' }}>
              {GENDERS.find((g) => g.value === gender)?.label}
            </Text>
            <ChevronDown size={14} color="#5a6b62" />
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        onPress={onNext}
        activeOpacity={0.85}
        style={{
          backgroundColor: '#0a4b32',
          borderRadius: 11,
          height: 44,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 8 }}>
          Continue to Campus Details
        </Text>
        <ArrowRight size={16} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
};
