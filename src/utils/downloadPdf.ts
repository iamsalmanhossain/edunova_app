import { Alert, Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import * as Network from 'expo-network';
import { useSyncStore } from '../store/syncStore';
import { tryGenerateOfflinePdfFromUrl } from './offlinePdf';

export async function isDeviceOnlineForDownload(): Promise<boolean> {
  if (!useSyncStore.getState().isOnline) {
    return false;
  }
  try {
    const state = await Network.getNetworkStateAsync();
    return Boolean(state.isConnected) && state.isInternetReachable !== false;
  } catch {
    return useSyncStore.getState().isOnline;
  }
}

export function showOfflinePdfAlert(): void {
  Alert.alert(
    'You Are Offline',
    'PDFs cannot be downloaded without an internet connection. Please connect to Wi-Fi or mobile data and try again.'
  );
}

async function downloadBinaryDirectly(
  url: string,
  title: string,
  ext: 'pdf' | 'xlsx',
  mimeType: string
): Promise<void> {
  if (!(await isDeviceOnlineForDownload())) {
    if (ext === 'pdf' && url) {
      const handled = await tryGenerateOfflinePdfFromUrl(url, title);
      if (handled) return;
    }
    showOfflinePdfAlert();
    return;
  }

  if (!url) {
    Alert.alert('Download Error', 'File URL is missing.');
    return;
  }

  const safeBase = title.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = `${safeBase}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else if (typeof window !== 'undefined') {
      window.open(url, '_blank');
    }
    return;
  }

  const sanitizedName = `${safeBase}_${Date.now()}.${ext}`;
  const targetFile = new File(Paths.cache, sanitizedName);

  const downloaded = await File.downloadFileAsync(url, targetFile, { idempotent: true });
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable && downloaded.uri) {
    await Sharing.shareAsync(downloaded.uri, {
      mimeType,
      dialogTitle: title,
    });
  } else {
    Alert.alert('Download Complete', `File saved to ${downloaded.uri}`);
  }
}

/**
 * Downloads a PDF directly in-place on the current screen without navigating away.
 */
export async function downloadPdfDirectly(url: string, title = 'BDEduNova_Document'): Promise<void> {
  return downloadBinaryDirectly(url, title, 'pdf', 'application/pdf');
}

/**
 * Downloads an Excel (.xlsx) file directly in-place on the current screen without navigating away.
 */
export async function downloadExcelDirectly(url: string, title = 'BDEduNova_Sheet'): Promise<void> {
  return downloadBinaryDirectly(
    url,
    title,
    'xlsx',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
}

/**
 * Exports a CSV string directly in-place (Excel-compatible) on the current screen.
 */
export async function downloadCsvDirectly(
  csvContent: string,
  title = 'BDEduNova_Marks'
): Promise<void> {
  const safeBase = title.replace(/[^a-zA-Z0-9_-]/g, '_');

  if (Platform.OS === 'web') {
    if (typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${safeBase}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
    return;
  }

  const file = new File(Paths.cache, `${safeBase}_${Date.now()}.csv`);
  file.write(csvContent);
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable && file.uri) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: title,
    });
  } else {
    Alert.alert('Export Complete', `CSV saved to ${file.uri}`);
  }
}
