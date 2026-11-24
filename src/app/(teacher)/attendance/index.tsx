import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../../services/portalApis';
import { Colors } from '../../../constants/brand';
import { CheckSquare, Users, ChevronRight } from 'lucide-react-native';
import { router } from 'expo-router';

export default function TeacherAttendanceSelect() {
  const [selectedSemester, setSelectedSemester] = useState(6);
  const { data } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Attendance Roll Call
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Select Semester & Subject to launch the rapid 1-tap roll call sheet
        </Text>

        {/* Semester selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
            const isSel = sem === selectedSemester;
            return (
              <TouchableOpacity
                key={sem}
                onPress={() => setSelectedSemester(sem)}
                style={{
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 20,
                  backgroundColor: isSel ? Colors.primary.deepForest : '#ffffff',
                  borderWidth: 1,
                  borderColor: isSel ? Colors.primary.deepForest : Colors.border.soft,
                  marginRight: 8,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: isSel ? '#ffffff' : Colors.text.secondary }}>
                  Semester {sem}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Subject cards */}
        {(data?.assignedSubjects || (Array.isArray(data) ? data : [])).map((sub: any) => (
          <TouchableOpacity
            key={sub.id}
            activeOpacity={0.8}
            onPress={() =>
              router.push({
                pathname: '/(teacher)/attendance/session',
                params: {
                  subjectId: sub.id,
                  subjectName: sub.name,
                  subjectCode: sub.code,
                  semester: selectedSemester,
                  shift: sub.shift,
                },
              })
            }
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 18,
              marginBottom: 12,
              borderWidth: 1,
              borderColor: Colors.border.soft,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.text.primary }}>
                {sub.name}
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text.secondary, marginTop: 4 }}>
                Code: {sub.code} • {sub.shift === 'FIRST_SHIFT' ? '1st Shift (Morning)' : '2nd Shift (Day)'}
              </Text>
              <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.primary.deepForest, marginTop: 4 }}>
                Enrolled: {sub.totalEnrolled} Students
              </Text>
            </View>

            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#ecfdf5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronRight size={20} color={Colors.primary.deepForest} />
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
