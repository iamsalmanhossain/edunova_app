import { Alert, Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { localReadRepo } from '../offline/readRepo';
import { secureStorage } from '../services/secureStorage';
import { AuthUser } from '../types';

function escapeHtml(val: unknown): string {
  const s = val == null ? '' : String(val);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapHtmlDocument(title: string, subtitle: string, bodyHtml: string): string {
  const generatedAt = new Date().toLocaleString();
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      margin: 24px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      border-bottom: 2px solid #0a4b32;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand { font-size: 11px; font-weight: 700; color: #0a4b32; text-transform: uppercase; letter-spacing: 0.6px; }
    h1 { font-size: 18px; margin: 4px 0 2px; color: #0f172a; }
    .subtitle { font-size: 12px; color: #475569; margin: 0; }
    .meta-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 16px;
    }
    .meta-item { min-width: 140px; }
    .meta-label { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; }
    .meta-value { font-size: 12px; font-weight: 700; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #0a4b32; color: #ffffff; font-weight: 700; font-size: 11px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .num { text-align: right; }
    .center { text-align: center; }
    .pass { color: #15803d; font-weight: 700; }
    .fail { color: #b91c1c; font-weight: 700; }
    .footer {
      margin-top: 20px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 10px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">BDEduNova • Offline Academic Report</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="subtitle">${escapeHtml(subtitle)}</p>
    </div>
    <div style="text-align:right;font-size:10px;color:#64748b;">
      Generated: ${escapeHtml(generatedAt)}
    </div>
  </div>
  ${bodyHtml}
  <div class="footer">
    <span>Generated offline from local device cache</span>
    <span>BDEduNova</span>
  </div>
</body>
</html>`;
}

async function printAndShareHtml(html: string, title: string): Promise<void> {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable && uri) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: title,
      UTI: 'com.adobe.pdf',
    });
  } else {
    Alert.alert('PDF Generated', `Saved to ${uri}`);
  }
}

