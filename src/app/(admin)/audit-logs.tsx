import React from 'react';
import { View, Text, ScrollView, SafeAreaView } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/portalApis';
import { Colors } from '../../constants/brand';
import { ShieldCheck, AlertTriangle } from 'lucide-react-native';

export default function AdminAuditLogs() {
  const { data } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => adminApi.getAuditLogs(),
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Audit & Security Logs
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Live institutional operations, attendance filings, and security events
        </Text>

        {(Array.isArray(data) ? data : (data as any)?.logs || []).map((log: any) => {
          const isWarning = log.status === 'WARNING';
          return (
            <View
              key={log.id}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 14,
                padding: 14,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: isWarning ? '#fde68a' : Colors.border.soft,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View
                  style={{
                    backgroundColor: isWarning ? '#fffbeb' : '#ecfdf5',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: isWarning ? '#b45309' : Colors.primary.deepForest,
                    }}
                  >
                    {log.action}
                  </Text>
                </View>
                <Text style={{ fontSize: 11, color: Colors.text.muted }}>{log.timestamp}</Text>
              </View>

              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text.primary, marginTop: 8 }}>
                Actor: {log.actorName} ({log.actorRole})
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text.secondary, marginTop: 2 }}>
                Target: {log.target}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
