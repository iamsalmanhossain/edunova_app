import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  RefreshCw,
  RotateCcw,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react-native';
import { useSyncStore } from '@/store/syncStore';
import { syncEngine } from '@/offline/syncEngine';

function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Synced';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 15) return 'Synced just now';
  if (diffSec < 60) return `Synced ${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Synced ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Synced ${diffHr}h ago`;
  return `Synced ${new Date(iso).toLocaleDateString()}`;
}

function formatActionLabel(action: string): string {
  switch (action) {
    case 'MARK_ATTENDANCE':
      return 'Attendance';
    case 'CREATE_EXAM':
      return 'Create Exam';
    case 'SAVE_MARKS':
      return 'Save Marks';
    case 'PUBLISH_RESULT':
      return 'Publish Result';
    case 'UPDATE_STUDENT_PROFILE':
      return 'Profile Update';
    default:
      return action;
  }
}

export const SyncStatusBar: React.FC = () => {
  const {
    isOnline,
    isSyncing,
    lastSyncTime,
    pendingCount,
    failedCount,
    outboxItems,
    lastError,
  } = useSyncStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [, setTick] = useState(0);

  // Refresh relative timestamp label every 30s
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const hasIssues = failedCount > 0 || Boolean(lastError);

  // Hide the offline/sync banner once back online and everything is synced
  if (isOnline && !isSyncing && pendingCount === 0 && failedCount === 0 && !lastError) {
    return null;
  }

  const bgColor = !isOnline
    ? '#fef3c7'
    : failedCount > 0
      ? '#fef2f2'
      : pendingCount > 0
        ? '#eff6ff'
        : '#f4f7f5';
  const borderColor = !isOnline
    ? '#fde68a'
    : failedCount > 0
      ? '#fecaca'
      : pendingCount > 0
        ? '#bfdbfe'
        : '#e2e8e4';

  return (
    <>
      <View
        style={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          marginBottom: 4,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: bgColor,
            borderWidth: 1,
            borderColor,
            borderRadius: 12,
            paddingHorizontal: 10,
            paddingVertical: 6,
            gap: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => setModalOpen(true)}
            activeOpacity={0.75}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}
          >
            {isOnline ? (
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: hasIssues ? '#dc2626' : '#16a34a',
                }}
              />
            ) : (
              <WifiOff size={13} color="#b45309" />
            )}

            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: !isOnline ? '#92400e' : failedCount > 0 ? '#b91c1c' : '#334155',
                flexShrink: 1,
              }}
            >
              {!isOnline ? 'Offline' : 'Online'} • {formatRelativeTime(lastSyncTime)}
            </Text>

            {pendingCount > 0 && (
              <View
                style={{
                  backgroundColor: '#dbeafe',
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#1d4ed8' }}>
                  {pendingCount} pending
                </Text>
              </View>
            )}

            {failedCount > 0 && (
              <View
                style={{
                  backgroundColor: '#fee2e2',
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <AlertTriangle size={10} color="#dc2626" />
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#dc2626' }}>
                  {failedCount} failed
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => void syncEngine.syncNow()}
            disabled={isSyncing || !isOnline}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: isOnline ? '#ffffff' : 'rgba(255,255,255,0.6)',
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 8,
              paddingHorizontal: 8,
              paddingVertical: 4,
              opacity: !isOnline ? 0.6 : 1,
            }}
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color="#0a4b32" />
            ) : (
              <RefreshCw size={12} color="#0a4b32" />
            )}
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
              {isSyncing ? 'Syncing' : 'Sync'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <Pressable
          onPress={() => setModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
            justifyContent: 'center',
            padding: 18,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 18,
              maxHeight: '80%',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {isOnline ? (
                  <Wifi size={18} color="#0a4b32" />
                ) : (
                  <CloudOff size={18} color="#b45309" />
                )}
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                  Offline Sync &amp; Outbox
                </Text>
              </View>
              <TouchableOpacity onPress={() => setModalOpen(false)} style={{ padding: 4 }}>
                <X size={18} color="#5a6b62" />
              </TouchableOpacity>
            </View>

            <View
              style={{
                backgroundColor: '#f8faf9',
                borderRadius: 12,
                padding: 12,
                borderWidth: 1,
                borderColor: '#edf2ef',
                gap: 4,
                marginBottom: 12,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17' }}>
                Status: {isOnline ? 'Online' : 'Offline'}
              </Text>
              <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                Last Synced: {lastSyncTime ? new Date(lastSyncTime).toLocaleString() : 'Never'}
              </Text>
              <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                Pending: {pendingCount} • Failed: {failedCount}
              </Text>
              {lastError ? (
                <Text style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                  Last Error: {lastError}
                </Text>
              ) : null}
            </View>

            <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
              {outboxItems.length === 0 ? (
                <View style={{ alignItems: 'center', paddingVertical: 22, gap: 6 }}>
                  <CheckCircle2 size={28} color="#16a34a" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                    All changes are synced
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62', textAlign: 'center' }}>
                    Your local database is up to date with the EduNova server.
                  </Text>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  {outboxItems.map((item) => {
                    const isFailed = item.status === 'FAILED';
                    return (
                      <View
                        key={item.clientMutationId}
                        style={{
                          backgroundColor: isFailed ? '#fef2f2' : '#f8fafc',
                          borderWidth: 1,
                          borderColor: isFailed ? '#fecaca' : '#e2e8f0',
                          borderRadius: 12,
                          padding: 10,
                          gap: 4,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                            {formatActionLabel(item.action)}
                          </Text>
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '800',
                              color: isFailed ? '#dc2626' : '#1d4ed8',
                            }}
                          >
                            {item.status}
                          </Text>
                        </View>
                        <Text style={{ fontSize: 10.5, color: '#64748b' }}>
                          {new Date(item.clientTimestamp).toLocaleString()}
                        </Text>
                        {item.error ? (
                          <Text style={{ fontSize: 11, color: '#b91c1c' }}>{item.error}</Text>
                        ) : null}

                        {isFailed && (
                          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                            <TouchableOpacity
                              onPress={() => void syncEngine.retryMutation(item.clientMutationId)}
                              style={{
                                flex: 1,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 4,
                                backgroundColor: '#0a4b32',
                                borderRadius: 8,
                                paddingVertical: 6,
                              }}
                            >
                              <RotateCcw size={12} color="#ffffff" />
                              <Text style={{ fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                                Retry
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => void syncEngine.discardMutation(item.clientMutationId)}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 4,
                                backgroundColor: '#ffffff',
                                borderWidth: 1,
                                borderColor: '#fca5a5',
                                borderRadius: 8,
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                              }}
                            >
                              <Trash2 size={12} color="#dc2626" />
                              <Text style={{ fontSize: 11, fontWeight: '800', color: '#dc2626' }}>
                                Discard
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
              {failedCount > 0 && (
                <TouchableOpacity
                  onPress={() => void syncEngine.retryAllFailed()}
                  disabled={isSyncing || !isOnline}
                  style={{
                    flex: 1,
                    backgroundColor: '#b91c1c',
                    borderRadius: 11,
                    paddingVertical: 10,
                    alignItems: 'center',
                    opacity: !isOnline || isSyncing ? 0.6 : 1,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                    Retry All Failed
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => void syncEngine.syncNow()}
                disabled={isSyncing || !isOnline}
                style={{
                  flex: 1,
                  backgroundColor: '#0a4b32',
                  borderRadius: 11,
                  paddingVertical: 10,
                  alignItems: 'center',
                  opacity: !isOnline || isSyncing ? 0.6 : 1,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                  {isSyncing ? 'Syncing...' : 'Sync Now'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};
