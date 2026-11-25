import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { Award, Download } from 'lucide-react-native';
import { router } from 'expo-router';

export default function StudentResults() {
  const [selectedSemester, setSelectedSemester] = useState<number | undefined>(undefined);

  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-results', selectedSemester],
    queryFn: () => studentApi.getResults({ semester: selectedSemester }),
  });

  const resultsList = data?.results || [];
  const stats = data?.stats;

  const handleDownloadPdf = async (examId: string, examTitle: string) => {
    try {
      const pdfUrl = await studentApi.getResultPdfUrl(examId);
      router.push({
        pathname: '/modal/pdf-viewer',
        params: { url: pdfUrl, title: `${examTitle} Marksheet` },
      });
    } catch {
      Alert.alert('Download Error', 'Unable to generate PDF mark sheet stream.');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: 32 }}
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
        <View style={{ marginBottom: 14 }}>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17' }}>
            Academic Transcripts
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
            Published examination scores, grade points, and official mark sheets
          </Text>
        </View>

        {/* Stats Summary Card */}
        {stats && (
          <View
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 18,
              padding: 16,
              marginBottom: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#a7f3d0' }}>
                TERM GPA STANDING
              </Text>
              <Text style={{ fontSize: 28, fontWeight: '900', color: '#ffffff', marginTop: 2 }}>
                {stats.gpa.toFixed(2)}{' '}
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#cbd5e1' }}>/ 4.00</Text>
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#c48b28' }}>
                {stats.passedCount} Passed • {stats.failedCount} Failed
              </Text>
              <Text style={{ fontSize: 11, color: '#d1fae5', marginTop: 2 }}>
                {stats.totalSubjects} Published Subjects
              </Text>
            </View>
          </View>
        )}

        {/* Semester Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {[undefined, 1, 2, 3, 4, 5, 6, 7, 8].map((sem, idx) => {
            const isSel = sem === selectedSemester;
            return (
              <TouchableOpacity
                key={idx}
                onPress={() => setSelectedSemester(sem)}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 18,
                  backgroundColor: isSel ? '#0a4b32' : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? '#0a4b32' : '#e2e8e4',
                  marginRight: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: isSel ? '#ffffff' : '#5a6b62',
                  }}
                >
                  {sem ? `Semester ${sem}` : 'All Semesters'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading && (
          <View style={{ padding: 30, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 6 }}>
              Loading official grades...
            </Text>
          </View>
        )}

        {isError && (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#b91c1c' }}>Notice</Text>
            <Text style={{ fontSize: 11, color: '#7f1d1d', marginTop: 2 }}>
              {error instanceof Error ? error.message : 'Unable to load results.'}
            </Text>
          </View>
        )}

        {resultsList.length === 0 && !isLoading ? (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 26,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Award size={32} color="#94a3b8" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17', marginTop: 8 }}>
              No Published Results
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2, textAlign: 'center' }}>
              Midterm, class tests, and final exam grades will appear here as soon as teachers
              publish them.
            </Text>
          </View>
        ) : (
          resultsList.map((exam) => {
            const isPassed = exam.grade !== 'F' && exam.percentage >= 40;
            return (
              <View
                key={exam.markId || exam.examId}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 16,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                      {exam.examName}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
                      {exam.subject.name} ({exam.subject.code}) • Sem {exam.semester}
                    </Text>
                  </View>

                  <View
                    style={{
                      backgroundColor: isPassed ? '#ecfdf5' : '#fff1f2',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: isPassed ? '#047857' : '#b91c1c',
                      }}
                    >
                      {exam.obtainedMarks} / {exam.totalMarks}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: 12,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                    Grade:{' '}
                    <Text
                      style={{
                        fontWeight: '800',
                        color: isPassed ? '#0a4b32' : '#f43f5e',
                      }}
                    >
                      {exam.grade} ({exam.gradePoint.toFixed(2)})
                    </Text>
                  </Text>

                  <TouchableOpacity
                    onPress={() => handleDownloadPdf(exam.examId, exam.examName)}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#0a4b32',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Download size={12} color="#ffffff" />
                    <Text
                      style={{ fontSize: 11, fontWeight: '700', color: '#ffffff', marginLeft: 4 }}
                    >
                      PDF Mark Sheet
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
