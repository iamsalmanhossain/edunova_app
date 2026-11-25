import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import { BookOpen, Bell, FileText } from 'lucide-react-native';
import { router } from 'expo-router';

export default function StudentDiary() {
  const { user } = useAuthStore();
  const [selectedSemester, setSelectedSemester] = useState<number>(
    user?.studentProfile?.semester || 6
  );

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-diary', selectedSemester],
    queryFn: () => studentApi.getDiary({ semester: selectedSemester }),
  });

  const diaryList = data?.entries || [];

  const handleDownloadNotes = (notesUrl?: string, title?: string) => {
    if (!notesUrl) {
      Alert.alert('Notice', 'No attached lecture notes for this class log.');
      return;
    }
    router.push({
      pathname: '/modal/pdf-viewer',
      params: { url: notesUrl, title: title || 'Lecture Notes' },
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor="#0a4b32"
          />
        }
      >
        <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
          Class Diary & Notes
        </Text>
        <Text style={{ fontSize: 12, color: '#5a6b62', marginBottom: 16 }}>
          Daily lecture summaries, topics covered, and downloadable lecture notes
        </Text>

        {/* Semester Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const isSel = sem === selectedSemester;
            return (
              <TouchableOpacity
                key={sem}
                onPress={() => setSelectedSemester(sem)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 18,
                  backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? '#0a4b32' : '#e2e8e4',
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: isSel ? '#ffffff' : '#5a6b62',
                  }}
                >
                  Semester {sem}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 10 }}>
              Fetching class logs...
            </Text>
          </View>
        ) : isError ? (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 14,
              padding: 16,
              borderWidth: 1,
              borderColor: '#fecaca',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#b91c1c' }}>
              Failed to load class diary
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {error instanceof Error ? error.message : 'Unable to fetch diary entries.'}
            </Text>
          </View>
        ) : diaryList.length === 0 ? (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 30,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <BookOpen size={36} color="#94a3b8" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f1f17', marginTop: 10 }}>
              No Diary Entries for Semester {selectedSemester}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
              Teachers will publish what was covered each day here.
            </Text>
          </View>
        ) : (
          diaryList.map((entry) => {
            const noteLink = entry.notesUrl || entry.classNoteUrl;
            return (
              <View
                key={entry.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 18,
                  marginBottom: 14,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <View
                    style={{
                      backgroundColor: '#f0f7f3',
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                      {entry.subject?.code || entry.subjectCode || 'SUB'} •{' '}
                      {entry.subject?.name || entry.subjectName || 'Subject'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                    {entry.entryDate || entry.date}
                  </Text>
                </View>

                {!!entry.chapter && (
                  <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginTop: 4 }}>
                    {entry.chapter}
                  </Text>
                )}

                <Text style={{ fontSize: 13, color: '#3c4e45', marginTop: 4, lineHeight: 19 }}>
                  {entry.topicsCovered || entry.topicsTaught}
                </Text>

                {!!entry.nextClassPlan && (
                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
                    Next Class: {entry.nextClassPlan}
                  </Text>
                )}

                {(entry.hasExamAnnouncement || entry.hasExam) && (
                  <View
                    style={{
                      marginTop: 10,
                      backgroundColor: '#fef8ec',
                      padding: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: '#fde68a',
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <Bell size={14} color="#b45309" />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: '#b45309',
                        marginLeft: 6,
                        flex: 1,
                      }}
                    >
                      Exam Alert: {entry.examTitle || 'Upcoming Assessment'} (
                      {entry.examDate || 'TBD'})
                    </Text>
                  </View>
                )}

                {!!noteLink && (
                  <TouchableOpacity
                    onPress={() => handleDownloadNotes(noteLink, entry.chapter)}
                    style={{
                      marginTop: 12,
                      backgroundColor: '#0a4b32',
                      paddingVertical: 9,
                      paddingHorizontal: 14,
                      borderRadius: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      alignSelf: 'flex-start',
                    }}
                  >
                    <FileText size={13} color="#c48b28" />
                    <Text
                      style={{ fontSize: 12, fontWeight: '700', color: '#ffffff', marginLeft: 6 }}
                    >
                      View Lecture Notes
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
