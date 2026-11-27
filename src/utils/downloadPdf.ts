import { Alert, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';

/**
 * Downloads a PDF directly in-place on the current screen without navigating away.
 */
export async function downloadPdfDirectly(url: string, title = 'bdEduNova_Document'): Promise<void> {
  if (!url) {
    Alert.alert('Download Error', 'PDF URL is missing.');
    return;
  }

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    return;
  }

  const sanitizedName = `${title}_${Date.now()}.pdf`.replace(/[^a-zA-Z0-9_.]/g, '_');
  const targetFile = new File(Paths.cache, sanitizedName);

  const downloaded = await File.downloadFileAsync(url, targetFile, { idempotent: true });
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable && downloaded.uri) {
    await Sharing.shareAsync(downloaded.uri, {
      mimeType: 'application/pdf',
      dialogTitle: title,
    });
  } else {
    Alert.alert('Download Complete', `File saved to ${downloaded.uri}`);
  }
}
