import React from 'react';
import { Alert, Modal, Pressable, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { X } from 'lucide-react-native';

interface PreEnrollModalProps {
  visible: boolean;
  semester: number;
  peName: string;
  setPeName: (v: string) => void;
  peRoll: string;
  setPeRoll: (v: string) => void;
  peReg: string;
  setPeReg: (v: string) => void;
  pePhone: string;
  setPePhone: (v: string) => void;
  isPending: boolean;
  onSubmit: () => void;
  onClose: () => void;
}

export const PreEnrollModal: React.FC<PreEnrollModalProps> = ({
  visible,
  semester,
  peName,
  setPeName,
  peRoll,
  setPeRoll,
  peReg,
  setPeReg,
  pePhone,
  setPePhone,
  isPending,
  onSubmit,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 18,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: '#ffffff',
            borderRadius: 22,
            padding: 18,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
              Pre-Enroll Student (Sem {semester})
            </Text>
            <TouchableOpacity onPress={onClose}>
              <X size={18} color="#334155" />
            </TouchableOpacity>
          </View>

          <TextInput
            value={peName}
            onChangeText={setPeName}
            placeholder="Student Full Name *"
            style={{
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 13,
            }}
          />
          <TextInput
            value={peRoll}
            onChangeText={setPeRoll}
            placeholder="Board Roll No *"
            keyboardType="numeric"
            style={{
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 13,
            }}
          />
          <TextInput
            value={peReg}
            onChangeText={setPeReg}
            placeholder="Registration No (Optional)"
            keyboardType="numeric"
            style={{
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 13,
            }}
          />
          <TextInput
            value={pePhone}
            onChangeText={setPePhone}
            placeholder="Phone No (Optional)"
            keyboardType="phone-pad"
            style={{
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontSize: 13,
            }}
          />

          <TouchableOpacity
            onPress={() => {
              if (!peName.trim() || !peRoll.trim()) {
                Alert.alert('Validation', 'Name and Roll No are required.');
                return;
              }
              onSubmit();
            }}
            disabled={isPending}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
              {isPending ? 'Enrolling...' : 'Pre-Enroll Student'}
            </Text>
          </TouchableOpacity>
        </View>
      </Pressable>
    </Modal>
  );
};
