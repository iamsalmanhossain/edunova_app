import React from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { TeacherStudentItem } from '@/types';
import { GraduationCap, MapPin, Phone, ShieldCheck, X } from 'lucide-react-native';

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function formatShift(shift?: string | null): string {
  if (!shift) return '1st Shift';
  return shift.includes('SECOND') ? '2nd Shift' : '1st Shift';
}

interface StudentDetailModalProps {
  student: TeacherStudentItem | null;
  onClose: () => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({ student, onClose }) => {
  const { height: windowHeight } = useWindowDimensions();

  return (
    <Modal visible={Boolean(student)} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 16,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        {student && (
          <View
            style={{
              width: '100%',
              maxWidth: 460,
              maxHeight: Math.round(windowHeight * 0.85),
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
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <GraduationCap size={20} color="#0a4b32" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                    {student.user?.name}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                    Roll #{student.rollNo} • {getOrdinal(student.semester)} Sem
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={onClose}>
                <X size={18} color="#5a6b62" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ padding: 16, gap: 10 }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
            >
              <View
                style={{
                  backgroundColor: '#f8faf9',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 8,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                  ACADEMIC INFORMATION
                </Text>
                <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '700' }}>
                  Registration No: {student.registrationNo || '—'}
                </Text>
                <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '700' }}>
                  Shift: {formatShift(student.shift)} • Session: {student.session || '—'}
                </Text>
                <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '700' }}>
                  Blood Group: {student.bloodGroup || '—'} • Gender: {student.gender || '—'}
                </Text>
              </View>

              <View
                style={{
                  backgroundColor: '#f8faf9',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 8,
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
                  CONTACT &amp; GUARDIAN
                </Text>
                <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600' }}>
                  Email: {student.user?.email || '—'}
                </Text>
                <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600' }}>
                  Phone: {student.user?.phone || '—'}
                </Text>
                {!!student.guardianName && (
                  <Text style={{ fontSize: 12.5, color: '#0f1f17', fontWeight: '600' }}>
                    Guardian: {student.guardianName}{' '}
                    {student.guardianPhone ? `(${student.guardianPhone})` : ''}
                  </Text>
                )}
                {!!student.address && (
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                    <MapPin size={14} color="#5a6b62" style={{ marginTop: 2 }} />
                    <Text style={{ fontSize: 12, color: '#5a6b62', flex: 1 }}>
                      {student.address}
                    </Text>
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                {!!student.user?.phone && (
                  <TouchableOpacity
                    onPress={() => void Linking.openURL(`tel:${student.user.phone}`)}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: '#0a4b32',
                      borderRadius: 11,
                      paddingVertical: 11,
                    }}
                  >
                    <Phone size={14} color="#ffffff" />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                      Call Student
                    </Text>
                  </TouchableOpacity>
                )}
                {!!student.guardianPhone && (
                  <TouchableOpacity
                    onPress={() => void Linking.openURL(`tel:${student.guardianPhone}`)}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: '#ecfdf5',
                      borderWidth: 1,
                      borderColor: '#cce5d8',
                      borderRadius: 11,
                      paddingVertical: 11,
                    }}
                  >
                    <ShieldCheck size={14} color="#0a4b32" />
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0a4b32' }}>
                      Call Guardian
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        )}
      </View>
    </Modal>
  );
};
