import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AlertCircle, Check, X } from 'lucide-react-native';
import { getOrdinalSemesterLabel } from '@/utils/cgpa';

interface SemesterGpaModalProps {
  visible: boolean;
  semester: number | null;
  initialGpa?: number;
  initialIsReferred?: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (semester: number, gpa: number, isReferred: boolean) => void;
}

export const SemesterGpaModal: React.FC<SemesterGpaModalProps> = ({
  visible,
  semester,
  initialGpa,
  initialIsReferred = false,
  isSaving,
  onClose,
  onSave,
}) => {
  const [gpaText, setGpaText] = useState(initialGpa != null ? initialGpa.toFixed(2) : '');
  const [isReferred, setIsReferred] = useState(initialIsReferred);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = () => {
    if (semester == null) return;
    const parsed = Number.parseFloat(gpaText.trim());
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 4) {
      setErrorMsg('Please enter a valid GPA between 0.00 and 4.00.');
      return;
    }
    setErrorMsg(null);
    onSave(semester, Math.round(parsed * 100) / 100, isReferred);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.5)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
      >
        <Pressable
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          onPress={onClose}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 400,
            backgroundColor: '#ffffff',
            borderRadius: 22,
            padding: 20,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}
          >
            <View>
              <Text style={{ fontSize: 17, fontWeight: '900', color: '#0f1f17' }}>
                {initialGpa != null ? 'Edit' : 'Add'}{' '}
                {semester != null ? `${getOrdinalSemesterLabel(semester)} Semester` : 'Semester'} GPA
              </Text>
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                Enter your semester GPA on a 4.00 scale
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: '#f4f6f5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17', marginBottom: 6 }}>
            GPA (0.00 – 4.00)
          </Text>
          <TextInput
            value={gpaText}
            onChangeText={(text) => {
              setGpaText(text);
              if (errorMsg) setErrorMsg(null);
            }}
            keyboardType="decimal-pad"
            placeholder="e.g. 3.50"
            placeholderTextColor="#94a3b8"
            maxLength={5}
            style={{
              backgroundColor: '#f8faf9',
              borderWidth: 1.5,
              borderColor: errorMsg ? '#ef4444' : '#d1ddd6',
              borderRadius: 14,
              paddingHorizontal: 14,
              paddingVertical: 12,
              fontSize: 16,
              fontWeight: '700',
              color: '#0f1f17',
              marginBottom: 12,
            }}
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8faf9',
              borderRadius: 14,
              padding: 12,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              marginBottom: 12,
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                Referred / Backlog
              </Text>
              <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                Mark if this semester has any referred subject
              </Text>
            </View>
            <Switch
              value={isReferred}
              onValueChange={setIsReferred}
              trackColor={{ false: '#cbd5e1', true: '#f59e0b' }}
              thumbColor="#ffffff"
            />
          </View>

          {errorMsg && (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#fef2f2',
                borderRadius: 10,
                padding: 10,
                marginBottom: 12,
              }}
            >
              <AlertCircle size={15} color="#dc2626" />
              <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>{errorMsg}</Text>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
            <TouchableOpacity
              onPress={onClose}
              disabled={isSaving}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: '#f4f6f5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#5a6b62' }}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={isSaving}
              style={{
                flex: 1.4,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: '#0a4b32',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                opacity: isSaving ? 0.7 : 1,
              }}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Check size={16} color="#ffffff" />
                  <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
                    Save GPA
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
