import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AcademicNotification } from '@/types';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCheck,
  FileText,
  Trash2,
  X,
} from 'lucide-react-native';
import { Skeleton } from '@/components/common/Skeleton';

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
  notifications: AcademicNotification[];
  unreadCount: number;
  loading: boolean;
  onMarkAsRead: (id: string) => void;
  onNotificationPress?: (item: AcademicNotification) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  markingAll?: boolean;
}

function NotificationTypeIcon({ type }: { type: AcademicNotification['type'] }) {
  switch (type) {
    case 'RESULT_PUBLISHED':
      return <Award size={15} color="#c48b28" />;
    case 'EXAM_ANNOUNCED':
      return <Calendar size={15} color="#b45309" />;
    case 'LECTURE_NOTE_ADDED':
      return <FileText size={15} color="#0a4b32" />;
    case 'DIARY_ENTRY_ADDED':
      return <BookOpen size={15} color="#0a4b32" />;
    default:
      return <Bell size={15} color="#0a4b32" />;
  }
}

export function NotificationModal({
  visible,
  onClose,
  notifications,
  unreadCount,
  loading,
  onMarkAsRead,
  onNotificationPress,
  onMarkAllRead,
  onDelete,
  markingAll = false,
}: NotificationModalProps) {
  const insets = useSafeAreaInsets();
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(-12)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    if (!visible) return;
    opacityAnim.setValue(0);
    translateYAnim.setValue(-12);
    scaleAnim.setValue(0.94);

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 190,
          easing: Easing.out(Easing.cubic),
          useNativeDriver,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 95,
          useNativeDriver,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 95,
          useNativeDriver,
        }),
      ]).start();
    }, 15);

    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.25)',
          alignItems: 'flex-end',
          paddingTop: insets.top + 58,
          paddingRight: 10,
          paddingLeft: 10,
        }}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
          style={{ width: '100%', maxWidth: 380 }}
        >
          <Animated.View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              maxHeight: 460,
              borderWidth: 1,
              borderColor: '#dce3df',
              shadowColor: '#0f1f17',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.18,
              shadowRadius: 22,
              elevation: 12,
              opacity: opacityAnim,
              transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: '#f1f5f9',
                backgroundColor: '#fcfdfc',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    backgroundColor: '#ecfdf5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bell size={16} color="#0a4b32" />
                </View>
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                    Notifications
                  </Text>
                  <Text style={{ fontSize: 10.5, color: '#5a6b62' }}>
                    {unreadCount > 0 ? `${unreadCount} unread updates` : 'All caught up'}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {unreadCount > 0 && (
                  <TouchableOpacity
                    onPress={onMarkAllRead}
                    disabled={markingAll}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#f0f7f3',
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 8,
                    }}
                  >
                    {markingAll ? (
                      <ActivityIndicator size="small" color="#0a4b32" />
                    ) : (
                      <>
                        <CheckCheck size={13} color="#0a4b32" />
                        <Text
                          style={{
                            fontSize: 10.5,
                            fontWeight: '800',
                            color: '#0a4b32',
                            marginLeft: 4,
                          }}
                        >
                          Read All
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={onClose}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: '#f4f6f5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={14} color="#0f1f17" />
                </TouchableOpacity>
              </View>
            </View>

            {/* Body */}
            <ScrollView contentContainerStyle={{ padding: 12 }} bounces={false}>
              {loading ? (
                <View style={{ gap: 8 }}>
                  {[0, 1, 2].map((i) => (
                    <View
                      key={i}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: '#eef2ef',
                        gap: 7,
                      }}
                    >
                      <Skeleton width="60%" height={13} borderRadius={6} />
                      <Skeleton width="95%" height={11} borderRadius={6} />
                      <Skeleton width="40%" height={9} borderRadius={6} />
                    </View>
                  ))}
                </View>
              ) : notifications.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 30 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: '#f0f7f3',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <Bell size={22} color="#0a4b32" />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                    No Notifications Yet
                  </Text>
                  <Text
                    style={{
                      fontSize: 11.5,
                      color: '#5a6b62',
                      textAlign: 'center',
                      marginTop: 4,
                      paddingHorizontal: 18,
                    }}
                  >
                    Result publications, class diary updates, and exam alerts will appear here.
                  </Text>
                </View>
              ) : (
                notifications.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      if (!item.isRead) onMarkAsRead(item.id);
                      if (onNotificationPress) onNotificationPress(item);
                    }}
                    style={{
                      backgroundColor: item.isRead ? '#ffffff' : '#f0f7f3',
                      borderRadius: 12,
                      padding: 11,
                      marginBottom: 8,
                      borderWidth: 1,
                      borderColor: item.isRead ? '#e2e8e4' : '#a7f3d0',
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: 9,
                    }}
                  >
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 9,
                        backgroundColor: item.isRead ? '#f4f6f5' : '#ffffff',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginTop: 1,
                      }}
                    >
                      <NotificationTypeIcon type={item.type} />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                        {!item.isRead && (
                          <View
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: '#0a4b32',
                            }}
                          />
                        )}
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: 13,
                            fontWeight: item.isRead ? '700' : '800',
                            color: '#0f1f17',
                            flex: 1,
                          }}
                        >
                          {item.title}
                        </Text>
                      </View>

                      <Text
                        style={{
                          fontSize: 11.5,
                          color: '#3c4e45',
                          marginTop: 2,
                          lineHeight: 16,
                        }}
                      >
                        {item.message}
                      </Text>

                      <Text style={{ fontSize: 10, color: '#7b8b84', marginTop: 4 }}>
                        {item.senderName} • {item.createdAt?.split('T')[0]}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => onDelete(item.id)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={{ padding: 3 }}
                    >
                      <Trash2 size={13} color="#94a3b8" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </Animated.View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}
