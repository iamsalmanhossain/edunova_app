import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Alert,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '../../services/portalApis';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Edit3,
  X,
  Save,
} from 'lucide-react-native';

interface SessionBreakdownModalProps {
  sessionId: string | null;
  onClose: () => void;
  onUpdated?: () => void;
}

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export const SessionBreakdownModal: React.FC<SessionBreakdownModalProps> = ({
  sessionId,
  onClose,
  onUpdated,
}) => {
  const queryClient = useQueryClient();
  const { height: windowHeight } = useWindowDimensions();
  const [editing, setEditing] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, 'PRESENT' | 'ABSENT'>>({});

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['teacher-session-detail', sessionId],
    queryFn: () => teacherApi.getSessionDetails(sessionId!),
    enabled: Boolean(sessionId),
  });

  const session = data?.session;
  const records = session?.records || [];

  useEffect(() => {
    setEditing(false);
    if (records.length > 0) {
      const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
      records.forEach((r) => {
        next[r.student.id] = r.status;
      });
      setStatusMap(next);
    }
  }, [sessionId, records.length]);

  const updateMutation = useMutation({
    mutationFn: () =>
      teacherApi.updateAttendanceSession(sessionId!, {
        remarks: session?.remarks || undefined,
        records: records.map((r) => ({
          studentId: r.student.id,
          status: statusMap[r.student.id] || r.status,
          remarks: r.remarks || undefined,
        })),
      }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['teacher-session-detail', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['teacher-att-history'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-attendance-stats'] });
      onUpdated?.();
    },
    onError: (err) => {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update attendance.'
      );
    },
  });

  const presentCount = records.filter((r) => (statusMap[r.student.id] || r.status) === 'PRESENT').length;
  const absentCount = records.length - presentCount;
  const rate = records.length > 0 ? Math.round((presentCount / records.length) * 100) : 0;

  return (
    <Modal visible={Boolean(sessionId)} transparent animationType="fade" onRequestClose={onClose}>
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
            maxWidth: 520,
            maxHeight: Math.round(windowHeight * 0.86),
            backgroundColor: '#ffffff',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: '#ecfdf5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Calendar size={18} color="#0a4b32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
                  Attendance Session Breakdown
                </Text>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                  Date: {session?.date?.split('T')[0] || '—'} • {session?.type || 'THEORY'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} color="#334155" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="small" color="#0a4b32" />
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
                Loading session roster...
              </Text>
            </View>
          ) : isError || !session ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 12.5, color: '#dc2626', textAlign: 'center' }}>
                {error instanceof Error ? error.message : 'Unable to load session details.'}
              </Text>
            </View>
          ) : (
            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ padding: 16, gap: 14 }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
            >
              {/* Summary Info Card */}
              <View
                style={{
                  backgroundColor: '#f8faf9',
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                      SUBJECT
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17', marginTop: 2 }}
                    >
                      {session.subject.code} - {session.subject.name}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                      SEMESTER &amp; TYPE
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17', marginTop: 2 }}>
                      {getOrdinal(session.semester)} Sem • {session.type}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                      STUDENTS
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17', marginTop: 2 }}>
                      {records.length} Enrolled
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
                      ATTENDANCE RATE
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '900', color: '#047857', marginTop: 2 }}>
                      {rate}% ({presentCount} Present • {absentCount} Absent)
                    </Text>
                  </View>
                </View>
              </View>

              {/* Roster Header + Edit Toggle */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#0f1f17' }}>
                  ROLL CALL ROSTER ({records.length})
                </Text>

                {editing ? (
                  <TouchableOpacity
                    onPress={() => updateMutation.mutate()}
                    disabled={updateMutation.isPending}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: '#0a4b32',
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 10,
                    }}
                  >
                    {updateMutation.isPending ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <Save size={13} color="#ffffff" />
                    )}
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#ffffff' }}>
                      Save Changes
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => setEditing(true)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#0a4b32',
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 10,
                    }}
                  >
                    <Edit3 size={13} color="#0a4b32" />
                    <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                      Edit Attendance
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* Roster List */}
              <View
                style={{
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                {records.map((rec, idx) => {
                  const st = statusMap[rec.student.id] || rec.status;
                  const isPresent = st === 'PRESENT';
                  return (
                    <View
                      key={rec.id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafcfb',
                        borderTopWidth: idx === 0 ? 0 : 1,
                        borderTopColor: '#edf2ef',
                        gap: 10,
                      }}
                    >
                      <Text style={{ width: 68, fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                        {rec.student.rollNo}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={{ flex: 1, fontSize: 12.5, fontWeight: '700', color: '#0f1f17' }}
                      >
                        {rec.student.user?.name || 'Student'}
                      </Text>
                      <TouchableOpacity
                        disabled={!editing}
                        onPress={() => {
                          void Haptics.selectionAsync().catch(() => {});
                          setStatusMap((prev) => ({
                            ...prev,
                            [rec.student.id]: isPresent ? 'ABSENT' : 'PRESENT',
                          }));
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          backgroundColor: isPresent ? '#ecfdf5' : '#fff1f2',
                          borderWidth: editing ? 1 : 0,
                          borderColor: isPresent ? '#10b981' : '#f43f5e',
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 999,
                        }}
                      >
                        {isPresent ? (
                          <CheckCircle2 size={12} color="#047857" />
                        ) : (
                          <XCircle size={12} color="#be123c" />
                        )}
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: isPresent ? '#047857' : '#be123c',
                          }}
                        >
                          {st}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}

          {/* Footer */}
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: '#f1f5f9',
              flexDirection: 'row',
              justifyContent: 'flex-end',
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                backgroundColor: '#ffffff',
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 10,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
