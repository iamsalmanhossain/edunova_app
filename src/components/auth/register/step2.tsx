import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Institute, ShiftType } from '@/types';
import { ArrowLeft, ArrowRight, Building2, ChevronDown, Clock, GraduationCap } from 'lucide-react-native';

interface RegisterStep2Props {
  instituteId: string;
  selectedInstitute?: Institute;
  selectedDepartment?: { id: string; name: string; code: string };
  loadingDepts: boolean;
  shift: ShiftType;
  setShift: (s: ShiftType) => void;
  onOpenInstitutePicker: () => void;
  onOpenDepartmentPicker: () => void;
  onBack: () => void;
  onNext: () => void;
}

export const RegisterStep2: React.FC<RegisterStep2Props> = ({
  instituteId,
  selectedInstitute,
  selectedDepartment,
  loadingDepts,
  shift,
  setShift,
  onOpenInstitutePicker,
  onOpenDepartmentPicker,
  onBack,
  onNext,
}) => {
  return (
    <View>
      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
        Academic Institute *
      </Text>
      <TouchableOpacity
        onPress={onOpenInstitutePicker}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#dce3df',
          paddingHorizontal: 12,
          height: 48,
          marginBottom: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
          <Building2 size={16} color="#5a6b62" />
          <Text
            numberOfLines={1}
            style={{
              marginLeft: 9,
              fontSize: 13,
              color: selectedInstitute ? '#0f1f17' : '#94a3b8',
              fontWeight: selectedInstitute ? '600' : '400',
            }}
          >
            {selectedInstitute ? selectedInstitute.name : '-- Select an Academic Institute * --'}
          </Text>
        </View>
        <ChevronDown size={16} color="#5a6b62" />
      </TouchableOpacity>

      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
        Department / Program *
      </Text>
      <TouchableOpacity
        onPress={onOpenDepartmentPicker}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderRadius: 12,
          borderWidth: 1,
          borderColor: '#dce3df',
          backgroundColor: !instituteId ? '#f8fafc' : '#ffffff',
          paddingHorizontal: 12,
          height: 48,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
          <GraduationCap size={16} color="#5a6b62" />
          <Text
            numberOfLines={1}
            style={{
              marginLeft: 9,
              fontSize: 13,
              color: selectedDepartment ? '#0f1f17' : '#94a3b8',
              fontWeight: selectedDepartment ? '600' : '400',
            }}
          >
            {loadingDepts
              ? 'Loading departments...'
              : selectedDepartment
                ? `${selectedDepartment.name} (${selectedDepartment.code})`
                : instituteId
                  ? '-- Select Department / Program --'
                  : '-- Please select an institute first --'}
          </Text>
        </View>
        <ChevronDown size={16} color="#5a6b62" />
      </TouchableOpacity>
      <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 5, marginBottom: 16 }}>
        Select an academic institute above to load its offered departments.
      </Text>

      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', marginBottom: 8 }}>
        Academic Shift *
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 22 }}>
        <TouchableOpacity
          onPress={() => setShift('FIRST_SHIFT')}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            borderRadius: 14,
            borderWidth: shift === 'FIRST_SHIFT' ? 1.5 : 1,
            borderColor: shift === 'FIRST_SHIFT' ? '#0a4b32' : '#dce3df',
            backgroundColor: shift === 'FIRST_SHIFT' ? '#f0f7f3' : '#ffffff',
          }}
        >
          <Clock
            size={16}
            color={shift === 'FIRST_SHIFT' ? '#0a4b32' : '#5a6b62'}
            style={{ marginRight: 8 }}
          />
          <View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>First Shift</Text>
            <Text style={{ fontSize: 10, color: '#5a6b62' }}>Morning Schedule</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setShift('SECOND_SHIFT')}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            padding: 12,
            borderRadius: 14,
            borderWidth: shift === 'SECOND_SHIFT' ? 1.5 : 1,
            borderColor: shift === 'SECOND_SHIFT' ? '#0a4b32' : '#dce3df',
            backgroundColor: shift === 'SECOND_SHIFT' ? '#f0f7f3' : '#ffffff',
          }}
        >
          <Clock
            size={16}
            color={shift === 'SECOND_SHIFT' ? '#0a4b32' : '#5a6b62'}
            style={{ marginRight: 8 }}
          />
          <View>
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>Second Shift</Text>
            <Text style={{ fontSize: 10, color: '#5a6b62' }}>Afternoon Schedule</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          onPress={onBack}
          style={{
            flex: 0.9,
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
          onPress={onNext}
          style={{
            flex: 1.6,
            backgroundColor: '#0a4b32',
            borderRadius: 12,
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginRight: 6 }}>
            Continue to Profile
          </Text>
          <ArrowRight size={15} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </View>
  );
};
