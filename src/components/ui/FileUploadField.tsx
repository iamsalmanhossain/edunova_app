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
