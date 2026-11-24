import React from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../services/portalApis';
import { Award, FileText } from 'lucide-react-native';

export default function StudentResults() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useQuery({
    queryKey: ['student-results'],
    queryFn: () => studentApi.getResults(),
  });

  const resultsData = data?.semesters || (Array.isArray(data) ? data : []);
  const overallCgpa = data?.overallCgpa ?? (data as any)?.cgpa ?? 0;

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
          Academic Transcripts
        </Text>
        <Text style={{ fontSize: 13, color: '#5a6b62', marginBottom: 16 }}>
          Continuous assessment and official BTEB semester grade sheets
        </Text>

        {/* CGPA Card */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 20,
            padding: 22,
            marginBottom: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <Text style={{ fontSize: 13, color: '#c48b28', fontWeight: '800' }}>
              CUMULATIVE GPA (CGPA)
            </Text>
            <Text style={{ fontSize: 36, fontWeight: '900', color: '#ffffff', marginTop: 4 }}>
              {Number(overallCgpa).toFixed(2)}
            </Text>
            <Text style={{ fontSize: 12, color: '#e2e8f0', marginTop: 2 }}>
              Scale: 4.00 • Active Academic Record
            </Text>
          </View>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 28,
              backgroundColor: 'rgba(255,255,255,0.15)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Award size={32} color="#c48b28" />
          </View>
        </View>

        {isLoading ? (
          <View style={{ padding: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color="#0a4b32" />
            <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching semester grades...</Text>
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
              Failed to load transcript data
            </Text>
            <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
              {(error as any)?.response?.data?.message || (error as any)?.message}
            </Text>
          </View>
        ) : resultsData.length === 0 ? (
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
            <Award size={36} color="#94a3b8" />
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f1f17', marginTop: 10 }}>
              No Published Transcripts Found
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
              Once mid-term and semester final results are released, your transcripts will appear here.
            </Text>
          </View>
        ) : (
          resultsData.map((sem: any) => (
            <View
              key={sem.semester || sem.id}
              style={{
                backgroundColor: '#ffffff',
                borderRadius: 16,
                padding: 18,
                marginBottom: 16,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17' }}>
                    Semester {sem.semester} Transcript
                  </Text>
                  <Text style={{ fontSize: 12, color: '#5a6b62' }}>
                    Total Credits: {sem.totalCredits || 'N/A'}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: '#ecfdf5',
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0a4b32' }}>
                    SGPA: {Number(sem.sgpa || sem.gpa || 0).toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Subject Grade Items */}
              {(sem.subjects || []).map((sub: any, idx: number) => (
                <View
                  key={sub.subjectCode || idx}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 10,
                    borderBottomWidth: 1,
                    borderBottomColor: '#eef2ef',
                  }}
                >
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                      {sub.subjectName || sub.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      {sub.subjectCode || sub.code} • {sub.credit || sub.credits || 3} Credits
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontSize: 14, fontWeight: '800', color: '#0a4b32' }}>
                      {sub.grade || 'A'}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                      GP: {Number(sub.gradePoint || sub.gp || 0).toFixed(2)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
