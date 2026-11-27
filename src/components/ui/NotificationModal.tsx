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
import { AcademicNotification } from '../../types';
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
import { Skeleton } from './Skeleton';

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
