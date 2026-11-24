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
import { BookOpen, Download, Bell, FileText } from 'lucide-react-native';
import { router } from 'expo-router';

export default function StudentDiary() {
  const [selectedSemester, setSelectedSemester] = useState(6);

  const { data: entries, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-diary', selectedSemester],
    queryFn: () => studentApi.getDiary({ semester: selectedSemester }),
  });

  const diaryList = entries || [];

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
        contentContainerStyle={{ padding: 20 }}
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
        <Text style={{ fontSize: 24, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
          Class Diary & Notes
        </Text>
        <Text style={{ fontSize: 13, color: '#5a6b62', marginBottom: 16 }}>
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
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? '#0a4b32' : '#e2e8e4',
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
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
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching class logs...</Text>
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
              {(error as any)?.response?.data?.message || (error as any)?.message}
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
          diaryList.map((entry: any) => (
            <View
              key={entry.id}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 18,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.04,
                shadowRadius: 6,
                elevation: 2,
              }}
            >
              {/* Header info */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ backgroundColor: '#ecfdf5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                    {entry.subjectCode} • {entry.subjectName}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: '#5a6b62', fontWeight: '500' }}>
                  {entry.entryDate}
                </Text>
              </View>

              {/* Exam Announcement */}
              {entry.hasExamAnnouncement && (
                <View
                  style={{
                    marginTop: 12,
                    backgroundColor: '#fffbeb',
                    borderRadius: 10,
                    padding: 10,
                    borderWidth: 1,
                    borderColor: '#fde68a',
                    flexDirection: 'row',
                    alignItems: 'center',
                  }}
                >
                  <Bell size={16} color="#d97706" />
                  <View style={{ marginLeft: 8, flex: 1 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400e' }}>
                      {entry.examTitle} ({entry.examType})
                    </Text>
                    <Text style={{ fontSize: 11, color: '#b45309' }}>
                      Date: {entry.examDate} • Syllabus: {entry.syllabus}
                    </Text>
                  </View>
                </View>
              )}

              {/* Chapter */}
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17', marginTop: 12 }}>
                {entry.chapter}
              </Text>

              {/* Topics Covered */}
              <Text style={{ fontSize: 13, color: '#3c4e45', marginTop: 6, lineHeight: 18 }}>
                {entry.topicsCovered}
              </Text>

              {/* Next class plan */}
              {entry.nextClassPlan && (
                <View style={{ marginTop: 10, backgroundColor: '#f7faf8', padding: 10, borderRadius: 8 }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                    NEXT CLASS AGENDA:
                  </Text>
                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                    {entry.nextClassPlan}
                  </Text>
                </View>
              )}

              {/* Teacher info & Download button */}
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 14,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: '#eef2ef',
                }}
              >
                <Text style={{ fontSize: 12, color: '#5a6b62' }}>
                  Instructor: <Text style={{ fontWeight: '700', color: '#0f1f17' }}>{entry.teacherName || 'Faculty'}</Text>
                </Text>

                {entry.notesUrl && (
                  <TouchableOpacity
                    onPress={() => handleDownloadNotes(entry.notesUrl, entry.chapter)}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#0a4b32',
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 10,
                    }}
                  >
                    <Download size={14} color="#ffffff" />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#ffffff', marginLeft: 6 }}>
                      Lecture PDF
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
