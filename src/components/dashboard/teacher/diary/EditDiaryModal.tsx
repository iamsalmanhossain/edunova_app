import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { ClassDiaryEntry } from '@/types';
import { FileUploadField } from '@/components/common/FileUploadField';
import { DatePickerField } from '@/components/common/DatePickerField';
import { X, Save, BookOpen } from 'lucide-react-native';

interface EditDiaryModalProps {
  entry: ClassDiaryEntry | null;
  onClose: () => void;
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

export const EditDiaryModal: React.FC<EditDiaryModalProps> = ({
  entry,
  onClose,
  onSuccess,
  onError,
}) => {
  const queryClient = useQueryClient();
  const { height: windowHeight } = useWindowDimensions();

  const [date, setDate] = useState('');
  const [chapter, setChapter] = useState('');
  const [topicsCovered, setTopicsCovered] = useState('');
  const [nextClassPlan, setNextClassPlan] = useState('');
  const [notesUrl, setNotesUrl] = useState('');
  const [hasExam, setHasExam] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [syllabus, setSyllabus] = useState('');

  useEffect(() => {
    if (entry) {
      setDate(((entry.entryDate || entry.date) ?? '').split('T')[0]);
      setChapter(entry.chapter || '');
      setTopicsCovered(entry.topicsCovered || entry.topicsTaught || '');
      setNextClassPlan(entry.nextClassPlan || '');
      setNotesUrl(entry.notesUrl || entry.classNoteUrl || '');
      setHasExam(Boolean(entry.hasExamAnnouncement || entry.hasExam));
      setExamTitle(entry.examTitle || '');
      setExamDate((entry.examDate || '').split('T')[0]);
      setSyllabus(entry.syllabus || entry.examSyllabus || '');
    }
  }, [entry]);

  const updateMutation = useMutation({
    mutationFn: () => {
      const targetId = entry!.logId || entry!.id;
      const subjectId = entry!.subjectId || entry!.subject?.id;
      const semester = entry!.semester;
      return teacherApi.updateDiary(targetId, {
        subjectId,
        semester,
        date: date.trim() || ((entry!.entryDate || entry!.date) ?? '').split('T')[0] || undefined,
        chapter: chapter.trim(),
        topicsTaught: topicsCovered.trim(),
        nextClassPlan: nextClassPlan.trim() || undefined,
        classNoteUrl: notesUrl.trim() || undefined,
        classNoteTitle: chapter.trim() || undefined,
        hasExam,
        examTitle: hasExam ? examTitle.trim() : undefined,
        examDate: hasExam ? examDate.trim() : undefined,
        examSyllabus: hasExam ? syllabus.trim() : undefined,
      });
    },
    onSuccess: (updatedEntry) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const oldId = entry?.id;
      const oldLogId = entry?.logId;
      queryClient.setQueriesData<{ entries: ClassDiaryEntry[]; total: number }>(
        { queryKey: ['teacher-diary'] },
        (old) => {
          if (!old) return old;
          return {
            ...old,
            entries: old.entries.map((e) =>
              e.id === oldId || (oldLogId && e.logId === oldLogId) ? updatedEntry : e
            ),
          };
        }
      );
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary'] });
      void queryClient.refetchQueries({ queryKey: ['teacher-diary'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary-recent'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-upcoming-reminders'] });
      onClose();
      onSuccess?.();
    },
    onError: (err: unknown) => {
      const status = (err as { status?: number })?.status;
      if (status === 404) {
        onError?.(
          'Updating diary entries is not available on the server right now. Please try again later.'
        );
        return;
      }
      onError?.(err instanceof Error ? err.message : 'Unable to update diary entry.');
    },
  });

  const handleSave = () => {
    if (!chapter.trim() || !topicsCovered.trim()) {
      onError?.('Chapter title and topics covered are required.');
      return;
    }
    updateMutation.mutate();
  };

  return (
    <Modal visible={Boolean(entry)} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 14,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={{
            width: '100%',
            maxWidth: 520,
            maxHeight: Math.round(windowHeight * 0.88),
            backgroundColor: '#ffffff',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            overflow: 'hidden',
          }}
        >
          {/* Modal Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: '#ecfdf5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BookOpen size={18} color="#0a4b32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
                  Edit Class Diary &amp; Note
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                  {entry?.subject?.code || entry?.subjectCode || 'SUB'} •{' '}
                  {entry?.subject?.name || entry?.subjectName || 'Subject'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: '#f1f5f9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={16} color="#334155" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            showsVerticalScrollIndicator
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
          >
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Entry Date
              </Text>
              <DatePickerField
                value={date}
                onChange={setDate}
                placeholder="Select entry date"
                compact
                style={{ backgroundColor: '#fafcfb', height: 42 }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Chapter Title *
              </Text>
              <TextInput
                value={chapter}
                onChangeText={setChapter}
                placeholder="Chapter title"
                style={{
                  backgroundColor: '#fafcfb',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 12,
                  height: 42,
                  fontSize: 13.5,
                  color: '#0f1f17',
                }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Topics Covered *
              </Text>
              <TextInput
                value={topicsCovered}
                onChangeText={setTopicsCovered}
                multiline
                numberOfLines={4}
                placeholder="Topics covered in class..."
                style={{
                  backgroundColor: '#fafcfb',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  padding: 12,
                  minHeight: 84,
                  fontSize: 13.5,
                  textAlignVertical: 'top',
                  color: '#0f1f17',
                }}
              />
            </View>

            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Next Class Plan
              </Text>
              <TextInput
                value={nextClassPlan}
                onChangeText={setNextClassPlan}
                placeholder="Optional next class plan"
                style={{
                  backgroundColor: '#fafcfb',
                  borderRadius: 11,
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 12,
                  height: 42,
                  fontSize: 13.5,
                  color: '#0f1f17',
                }}
              />
            </View>

            <FileUploadField
              label="Lecture Notes Attachment (PDF or Image)"
              accept="all"
              value={notesUrl || null}
              onUploaded={(url) => setNotesUrl(url)}
              onClear={() => setNotesUrl('')}
            />

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: '#f1f5f9',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                Exam Announcement
              </Text>
              <Switch
                value={hasExam}
                onValueChange={setHasExam}
                trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
              />
            </View>

            {hasExam && (
              <View
                style={{
                  backgroundColor: '#fef8ec',
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#fde68a',
                  gap: 10,
                }}
              >
                <TextInput
                  value={examTitle}
                  onChangeText={setExamTitle}
                  placeholder="Exam Title"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 9,
                    paddingHorizontal: 10,
                    height: 38,
                    fontSize: 13,
                  }}
                />
                <DatePickerField
                  value={examDate}
                  onChange={setExamDate}
                  placeholder="Exam Date (Optional)"
                  clearable
                  compact
                  style={{ backgroundColor: '#ffffff', borderColor: '#fde68a', height: 38 }}
                />
                <TextInput
                  value={syllabus}
                  onChangeText={setSyllabus}
                  placeholder="Syllabus"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 9,
                    paddingHorizontal: 10,
                    height: 38,
                    fontSize: 13,
                  }}
                />
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: '#f1f5f9',
              flexDirection: 'row',
              gap: 10,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: '#dce3df',
                backgroundColor: '#ffffff',
                paddingVertical: 12,
                borderRadius: 12,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSave}
              disabled={updateMutation.isPending}
              activeOpacity={0.85}
              style={{
                flex: 1.4,
                backgroundColor: '#0a4b32',
                paddingVertical: 12,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {updateMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Save size={14} color="#ffffff" />
              )}
              <Text style={{ fontSize: 13, fontWeight: '900', color: '#ffffff' }}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
