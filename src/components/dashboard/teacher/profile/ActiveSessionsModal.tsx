import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { ActiveSession } from '@/types';
import { Smartphone, User as UserIcon, X } from 'lucide-react-native';

interface ActiveSessionsModalProps {
  visible: boolean;
  onClose: () => void;
  loadingSessions: boolean;
  sessions: ActiveSession[];
  onRevoke: (id: string) => void;
}

export const ActiveSessionsModal: React.FC<ActiveSessionsModalProps> = ({
  visible,
  onClose,
  loadingSessions,
  sessions,
  onRevoke,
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
          padding: 16,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={{
            width: '100%',
            maxWidth: 460,
            maxHeight: Math.round(windowHeight * 0.78),
            backgroundColor: '#ffffff',
            borderRadius: 22,
            padding: 16,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <UserIcon size={18} color="#0a4b32" />
              <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                Active Sessions
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={18} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator nestedScrollEnabled>
            {loadingSessions ? (
              <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#0a4b32" />
              </View>
            ) : sessions.length === 0 ? (
              <Text style={{ fontSize: 12.5, color: '#5a6b62', textAlign: 'center', padding: 18 }}>
                No active sessions found.
              </Text>
            ) : (
              sessions.map((s) => (
                <View
                  key={s.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#f8faf9',
                    borderRadius: 12,
                    padding: 12,
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                    marginBottom: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <Smartphone size={18} color="#0a4b32" />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                        {[s.device, s.browser].filter(Boolean).join(' • ') || 'Mobile / Web Session'}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                        {s.ipAddress || 'Unknown IP'} {s.isCurrent ? '• Current Device' : ''}
                      </Text>
                    </View>
                  </View>
                  {!s.isCurrent && (
                    <TouchableOpacity
                      onPress={() => onRevoke(s.id)}
                      style={{
                        backgroundColor: '#fff1f2',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#be123c' }}>Revoke</Text>
                    </TouchableOpacity>
                  )}
                </View>
              ))
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
