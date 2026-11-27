import React from 'react';
import { ActivityIndicator, Image, Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { Camera, Trash2, User as UserIcon, X } from 'lucide-react-native';

interface ProfilePhotoModalProps {
  visible: boolean;
  onClose: () => void;
  avatarUrl: string | null;
  uploadingAvatar: boolean;
  isUpdating: boolean;
  onPickAndUpload: () => void;
  onRemoveAvatar: () => void;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  visible,
  onClose,
  avatarUrl,
  uploadingAvatar,
  isUpdating,
  onPickAndUpload,
  onRemoveAvatar,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.72)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 20,
        }}
      >
        <Pressable
          onPress={() => {}}
          style={{
            width: '100%',
            maxWidth: 360,
            backgroundColor: '#ffffff',
            borderRadius: 24,
            padding: 20,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View
            style={{
              width: '100%',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>Profile Photo</Text>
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

          <View
            style={{
              width: 190,
              height: 190,
              borderRadius: 95,
              backgroundColor: '#f0f7f3',
              borderWidth: 3,
              borderColor: '#cce5d8',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              marginBottom: 18,
            }}
          >
            {uploadingAvatar ? (
              <ActivityIndicator size="large" color="#0a4b32" />
            ) : avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <UserIcon size={76} color="#0a4b32" />
            )}
          </View>

          <View style={{ width: '100%', gap: 10 }}>
            <TouchableOpacity
              onPress={onPickAndUpload}
              disabled={uploadingAvatar || isUpdating}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#0a4b32',
                paddingVertical: 12,
                borderRadius: 12,
                gap: 8,
              }}
            >
              <Camera size={16} color="#ffffff" />
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                {avatarUrl ? 'Change Profile Photo' : 'Upload Profile Photo'}
              </Text>
            </TouchableOpacity>

            {!!avatarUrl && (
              <TouchableOpacity
                onPress={onRemoveAvatar}
                disabled={isUpdating}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#fff1f2',
                  paddingVertical: 11,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#fecdd3',
                  gap: 6,
                }}
              >
                <Trash2 size={15} color="#be123c" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#be123c' }}>
                  Remove Photo
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
