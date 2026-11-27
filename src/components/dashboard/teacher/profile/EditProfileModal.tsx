import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { DatePickerField } from '@/components/common/DatePickerField';
import { GenderType, ShiftType } from '@/types';
import { Briefcase, X } from 'lucide-react-native';

const GENDER_OPTIONS: Array<{ value: GenderType; label: string }> = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
];

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  nameInput: string;
  setNameInput: (v: string) => void;
  phoneInput: string;
  setPhoneInput: (v: string) => void;
  designationInput: string;
  setDesignationInput: (v: string) => void;
  bloodGroupInput: string;
  setBloodGroupInput: (v: string) => void;
  qualificationInput: string;
  setQualificationInput: (v: string) => void;
  shiftInput: ShiftType;
  setShiftInput: (v: ShiftType) => void;
  genderInput: GenderType | undefined;
  setGenderInput: (v: GenderType) => void;
  dobInput: string;
  setDobInput: (v: string) => void;
  dojInput: string;
  setDojInput: (v: string) => void;
  bioInput: string;
  setBioInput: (v: string) => void;
  isSaving: boolean;
  onSave: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
  nameInput,
  setNameInput,
  phoneInput,
  setPhoneInput,
  designationInput,
  setDesignationInput,
  bloodGroupInput,
  setBloodGroupInput,
  qualificationInput,
  setQualificationInput,
  shiftInput,
  setShiftInput,
  genderInput,
  setGenderInput,
  dobInput,
  setDobInput,
  dojInput,
  setDojInput,
  bioInput,
  setBioInput,
  isSaving,
  onSave,
}) => {
  const { height: windowHeight } = useWindowDimensions();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 14,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={{
            width: '100%',
            maxWidth: 500,
            maxHeight: Math.round(windowHeight * 0.88),
            backgroundColor: '#ffffff',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <Briefcase size={18} color="#0a4b32" />
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Edit Faculty Profile
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={18} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            showsVerticalScrollIndicator
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Full Name *
              </Text>
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="Your full name"
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  height: 42,
                  fontSize: 13.5,
                  color: '#0f1f17',
                }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Phone Number
              </Text>
              <TextInput
                value={phoneInput}
                onChangeText={setPhoneInput}
                keyboardType="phone-pad"
                placeholder="01XXXXXXXXX"
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  height: 42,
                  fontSize: 13.5,
                  color: '#0f1f17',
                }}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Designation
                </Text>
                <TextInput
                  value={designationInput}
                  onChangeText={setDesignationInput}
                  placeholder="e.g. Junior Instructor"
                  style={{
                    backgroundColor: '#fafcfb',
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    height: 42,
                    fontSize: 13,
                    color: '#0f1f17',
                  }}
                />
              </View>

              <View style={{ flex: 0.7 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Blood Group
                </Text>
                <TextInput
                  value={bloodGroupInput}
                  onChangeText={setBloodGroupInput}
                  placeholder="e.g. B+"
                  style={{
                    backgroundColor: '#fafcfb',
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    height: 42,
                    fontSize: 13,
                    color: '#0f1f17',
                  }}
                />
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Qualification
              </Text>
              <TextInput
                value={qualificationInput}
                onChangeText={setQualificationInput}
                placeholder="e.g. B.Sc in CSE"
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  height: 42,
                  fontSize: 13.5,
                  color: '#0f1f17',
                }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
                Teaching Shift
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(
                  [
                    { value: 'FIRST_SHIFT', label: '1st Shift (Morning)' },
                    { value: 'SECOND_SHIFT', label: '2nd Shift (Day)' },
                  ] as const
                ).map((sh) => {
                  const active = shiftInput === sh.value;
                  return (
                    <TouchableOpacity
                      key={sh.value}
                      onPress={() => setShiftInput(sh.value)}
                      style={{
                        flex: 1,
                        paddingVertical: 9,
                        borderRadius: 10,
                        alignItems: 'center',
                        backgroundColor: active ? '#ecfdf5' : '#fafcfb',
                        borderWidth: 1,
                        borderColor: active ? '#0a4b32' : '#dce3df',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: active ? '#0a4b32' : '#5a6b62',
                        }}
                      >
                        {sh.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
                Gender
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {GENDER_OPTIONS.map((g) => {
                  const active = genderInput === g.value;
                  return (
                    <TouchableOpacity
                      key={g.value}
                      onPress={() => setGenderInput(g.value)}
                      style={{
                        flex: 1,
                        paddingVertical: 9,
                        borderRadius: 10,
                        alignItems: 'center',
                        backgroundColor: active ? '#ecfdf5' : '#fafcfb',
                        borderWidth: 1,
                        borderColor: active ? '#0a4b32' : '#dce3df',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '800',
                          color: active ? '#0a4b32' : '#5a6b62',
                        }}
                      >
                        {g.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Date of Birth
                </Text>
                <DatePickerField
                  value={dobInput}
                  onChange={setDobInput}
                  placeholder="Select DOB"
                  clearable
                  compact
                  style={{ backgroundColor: '#fafcfb', height: 42 }}
                />
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Date of Joining
                </Text>
                <DatePickerField
                  value={dojInput}
                  onChange={setDojInput}
                  placeholder="Select joining date"
                  clearable
                  compact
                  style={{ backgroundColor: '#fafcfb', height: 42 }}
                />
              </View>
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Bio
              </Text>
              <TextInput
                value={bioInput}
                onChangeText={setBioInput}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                placeholder="Short faculty bio or specialization..."
                style={{
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  padding: 12,
                  minHeight: 80,
                  fontSize: 13,
                  color: '#0f1f17',
                }}
              />
            </View>

            <TouchableOpacity
              disabled={isSaving}
              onPress={onSave}
              style={{
                marginTop: 4,
                backgroundColor: '#0a4b32',
                borderRadius: 12,
                height: 46,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: isSaving ? 0.6 : 1,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '900', color: '#ffffff' }}>
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
