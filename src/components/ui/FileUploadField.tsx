import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Upload, FileText, Image as ImageIcon, Trash2, CheckCircle2 } from 'lucide-react-native';
import { commonService } from '../../services/commonService';
import { UploadResponse } from '../../types';

export type UploadAcceptType = 'image' | 'pdf' | 'all';

export interface FileUploadFieldProps {
  label?: string;
  helperText?: string;
  accept?: UploadAcceptType;
  value?: string | null;
  onUploaded: (url: string, meta?: UploadResponse) => void;
  onClear?: () => void;
}

export const FileUploadField: React.FC<FileUploadFieldProps> = ({
  label = 'Upload File',
  helperText,
  accept = 'all',
  value,
  onUploaded,
  onClear,
}) => {
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Please allow photo library access to upload an image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    await handleUpload({
      uri: asset.uri,
      name: asset.fileName || `image-${Date.now()}.jpg`,
      mimeType: asset.mimeType || 'image/jpeg',
      file: (asset as unknown as { file?: File }).file,
    });
  };

  const pickDocument = async () => {
    const docTypes =
      accept === 'pdf'
        ? ['application/pdf']
        : ['application/pdf', 'image/*'];

    const result = await DocumentPicker.getDocumentAsync({
      type: docTypes,
      copyToCacheDirectory: true,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    await handleUpload({
      uri: asset.uri,
      name: asset.name || `document-${Date.now()}.pdf`,
      mimeType: asset.mimeType || 'application/pdf',
      file: (asset as unknown as { file?: File }).file,
    });
  };

  const handleUpload = async (asset: {
    uri: string;
    name: string;
    mimeType: string;
    file?: File;
  }) => {
    setUploading(true);
    try {
      const uploaded = await commonService.uploadAsset(asset);
      setFileName(asset.name);
      onUploaded(uploaded.secureUrl || uploaded.url, uploaded);
    } catch (err) {
      Alert.alert(
        'Upload Failed',
        err instanceof Error ? err.message : 'Could not upload file. Please try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handlePress = () => {
    if (uploading) return;
    if (accept === 'image') {
      void pickImage();
    } else if (accept === 'pdf') {
      void pickDocument();
    } else {
      Alert.alert('Choose File Type', 'What would you like to upload?', [
        { text: 'Image (Gallery)', onPress: () => void pickImage() },
        { text: 'PDF / Document', onPress: () => void pickDocument() },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const isPdf =
    Boolean(value?.toLowerCase().includes('.pdf')) ||
    Boolean(fileName?.toLowerCase().endsWith('.pdf')) ||
    accept === 'pdf';

  return (
    <View style={{ gap: 6 }}>
      {!!label && (
        <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>{label}</Text>
      )}

      {value ? (
        <View
          style={{
            backgroundColor: '#f8faf9',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#cce5d8',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          {!isPdf ? (
            <Image
              source={{ uri: value }}
              style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: '#e2e8e4' }}
            />
          ) : (
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                backgroundColor: '#ecfdf5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={22} color="#0a4b32" />
            </View>
          )}

          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <CheckCircle2 size={13} color="#047857" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#047857' }}>
                Uploaded
              </Text>
            </View>
            <Text numberOfLines={1} style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
              {fileName || value}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handlePress}
            style={{
              backgroundColor: '#ecfdf5',
              paddingHorizontal: 10,
              paddingVertical: 7,
              borderRadius: 8,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>Replace</Text>
          </TouchableOpacity>

          {onClear && (
            <TouchableOpacity
              onPress={() => {
                setFileName(null);
                onClear();
              }}
              style={{
                backgroundColor: '#fff1f2',
                padding: 7,
                borderRadius: 8,
              }}
            >
              <Trash2 size={14} color="#be123c" />
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <TouchableOpacity
          onPress={handlePress}
          disabled={uploading}
          activeOpacity={0.85}
          style={{
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: '#b7d4c4',
            backgroundColor: '#f7fbf9',
            borderRadius: 14,
            paddingVertical: 18,
            paddingHorizontal: 14,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {uploading ? (
            <>
              <ActivityIndicator size="small" color="#0a4b32" />
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32' }}>
                Uploading...
              </Text>
            </>
          ) : (
            <>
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
                {accept === 'image' ? (
                  <ImageIcon size={18} color="#0a4b32" />
                ) : accept === 'pdf' ? (
                  <FileText size={18} color="#0a4b32" />
                ) : (
                  <Upload size={18} color="#0a4b32" />
                )}
              </View>
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                {accept === 'image'
                  ? 'Tap to Select Image'
                  : accept === 'pdf'
                    ? 'Tap to Select PDF'
                    : 'Tap to Upload Image or PDF'}
              </Text>
              <Text style={{ fontSize: 11, color: '#5a6b62', textAlign: 'center' }}>
                {helperText || 'Max size 10MB • Secure cloud upload'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};
