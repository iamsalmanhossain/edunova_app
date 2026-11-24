import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Share,
  Platform,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Colors } from '../../constants/brand';
import { ArrowLeft, Share2, Download, FileText } from 'lucide-react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

export default function PdfViewerModal() {
  const params = useLocalSearchParams<{ url: string; title: string }>();
  const [downloading, setDownloading] = useState(false);

  const handleShare = async () => {
    try {
      await Share.share({
        title: params.title || 'bdEduNova Document',
        url: params.url,
        message: `bdEduNova Institutional Lecture Document: ${params.title || ''}\n${params.url}`,
      });
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  const handleSaveToDevice = async () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.open(params.url, '_blank');
      }
      return;
    }

    setDownloading(true);
    try {
      const sanitizedName = `${params.title || 'lecture_notes'}_${Date.now()}.pdf`.replace(
        /[^a-zA-Z0-9_.]/g,
        '_'
      );
      const targetFile = new File(Paths.cache, sanitizedName);

      const downloaded = await File.downloadFileAsync(params.url, targetFile, { idempotent: true });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable && downloaded.uri) {
        await Sharing.shareAsync(downloaded.uri);
      } else {
        Alert.alert('Download Complete', `File saved to ${downloaded.uri}`);
      }
    } catch (err: any) {
      Alert.alert('Download Failed', err?.message || 'Unable to download file.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      {/* Navigation Header */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: Colors.border.soft,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: Colors.background.canvas,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={18} color={Colors.text.primary} />
        </TouchableOpacity>

        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: Colors.text.primary }} numberOfLines={1}>
            {params.title || 'Institutional Document'}
          </Text>
          <Text style={{ fontSize: 11, color: Colors.text.secondary }}>
            bdEduNova Official PDF Resource
          </Text>
        </View>

        <TouchableOpacity onPress={handleShare} style={{ padding: 6 }}>
          <Share2 size={20} color={Colors.primary.deepForest} />
        </TouchableOpacity>
      </View>

      {/* PDF Document Preview Canvas */}
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 30,
            alignItems: 'center',
            width: '100%',
            maxWidth: 380,
            borderWidth: 1,
            borderColor: Colors.border.soft,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.08,
            shadowRadius: 10,
            elevation: 4,
          }}
        >
          <View
            style={{
              width: 70,
              height: 70,
              borderRadius: 35,
              backgroundColor: '#ecfdf5',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <FileText size={36} color={Colors.primary.deepForest} />
          </View>

          <Text
            style={{
              fontSize: 18,
              fontWeight: '800',
              color: Colors.text.primary,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            {params.title || 'Lecture PDF Notes'}
          </Text>

          <Text
            style={{
              fontSize: 13,
              color: Colors.text.secondary,
              textAlign: 'center',
              lineHeight: 18,
              marginBottom: 20,
            }}
          >
            Official course material authorized by Kishoreganj Government Polytechnic Institute faculty.
          </Text>

          {/* Action Button: Download & Native View */}
          <TouchableOpacity
            onPress={handleSaveToDevice}
            disabled={downloading}
            activeOpacity={0.85}
            style={{
              backgroundColor: Colors.primary.deepForest,
              borderRadius: 12,
              paddingVertical: 14,
              paddingHorizontal: 24,
              width: '100%',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {downloading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Download size={18} color="#ffffff" />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff', marginLeft: 8 }}>
                  Save & Open in Native Viewer
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}
