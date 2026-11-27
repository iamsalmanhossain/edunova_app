import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  ActivityIndicator,
  Modal,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { useAuthStore } from '@/store/authStore';
import { FileUploadField } from '@/components/common/FileUploadField';
import { CustomAlertModal } from '@/components/common/CustomAlertModal';
import { DatePickerField } from '@/components/common/DatePickerField';
import { ArrowLeft, ChevronDown, Check, Send } from 'lucide-react-native';

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export default function CreateDiaryEntry() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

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
  const [loading, setLoading] = useState(false);

  const [semModalOpen, setSemModalOpen] = useState(false);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'success' | 'error';
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'success' });

  const { data: overview } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const departmentId =
    overview?.scope?.departmentId ||
    overview?.profile?.department?.id ||
    user?.teacherProfile?.department?.id ||
    '';

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ['teacher-create-diary-subjects', departmentId, semester],
    queryFn: () => teacherApi.getSubjects(departmentId, semester),
    enabled: Boolean(departmentId),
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

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);

  const handlePublish = async () => {
    if (!selectedSubjectId) {
      setAlertState({
        visible: true,
        title: 'Missing Subject',
        message: 'Please select a subject for this diary entry.',
        variant: 'error',
      });
      return;
    }
    if (!chapter.trim() || !topicsCovered.trim()) {
      setAlertState({
        visible: true,
        title: 'Missing Details',
        message: 'Please enter both chapter title and topics covered.',
        variant: 'error',
      });
      return;
    }

    setLoading(true);
    try {
      await teacherApi.createDiary({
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
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['teacher-diary'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-diary-recent'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-upcoming-reminders'] });

      setAlertState({
        visible: true,
        title: 'Diary Published',
        message: 'Class diary entry and notes have been shared with students.',
        variant: 'success',
        onDone: () => router.back(),
      });
    } catch (err) {
      setAlertState({
        visible: true,
        title: 'Publish Failed',
        message: err instanceof Error ? err.message : 'Unable to publish diary entry.',
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 6,
          paddingBottom: 110,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header Bar */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              backgroundColor: '#ffffff',
              borderWidth: 1,
              borderColor: '#e2e8e4',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={18} color="#0f1f17" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 19, fontWeight: '900', color: '#0f1f17' }}>
              Publish Class Diary
            </Text>
            <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
              Share lecture summary, PDF notes &amp; exam alerts
            </Text>
          </View>
        </View>

        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 14,
          }}
        >
          {/* Semester + Date Row */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                Semester *
              </Text>
              <TouchableOpacity
                onPress={() => setSemModalOpen(true)}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  height: 44,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                  {getOrdinal(semester)} Sem
                </Text>
                <ChevronDown size={15} color="#5a6b62" />
              </TouchableOpacity>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
                Date *
              </Text>
              <DatePickerField
                value={date}
                onChange={setDate}
                placeholder="Select date"
              />
            </View>
          </View>

          {/* Subject Picker */}
          <View>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Subject *
            </Text>
            <TouchableOpacity
              onPress={() => setSubModalOpen(true)}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                height: 44,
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
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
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
                height: 44,
                fontSize: 13.5,
                color: '#0f1f17',
              }}
            />
          </View>

          {/* Topics Covered */}
          <View>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Topics Covered in Class *
            </Text>
            <TextInput
              value={topicsCovered}
              onChangeText={setTopicsCovered}
              placeholder="Explain key concepts taught, practical demonstrations..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: '#fafcfb',
                borderRadius: 11,
                borderWidth: 1,
                borderColor: '#dce3df',
                padding: 12,
                minHeight: 88,
                fontSize: 13.5,
                textAlignVertical: 'top',
                color: '#0f1f17',
              }}
            />
          </View>

          {/* Next Class Plan */}
          <View>
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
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
                height: 44,
                fontSize: 13.5,
                color: '#0f1f17',
              }}
            />
          </View>

          {/* Reusable FileUploadField for Lecture Notes PDF/Image */}
          <FileUploadField
            label="Lecture Notes Attachment (PDF or Image)"
            helperText="Attach PDF handouts or board photos (max 10MB)"
            accept="all"
            value={notesUrl || null}
            onUploaded={(url) => setNotesUrl(url)}
            onClear={() => setNotesUrl('')}
          />

          {/* Exam Announcement Switch */}
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: '#f1f5f9',
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                Announce Class Test / Exam?
              </Text>
              <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                Notify students with a countdown badge on their dashboard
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
              <View>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#854d0e', marginBottom: 4 }}>
                  Exam Title
                </Text>
                <TextInput
                  value={examTitle}
                  onChangeText={setExamTitle}
                  placeholder="e.g. Class Test 2"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 9,
                    paddingHorizontal: 10,
                    height: 40,
                    fontSize: 13,
                  }}
                />
              </View>

              <View>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#854d0e', marginBottom: 4 }}>
                  Exam Date
                </Text>
                <DatePickerField
                  value={examDate}
                  onChange={setExamDate}
                  placeholder="Exam Date (Optional)"
                  clearable
                  compact
                  style={{ backgroundColor: '#ffffff', borderColor: '#fde68a' }}
                />
              </View>

              <View>
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#854d0e', marginBottom: 4 }}>
                  Syllabus (Optional)
                </Text>
                <TextInput
                  value={syllabus}
                  onChangeText={setSyllabus}
                  placeholder="e.g. Chapter 1 to 3"
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 9,
                    paddingHorizontal: 10,
                    height: 40,
                    fontSize: 13,
                  }}
                />
              </View>
            </View>
          )}

          <TouchableOpacity
            onPress={() => void handlePublish()}
            disabled={loading}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 13,
              paddingVertical: 14,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginTop: 4,
            }}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Send size={15} color="#ffffff" />
            )}
            <Text style={{ fontSize: 14, fontWeight: '900', color: '#ffffff' }}>
              {loading ? 'Publishing...' : 'Publish Class Diary'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Semester Modal */}
      <Modal
        visible={semModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemModalOpen(false)}
      >
        <Pressable
          onPress={() => setSemModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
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
                    setSemModalOpen(false);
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

      {/* Subject Modal */}
      <Modal
        visible={subModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubModalOpen(false)}
      >
        <Pressable
          onPress={() => setSubModalOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.45)',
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
                      setSubModalOpen(false);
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

      <CustomAlertModal
        visible={alertState.visible}
        title={alertState.title}
        message={alertState.message}
        variant={alertState.variant}
        buttonText="OK"
        onClose={() => {
          const done = alertState.onDone;
          setAlertState((prev) => ({ ...prev, visible: false, onDone: undefined }));
          done?.();
        }}
      />
    </View>
  );
}
