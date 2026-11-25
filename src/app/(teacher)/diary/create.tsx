import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../../services/portalApis';
import { Colors } from '../../../constants/brand';
import { ArrowLeft, Upload, Check } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function CreateDiaryEntry() {
  const [semester, setSemester] = useState(6);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [chapter, setChapter] = useState('');
  const [topicsCovered, setTopicsCovered] = useState('');
  const [nextClassPlan, setNextClassPlan] = useState('');
  const [notesUrl, setNotesUrl] = useState('');
  const [hasExam, setHasExam] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [loading, setLoading] = useState(false);

  const { data: subjectsData } = useQuery({
    queryKey: ['teacher-marks-subjects', semester],
    queryFn: () => teacherApi.getMarksSubjects(semester),
  });

  const subjects = subjectsData?.data || [];
  const activeSubjectId = selectedSubjectId || subjects[0]?.id || '';

  const handlePublish = async () => {
    if (!activeSubjectId) {
      Alert.alert('Missing Subject', 'Please select a subject for this diary entry.');
      return;
    }
    if (!chapter || !topicsCovered) {
      Alert.alert('Missing Info', 'Please enter chapter title and topics covered.');
      return;
    }

    setLoading(true);
    try {
      await teacherApi.createDiary({
        subjectId: activeSubjectId,
        semester,
        date: new Date().toISOString().split('T')[0],
        chapter,
        topicsTaught: topicsCovered,
        nextClassPlan: nextClassPlan || undefined,
        classNoteUrl: notesUrl || undefined,
        classNoteTitle: chapter,
        hasExam,
        examTitle: hasExam ? examTitle : undefined,
        examDate: hasExam ? examDate : undefined,
        examSyllabus: hasExam ? syllabus : undefined,
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Diary Published', 'Lecture entry and PDF notes shared with students.', [
        { text: 'Done', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert('Error', 'Failed to publish diary entry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: Colors.border.soft,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: Colors.background.canvas,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <ArrowLeft size={18} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: '800', color: Colors.text.primary }}>
          Publish New Class Diary
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 18,
            borderWidth: 1,
            borderColor: Colors.border.soft,
          }}
        >
          {/* Chapter */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 6 }}>
              Chapter Title
            </Text>
            <TextInput
              value={chapter}
              onChangeText={setChapter}
              placeholder="e.g. Chapter 6: Transactions & Concurrency"
              placeholderTextColor={Colors.text.muted}
              style={{
                backgroundColor: Colors.background.canvas,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: Colors.border.soft,
                paddingHorizontal: 12,
                height: 44,
                fontSize: 14,
              }}
            />
          </View>

          {/* Topics Covered */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 6 }}>
              Topics Covered in Class
            </Text>
            <TextInput
              value={topicsCovered}
              onChangeText={setTopicsCovered}
              placeholder="Explain key concepts taught, theorems, practical demonstrations..."
              placeholderTextColor={Colors.text.muted}
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: Colors.background.canvas,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: Colors.border.soft,
                padding: 12,
                minHeight: 80,
                fontSize: 14,
                textAlignVertical: 'top',
              }}
            />
          </View>

          {/* Next Class Plan */}
          <View style={{ marginBottom: 14 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 6 }}>
              Next Class Plan
            </Text>
            <TextInput
              value={nextClassPlan}
              onChangeText={setNextClassPlan}
              placeholder="e.g. Review questions, lab demo of lock protocols"
              placeholderTextColor={Colors.text.muted}
              style={{
                backgroundColor: Colors.background.canvas,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: Colors.border.soft,
                paddingHorizontal: 12,
                height: 44,
                fontSize: 14,
              }}
            />
          </View>

          {/* Exam Announcement Switch */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: Colors.border.hairline,
            }}
          >
            <View>
              <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text.primary }}>
                Announce Class Test / Exam?
              </Text>
              <Text style={{ fontSize: 11, color: Colors.text.secondary }}>
                Alert students with a countdown badge on their dashboard
              </Text>
            </View>
            <Switch
              value={hasExam}
              onValueChange={setHasExam}
              trackColor={{ false: '#cbd5e1', true: Colors.primary.deepForest }}
            />
          </View>

          {hasExam && (
            <View style={{ marginTop: 10, backgroundColor: '#fefce8', padding: 12, borderRadius: 10 }}>
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#854d0e', marginBottom: 4 }}>
                  Exam Title
                </Text>
                <TextInput
                  value={examTitle}
                  onChangeText={setExamTitle}
                  placeholder="e.g. Class Test 3: Concurrency Control"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    height: 38,
                    fontSize: 13,
                  }}
                />
              </View>

              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#854d0e', marginBottom: 4 }}>
                  Exam Date
                </Text>
                <TextInput
                  value={examDate}
                  onChangeText={setExamDate}
                  placeholder="YYYY-MM-DD"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    height: 38,
                    fontSize: 13,
                  }}
                />
              </View>

              <View>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#854d0e', marginBottom: 4 }}>
                  Syllabus Breakdown
                </Text>
                <TextInput
                  value={syllabus}
                  onChangeText={setSyllabus}
                  placeholder="Chapters and topics included in this test"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    height: 38,
                    fontSize: 13,
                  }}
                />
              </View>
            </View>
          )}

          {/* Submit */}
          <TouchableOpacity
            onPress={handlePublish}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              marginTop: 20,
              backgroundColor: Colors.primary.deepForest,
              borderRadius: 12,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>
                Publish Diary Entry
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
