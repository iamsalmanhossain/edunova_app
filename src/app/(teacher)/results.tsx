import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../services/portalApis';
import { useAuthStore } from '../../store/authStore';
import { Colors } from '../../constants/brand';
import { Save } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function TeacherResultsEntry() {
  const { activeShift } = useAuthStore();
  const [semester, setSemester] = useState(6);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [examName, setExamName] = useState('Class Test 1');
  const [totalMarks, setTotalMarks] = useState('30');
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const { data: subjectsData } = useQuery({
    queryKey: ['teacher-marks-subjects', semester],
    queryFn: () => teacherApi.getMarksSubjects(semester),
  });

  const subjects = subjectsData?.data || [];
  const activeSubjectId = selectedSubjectId || subjects[0]?.id || '';

  const { data: studentsData, isLoading: loadingStudents } = useQuery({
    queryKey: ['teacher-marks-students', semester, activeSubjectId, activeShift],
    queryFn: () =>
      teacherApi.getMarksStudents({
        semester,
        subjectId: activeSubjectId || undefined,
        shift: activeShift,
      }),
    enabled: !!activeSubjectId,
  });

  const students = studentsData?.students || [];

  const handleSaveMarks = async () => {
    if (!activeSubjectId || !examName.trim()) {
      Alert.alert('Missing Details', 'Please select a subject and enter an exam name.');
      return;
    }

    const markEntries = students
      .filter((s) => marks[s.studentId] !== undefined && marks[s.studentId] !== '')
      .map((s) => ({
        studentId: s.studentId,
        obtainedMarks: Number(marks[s.studentId]) || 0,
      }));

    if (markEntries.length === 0) {
      Alert.alert('No Marks Entered', 'Please enter marks for at least one student.');
      return;
    }

    setSubmitting(true);
    try {
      await teacherApi.submitResult({
        subjectId: activeSubjectId,
        examName: examName.trim(),
        examType: 'CLASS_TEST',
        semester,
        shift: activeShift,
        totalMarks: Number(totalMarks) || 30,
        publish: false,
        marks: markEntries,
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Assessment Marks Saved', 'Marks uploaded to institute registry as draft.');
    } catch (err) {
      Alert.alert(
        'Submission Error',
        err instanceof Error ? err.message : 'Failed to submit marks.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 12,
          paddingBottom: 32,
        }}
      >
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Continuous Assessment
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 14 }}>
          Select semester and subject to submit student exam marks
        </Text>

        {/* Semester Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
          {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
            const active = sem === semester;
            return (
              <TouchableOpacity
                key={sem}
                onPress={() => {
                  setSemester(sem);
                  setSelectedSubjectId('');
                }}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 18,
                  backgroundColor: active ? Colors.primary.deepForest : '#ffffff',
                  borderWidth: 1,
                  borderColor: active ? Colors.primary.deepForest : Colors.border.soft,
                  marginRight: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#ffffff' : Colors.text.secondary,
                  }}
                >
                  Sem {sem}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Subject Pills */}
        {subjects.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {subjects.map((sub) => {
              const active = sub.id === activeSubjectId;
              return (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => setSelectedSubjectId(sub.id)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 12,
                    backgroundColor: active ? '#ecfdf5' : '#ffffff',
                    borderWidth: 1,
                    borderColor: active ? Colors.primary.deepForest : Colors.border.soft,
                    marginRight: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? Colors.primary.deepForest : Colors.text.secondary,
                    }}
                  >
                    {sub.code} • {sub.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Exam Metadata */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <TextInput
            value={examName}
            onChangeText={setExamName}
            placeholder="Exam Title"
            style={{
              flex: 2,
              backgroundColor: '#ffffff',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: Colors.border.soft,
              paddingHorizontal: 12,
              height: 42,
              fontSize: 13,
              fontWeight: '700',
            }}
          />
          <TextInput
            value={totalMarks}
            onChangeText={setTotalMarks}
            keyboardType="number-pad"
            placeholder="Total"
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: Colors.border.soft,
              paddingHorizontal: 12,
              height: 42,
              fontSize: 13,
              fontWeight: '700',
              textAlign: 'center',
            }}
          />
        </View>

        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: Colors.border.soft,
          }}
        >
          {loadingStudents ? (
            <View style={{ padding: 24, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={Colors.primary.deepForest} />
              <Text style={{ fontSize: 12, color: Colors.text.muted, marginTop: 6 }}>
                Loading enrolled students...
              </Text>
            </View>
          ) : students.length === 0 ? (
            <Text style={{ fontSize: 13, color: Colors.text.muted, textAlign: 'center', padding: 16 }}>
              No students found for this subject/semester.
            </Text>
          ) : (
            students.map((s) => (
              <View
                key={s.studentId}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: Colors.border.hairline,
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text.primary }}>
                    {s.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: Colors.text.muted }}>Roll #{s.rollNo}</Text>
                </View>

                <TextInput
                  value={marks[s.studentId] || ''}
                  onChangeText={(val) => setMarks((prev) => ({ ...prev, [s.studentId]: val }))}
                  keyboardType="number-pad"
                  placeholder={`/${totalMarks}`}
                  style={{
                    width: 80,
                    height: 38,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: Colors.border.soft,
                    backgroundColor: Colors.background.canvas,
                    textAlign: 'center',
                    fontWeight: '700',
                    color: Colors.primary.deepForest,
                  }}
                />
              </View>
            ))
          )}

          <TouchableOpacity
            onPress={handleSaveMarks}
            disabled={submitting || students.length === 0}
            style={{
              marginTop: 18,
              backgroundColor: Colors.primary.deepForest,
              borderRadius: 12,
              height: 46,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: submitting || students.length === 0 ? 0.6 : 1,
            }}
          >
            <Save size={16} color="#ffffff" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginLeft: 6 }}>
              {submitting ? 'Saving...' : 'Save Assessment Scores'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
