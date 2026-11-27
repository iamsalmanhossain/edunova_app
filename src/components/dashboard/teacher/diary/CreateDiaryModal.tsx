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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { ClassDiaryEntry } from '@/types';
import { FileUploadField } from '@/components/common/FileUploadField';
import { DatePickerField } from '@/components/common/DatePickerField';
import { X, Send, BookOpen, ChevronDown, Check } from 'lucide-react-native';

interface CreateDiaryModalProps {
  visible: boolean;
  departmentId: string;
  onClose: () => void;
  onSuccess?: () => void;
  onError?: (message: string) => void;
}

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export const CreateDiaryModal: React.FC<CreateDiaryModalProps> = ({
  visible,
  departmentId,
  onClose,
  onSuccess,
  onError,
}) => {
  const queryClient = useQueryClient();
  const { height: windowHeight } = useWindowDimensions();

  const [semester, setSemester] = useState(1);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [chapter, setChapter] = useState('');
  const [topicsCovered, setTopicsCovered] = useState('');
  const [nextClassPlan, setNextClassPlan] = useState('');
  const [notesUrl, setNotesUrl] = useState('');
  const [hasExam, setHasExam] = useState(false);
  const [examTitle, setExamTitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [syllabus, setSyllabus] = useState('');

  const [semPickerOpen, setSemPickerOpen] = useState(false);
  const [subPickerOpen, setSubPickerOpen] = useState(false);

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ['teacher-create-diary-modal-subjects', departmentId, semester],
    queryFn: () => teacherApi.getSubjects(departmentId, semester),
    enabled: visible && Boolean(departmentId),
  });

  useEffect(() => {
    if (subjects.length > 0) {
      if (!subjects.some((s) => s.id === selectedSubjectId)) {
        setSelectedSubjectId(subjects[0].id);
      }
    } else {
      setSelectedSubjectId('');
    }
  }, [subjects, semester]);

  const resetForm = () => {
    setDate(new Date().toISOString().split('T')[0]);
    setChapter('');
    setTopicsCovered('');
    setNextClassPlan('');
    setNotesUrl('');
    setHasExam(false);
    setExamTitle('');
    setExamDate('');
    setSyllabus('');
  };

  const createMutation = useMutation({
    mutationFn: () =>
      teacherApi.createDiary({
        subjectId: selectedSubjectId,
        semester,
        date: date.trim() || new Date().toISOString().split('T')[0],
        chapter: chapter.trim(),
        topicsTaught: topicsCovered.trim(),
        nextClassPlan: nextClassPlan.trim() || undefined,
        classNoteUrl: notesUrl.trim() || undefined,
        classNoteTitle: chapter.trim(),
        hasExam,
        examTitle: hasExam ? examTitle.trim() : undefined,
        examDate: hasExam ? examDate.trim() : undefined,
        examSyllabus: hasExam ? syllabus.trim() : undefined,
      }),
    onSuccess: (createdEntry) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      queryClient.setQueriesData<{ entries: ClassDiaryEntry[]; total: number }>(
        { queryKey: ['teacher-diary'] },
        (old) => {
          if (!old) return old;
          const exists = old.entries.some((e) => e.id === createdEntry.id);
          if (exists) return old;
          return {
            ...old,
            entries: [createdEntry, ...old.entries],
            total: (old.total ?? old.entries.length) + 1,
          };
        }
      );
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary'] });
      void queryClient.refetchQueries({ queryKey: ['teacher-diary'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-diary-recent'] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-upcoming-reminders'] });
      resetForm();
      onClose();
      onSuccess?.();
    },
    onError: (err) => {
      onError?.(err instanceof Error ? err.message : 'Unable to publish diary entry.');
    },
  });

  const handlePublish = () => {
    if (!selectedSubjectId) {
      onError?.('Please select a subject for this diary entry.');
      return;
    }
    if (!chapter.trim() || !topicsCovered.trim()) {
      onError?.('Please enter both chapter title and topics covered.');
      return;
    }
    createMutation.mutate();
  };

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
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
          {/* Header */}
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
                  New Class Diary &amp; Note
                </Text>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                  Share lecture summary, PDF notes &amp; exam alerts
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
            {/* Semester + Date */}
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Semester *
                </Text>
                <TouchableOpacity
                  onPress={() => setSemPickerOpen(true)}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    backgroundColor: '#fafcfb',
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    height: 42,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                    {getOrdinal(semester)} Sem
                  </Text>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                  Date *
                </Text>
                <DatePickerField
                  value={date}
                  onChange={setDate}
                  placeholder="Select date"
                  compact
                  style={{ backgroundColor: '#fafcfb', height: 42 }}
                />
              </View>
            </View>

            {/* Subject */}
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Subject *
              </Text>
              <TouchableOpacity
                onPress={() => setSubPickerOpen(true)}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  height: 42,
                }}
              >
                <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}>
                  {loadingSubjects
                    ? 'Loading subjects...'
                    : activeSubject
                      ? `${activeSubject.code} - ${activeSubject.name}`
                      : 'No subjects in this semester'}
                </Text>
                <ChevronDown size={15} color="#5a6b62" />
              </TouchableOpacity>
            </View>

            {/* Chapter */}
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Chapter Title *
              </Text>
              <TextInput
                value={chapter}
                onChangeText={setChapter}
                placeholder="e.g. Chapter 6: Transactions & Concurrency"
                placeholderTextColor="#94a3b8"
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

            {/* Topics */}
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Topics Covered *
              </Text>
              <TextInput
                value={topicsCovered}
                onChangeText={setTopicsCovered}
                multiline
                numberOfLines={4}
                placeholder="Explain key concepts taught in class..."
                placeholderTextColor="#94a3b8"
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

            {/* Next Class Plan */}
            <View>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
                Next Class Plan (Optional)
              </Text>
              <TextInput
                value={nextClassPlan}
                onChangeText={setNextClassPlan}
                placeholder="e.g. Review questions, lab demo..."
                placeholderTextColor="#94a3b8"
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

            {/* Lecture Notes Attachment */}
            <FileUploadField
              label="Lecture Notes Attachment (PDF or Image)"
              helperText="Attach PDF handouts or board photos (max 10MB)"
              accept="all"
              value={notesUrl || null}
              onUploaded={(url) => setNotesUrl(url)}
              onClear={() => setNotesUrl('')}
            />

            {/* Exam Announcement */}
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
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                  Announce Class Test / Exam?
                </Text>
                <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                  Alert students with a countdown badge
                </Text>
              </View>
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
                  placeholder="Exam Title (e.g. Class Test 2)"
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
                  placeholder="Syllabus (Optional)"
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
              onPress={handlePublish}
              disabled={createMutation.isPending}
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
              {createMutation.isPending ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Send size={14} color="#ffffff" />
              )}
              <Text style={{ fontSize: 13, fontWeight: '900', color: '#ffffff' }}>
                {createMutation.isPending ? 'Publishing...' : 'Publish Diary'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Semester Sub-Modal */}
      <Modal
        visible={semPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemPickerOpen(false)}
      >
        <Pressable
          onPress={() => setSemPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 340,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Semester
            </Text>
            {[1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const active = sem === semester;
              return (
                <TouchableOpacity
                  key={sem}
                  onPress={() => {
                    setSemester(sem);
                    setSemPickerOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    padding: 11,
                    borderRadius: 10,
                    backgroundColor: active ? '#ecfdf5' : '#ffffff',
                    borderWidth: 1,
                    borderColor: active ? '#0a4b32' : '#e2e8e4',
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#0a4b32' : '#0f1f17' }}>
                    {getOrdinal(sem)} Semester
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      {/* Subject Sub-Modal */}
      <Modal
        visible={subPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubPickerOpen(false)}
      >
        <Pressable
          onPress={() => setSubPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 380,
              maxHeight: '70%',
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Subject
            </Text>
            <ScrollView showsVerticalScrollIndicator>
              {subjects.map((sub) => {
                const active = sub.id === selectedSubjectId;
                return (
                  <TouchableOpacity
                    key={sub.id}
                    onPress={() => {
                      setSelectedSubjectId(sub.id);
                      setSubPickerOpen(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 11,
                      borderRadius: 10,
                      backgroundColor: active ? '#ecfdf5' : '#ffffff',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                        {sub.code}
                      </Text>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                        {sub.name}
                      </Text>
                    </View>
                    {active && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </Modal>
  );
};
