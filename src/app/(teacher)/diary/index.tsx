import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../../services/portalApis';
import { Colors } from '../../../constants/brand';
import { Plus, Edit2, Trash2, FileText, Bell } from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';

export default function TeacherDiaryIndex() {
  const [selectedSemester, setSelectedSemester] = useState(6);
  const { data, refetch, isRefetching } = useQuery({
    queryKey: ['teacher-diary', selectedSemester],
    queryFn: () => teacherApi.getDiaryList({ semester: selectedSemester }),
  });

  const handleDelete = async (id: string) => {
    Alert.alert('Delete Entry', 'Are you sure you want to delete this diary post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await teacherApi.deleteDiary(id);
          await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          refetch();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => { refetch(); }}
            tintColor={Colors.primary.deepForest}
          />
        }
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <View>
            <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary }}>
              Class Diary Logs
            </Text>
            <Text style={{ fontSize: 13, color: Colors.text.secondary }}>
              Lecture summaries & student note attachments
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(teacher)/diary/create')}
            activeOpacity={0.8}
            style={{
              backgroundColor: Colors.primary.deepForest,
              paddingHorizontal: 14,
              paddingVertical: 9,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Plus size={16} color="#ffffff" />
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#ffffff', marginLeft: 4 }}>
              New Entry
            </Text>
          </TouchableOpacity>
        </View>

        {(Array.isArray(data) ? data : (data as any)?.entries || []).map((entry: any) => (
          <View
            key={entry.id}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 16,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: Colors.border.soft,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ backgroundColor: '#ecfdf5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: Colors.primary.deepForest }}>
                  {entry.subjectCode} • {entry.subjectName}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: Colors.text.muted }}>{entry.entryDate}</Text>
            </View>

            <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text.primary, marginTop: 8 }}>
              {entry.chapter}
            </Text>
            <Text style={{ fontSize: 13, color: Colors.text.secondary, marginTop: 4 }}>
              {entry.topicsCovered}
            </Text>

            {entry.hasExamAnnouncement && (
              <View
                style={{
                  marginTop: 10,
                  backgroundColor: '#fef3c7',
                  padding: 8,
                  borderRadius: 8,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <Bell size={14} color="#92400e" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#92400e', marginLeft: 6 }}>
                  Test: {entry.examTitle} ({entry.examDate})
                </Text>
              </View>
            )}

            <View
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: Colors.border.hairline,
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: 12,
              }}
            >
              <TouchableOpacity
                onPress={() => router.push(`/(teacher)/diary/edit/${entry.id}` as any)}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <Edit2 size={14} color={Colors.text.secondary} />
                <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.text.secondary, marginLeft: 4 }}>
                  Edit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleDelete(entry.id)}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <Trash2 size={14} color="#dc2626" />
                <Text style={{ fontSize: 12, fontWeight: '600', color: '#dc2626', marginLeft: 4 }}>
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
