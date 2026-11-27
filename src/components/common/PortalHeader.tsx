import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Href } from 'expo-router';
import { Bell, GraduationCap, User as UserIcon } from 'lucide-react-native';
import { commonService } from '@/services/portalApis';
import { useAuthStore } from '@/store/authStore';
import { NotificationModal } from '@/components/common/NotificationModal';

interface PortalHeaderProps {
  portalLabel?: string;
  profileRoute?: Href;
  resultsRoute?: Href;
  diaryRoute?: Href;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  portalLabel = 'Student Portal',
  profileRoute = '/(student)/profile',
  resultsRoute = '/(student)/results',
  diaryRoute = '/(student)/diary',
}) => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [notifOpen, setNotifOpen] = useState(false);

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    []
  );

  const {
    data: notifData,
    isLoading: loadingNotifs,
    refetch: refetchNotifs,
  } = useQuery({
    queryKey: ['portal-notifications', portalLabel],
    queryFn: () => commonService.getNotifications({ limit: 30 }),
    enabled: notifOpen,
  });

  const { data: unreadCountData } = useQuery({
    queryKey: ['portal-notifications-unread', portalLabel],
    queryFn: () => commonService.getUnreadCount(),
    refetchInterval: 30000,
  });

  const invalidateNotifs = () => {
    queryClient.invalidateQueries({ queryKey: ['portal-notifications'] });
    queryClient.invalidateQueries({ queryKey: ['portal-notifications-unread'] });
  };

  const markReadMutation = useMutation({
    mutationFn: (id: string) => commonService.markNotificationAsRead(id),
    onSuccess: invalidateNotifs,
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => commonService.markAllNotificationsAsRead(),
    onSuccess: invalidateNotifs,
  });

  const deleteNotifMutation = useMutation({
    mutationFn: (id: string) => commonService.deleteNotification(id),
    onSuccess: invalidateNotifs,
  });

  const notifications = notifData?.items || [];
  const unreadCount = unreadCountData ?? notifData?.unreadCount ?? 0;

  return (
    <>
      <View
        style={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 10,
          paddingHorizontal: 2,
          backgroundColor: '#fcfdfc',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              backgroundColor: '#0a4b32',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GraduationCap size={20} color="#c48b28" />
          </View>
          <View>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
              bd<Text style={{ color: '#0a4b32' }}>EduNova</Text>
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#5a6b62' }}>
              {portalLabel} • {todayLabel}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity
            onPress={() => {
              setNotifOpen(true);
              void refetchNotifs();
            }}
            activeOpacity={0.85}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              backgroundColor: '#ffffff',
              borderWidth: 1,
              borderColor: '#e2e8e4',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <Bell size={20} color="#0a4b32" />
            {unreadCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  minWidth: 18,
                  height: 18,
                  borderRadius: 9,
                  backgroundColor: '#dc2626',
                  borderWidth: 1.5,
                  borderColor: '#ffffff',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '900', color: '#ffffff' }}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.navigate(profileRoute)}
            activeOpacity={0.85}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: '#ecfdf5',
              borderWidth: 1.5,
              borderColor: '#cce5d8',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {user?.avatarUrl ? (
              <Image
                source={{ uri: user.avatarUrl }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            ) : (
              <UserIcon size={20} color="#0a4b32" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <NotificationModal
        visible={notifOpen}
        onClose={() => setNotifOpen(false)}
        notifications={notifications}
        unreadCount={unreadCount}
        loading={loadingNotifs}
        onMarkAsRead={(id) => markReadMutation.mutate(id)}
        onNotificationPress={(item) => {
          setNotifOpen(false);
          if (item.type === 'RESULT_PUBLISHED') {
            router.push(resultsRoute);
          } else if (
            item.type === 'LECTURE_NOTE_ADDED' ||
            item.type === 'DIARY_ENTRY_ADDED' ||
            item.type === 'EXAM_ANNOUNCED'
          ) {
            router.push(diaryRoute);
          }
        }}
        onMarkAllRead={() => markAllReadMutation.mutate()}
        onDelete={(id) => deleteNotifMutation.mutate(id)}
        markingAll={markAllReadMutation.isPending}
      />
    </>
  );
};
