import React from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ShiftType } from '@/types';
import { ArrowLeft, ChevronDown, FileText, UserPlus } from 'lucide-react-native';

const SEMESTERS = [
  { value: 1, label: '1st Semester' },
  { value: 2, label: '2nd Semester' },
  { value: 3, label: '3rd Semester' },
  { value: 4, label: '4th Semester' },
  { value: 5, label: '5th Semester' },
  { value: 6, label: '6th Semester' },
  { value: 7, label: '7th Semester' },
  { value: 8, label: '8th Semester' },
];

interface RegisterStep3Props {
  role: 'student' | 'teacher';
  name: string;
  shift: ShiftType;
  rollNo: string;
  setRollNo: (v: string) => void;
  registrationNo: string;
  setRegistrationNo: (v: string) => void;
  semester: number;
  onOpenSemesterPicker: () => void;
  session: string;
  setSession: (v: string) => void;
  designation: string;
  setDesignation: (v: string) => void;
  qualification: string;
  setQualification: (v: string) => void;
  loading: boolean;
  onBack: () => void;
  onSubmit: () => void;
}

export const RegisterStep3: React.FC<RegisterStep3Props> = ({
  role,
  name,
  shift,
  rollNo,
  setRollNo,
  registrationNo,
  setRegistrationNo,
  semester,
  onOpenSemesterPicker,
  session,
  setSession,
  designation,
  setDesignation,
  qualification,
  setQualification,
  loading,
  onBack,
  onSubmit,
}) => {
  return (
    <View>
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 16,
          padding: 14,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          marginBottom: 14,
        }}
      >
        {role === 'student' ? (
          <>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                  Roll Number *
                </Text>
                <TextInput
                  value={rollNo}
                  onChangeText={setRollNo}
                  placeholder="e.g. 619820"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 42,
                    fontSize: 13,
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                  Registration No
                </Text>
                <TextInput
                  value={registrationNo}
                  onChangeText={setRegistrationNo}
                  placeholder="e.g. 1502123456"
                  placeholderTextColor="#94a3b8"
                  keyboardType="number-pad"
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 42,
                    fontSize: 13,
                    color: '#0f1f17',
                  }}
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                  Semester *
                </Text>
                <TouchableOpacity
                  onPress={onOpenSemesterPicker}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 42,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: '#0f1f17' }}>
                    {SEMESTERS.find((s) => s.value === semester)?.label}
                  </Text>
                  <ChevronDown size={14} color="#5a6b62" />
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
                  Academic Session
                </Text>
                <TextInput
                  value={session}
                  onChangeText={setSession}
                  placeholder="e.g. 2022-2023"
                  placeholderTextColor="#94a3b8"
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    paddingHorizontal: 10,
                    height: 42,
                    fontSize: 13,
                    color: '#0f1f17',
                  }}
                />
              </View>
            </View>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
              Designation *
            </Text>
            <TextInput
              value={designation}
              onChangeText={setDesignation}
              placeholder="e.g. Senior Instructor"
              placeholderTextColor="#94a3b8"
              style={{
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 44,
                fontSize: 13,
                color: '#0f1f17',
                marginBottom: 12,
              }}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 5 }}>
              Academic Qualification
            </Text>
            <TextInput
              value={qualification}
              onChangeText={setQualification}
              placeholder="e.g. B.Sc. in Computer Science & Engineering"
              placeholderTextColor="#94a3b8"
              style={{
                borderRadius: 10,
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 12,
                height: 44,
                fontSize: 13,
                color: '#0f1f17',
              }}
            />
          </>
        )}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#f8fafc',
          borderWidth: 1,
          borderColor: '#e2e8e4',
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          marginBottom: 18,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <FileText size={14} color="#0a4b32" />
          <Text
            numberOfLines={1}
            style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginLeft: 6 }}
          >
            {name.trim()} • {role}
          </Text>
        </View>
        <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>{shift}</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          onPress={onBack}
          style={{
            flex: 0.85,
            borderRadius: 12,
            height: 48,
            borderWidth: 1,
            borderColor: '#dce3df',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={15} color="#0f1f17" />
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginLeft: 5 }}>
            Back
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onSubmit}
          disabled={loading}
          style={{
            flex: 1.7,
            backgroundColor: '#0a4b32',
            borderRadius: 12,
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <>
              <UserPlus size={16} color="#ffffff" style={{ marginRight: 7 }} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}>
                Complete Registration
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};
