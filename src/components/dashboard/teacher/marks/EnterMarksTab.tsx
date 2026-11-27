import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ExamType, MarksStudentItem, MarksSubjectItem } from '@/types';
import { ChevronDown, Search, Send, X } from 'lucide-react-native';

const EXAM_TYPES: Array<{ value: ExamType; label: string }> = [
  { value: 'CLASS_TEST', label: 'Class Test' },
  { value: 'MID_TERM', label: 'Mid Term' },
  { value: 'FINAL', label: 'Final' },
  { value: 'QUIZ', label: 'Quiz' },
  { value: 'ASSIGNMENT', label: 'Assignment' },
  { value: 'LAB', label: 'Lab' },
];

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

interface EnterMarksTabProps {
  semester: number;
  onOpenSemModal: () => void;
  loadingSubjects: boolean;
  activeSubject?: MarksSubjectItem;
  onOpenSubModal: () => void;
  examType: ExamType;
  setExamType: (t: ExamType) => void;
  examName: string;
  setExamName: (n: string) => void;
  totalMarks: string;
  setTotalMarks: (m: string) => void;
  passMarks: string;
  setPassMarks: (m: string) => void;
  publishNow: boolean;
  setPublishNow: (p: boolean) => void;
  students: MarksStudentItem[];
  filteredStudents: MarksStudentItem[];
  enteredCount: number;
  passingCount: number;
  avgPercent: number;
  marksMap: Record<string, string>;
  setMarksMap: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onFillFullMarks: () => void;
  studentSearch: string;
  setStudentSearch: (s: string) => void;
  loadingStudents: boolean;
  isSubmitting: boolean;
  onSaveMarks: () => void;
}

export const EnterMarksTab: React.FC<EnterMarksTabProps> = ({
  semester,
  onOpenSemModal,
  loadingSubjects,
  activeSubject,
  onOpenSubModal,
  examType,
  setExamType,
  examName,
  setExamName,
  totalMarks,
  setTotalMarks,
  passMarks,
  setPassMarks,
  publishNow,
  setPublishNow,
  students,
  filteredStudents,
  enteredCount,
  passingCount,
  avgPercent,
  marksMap,
  setMarksMap,
  onFillFullMarks,
  studentSearch,
  setStudentSearch,
  loadingStudents,
  isSubmitting,
  onSaveMarks,
}) => {
  return (
    <View style={{ gap: 14 }}>
      {/* Assessment Setup Card */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 12,
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>Assessment Setup</Text>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 0.9 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
              Semester *
            </Text>
            <TouchableOpacity
              onPress={onOpenSemModal}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 11,
                height: 42,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                {getOrdinal(semester)} Sem
              </Text>
              <ChevronDown size={15} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View style={{ flex: 1.5 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
              Subject *
            </Text>
            <TouchableOpacity
              onPress={onOpenSubModal}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 11,
                height: 42,
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  color: activeSubject ? '#0f1f17' : '#8a9991',
                  flex: 1,
                }}
              >
                {loadingSubjects
                  ? 'Loading...'
                  : activeSubject
                    ? `${activeSubject.code} - ${activeSubject.name}`
                    : 'No subjects'}
              </Text>
              <ChevronDown size={15} color="#5a6b62" />
            </TouchableOpacity>
          </View>
        </View>

        <View>
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 6 }}>
            Exam Category
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 7 }}>
              {EXAM_TYPES.map((t) => {
                const active = examType === t.value;
                return (
                  <TouchableOpacity
                    key={t.value}
                    onPress={() => setExamType(t.value)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 10,
                      backgroundColor: active ? '#0a4b32' : '#f4f7f5',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '800',
                        color: active ? '#ffffff' : '#475569',
                      }}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 2 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
              Exam Title *
            </Text>
            <TextInput
              value={examName}
              onChangeText={setExamName}
              placeholder="e.g. Class Test 1"
              style={{
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                height: 42,
                fontSize: 13,
                fontWeight: '700',
                color: '#0f1f17',
              }}
            />
          </View>
          <View style={{ flex: 0.8 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
              Total *
            </Text>
            <TextInput
              value={totalMarks}
              onChangeText={setTotalMarks}
              keyboardType="number-pad"
              placeholder="30"
              style={{
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 8,
                height: 42,
                fontSize: 13,
                fontWeight: '800',
                textAlign: 'center',
                color: '#0f1f17',
              }}
            />
          </View>
          <View style={{ flex: 0.8 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 4 }}>
              Pass
            </Text>
            <TextInput
              value={passMarks}
              onChangeText={setPassMarks}
              keyboardType="number-pad"
              placeholder="12"
              style={{
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 8,
                height: 42,
                fontSize: 13,
                fontWeight: '800',
                textAlign: 'center',
                color: '#0f1f17',
              }}
            />
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: publishNow ? '#ecfdf5' : '#f8faf9',
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 9,
            borderWidth: 1,
            borderColor: publishNow ? '#a7f3d0' : '#e2e8e4',
          }}
        >
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17' }}>
              Publish Immediately
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62' }}>
              {publishNow
                ? 'Students will see marks immediately after saving'
                : 'Save as draft first (you can publish later)'}
            </Text>
          </View>
          <Switch
            value={publishNow}
            onValueChange={setPublishNow}
            trackColor={{ false: '#cbd5e1', true: '#0a4b32' }}
            thumbColor="#ffffff"
          />
        </View>
      </View>

      {/* Student Roster Card */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
            gap: 8,
          }}
        >
          <View>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
              Student Score Sheet
            </Text>
            <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
              Entered: {enteredCount} / {students.length} students
            </Text>
          </View>

          {students.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity
                onPress={onFillFullMarks}
                style={{
                  backgroundColor: '#ecfdf5',
                  paddingHorizontal: 9,
                  paddingVertical: 6,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>Fill Full</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMarksMap({})}
                style={{
                  backgroundColor: '#f4f7f5',
                  paddingHorizontal: 9,
                  paddingVertical: 6,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#5a6b62' }}>Clear</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#fafcfb',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            paddingVertical: 9,
            marginBottom: 12,
          }}
        >
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>TOTAL</Text>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginTop: 1 }}>
              {students.length}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>ENTERED</Text>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
              {enteredCount}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>PASSING</Text>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
              {passingCount}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#b45309' }}>AVG %</Text>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
              {avgPercent}%
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#fafcfb',
            borderWidth: 1,
            borderColor: '#dce3df',
            borderRadius: 11,
            paddingHorizontal: 11,
            height: 40,
            gap: 8,
            marginBottom: 12,
          }}
        >
          <Search size={15} color="#5a6b62" />
          <TextInput
            value={studentSearch}
            onChangeText={setStudentSearch}
            placeholder="Search by student name or roll..."
            placeholderTextColor="#8a9991"
            style={{ flex: 1, fontSize: 13, color: '#0f1f17' }}
          />
          {studentSearch.length > 0 && (
            <TouchableOpacity onPress={() => setStudentSearch('')}>
              <X size={15} color="#5a6b62" />
            </TouchableOpacity>
          )}
        </View>

        {loadingStudents ? (
          <View style={{ paddingVertical: 28, alignItems: 'center' }}>
            <ActivityIndicator size="small" color="#0a4b32" />
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
              Loading enrolled students...
            </Text>
          </View>
        ) : filteredStudents.length === 0 ? (
          <View style={{ paddingVertical: 26, alignItems: 'center' }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#5a6b62' }}>
              {students.length === 0
                ? 'No eligible students found for this subject & shift.'
                : 'No students match your search.'}
            </Text>
          </View>
        ) : (
          filteredStudents.map((s, idx) => {
            const rawVal = marksMap[s.studentId] ?? '';
            const numVal = Number(rawVal);
            const maxVal = Number(totalMarks) || 30;
            const passVal = Number(passMarks) || Math.round(maxVal * 0.4);
            const hasScore = rawVal.trim() !== '' && !Number.isNaN(numVal);
            const isInvalid = hasScore && (numVal < 0 || numVal > maxVal);
            const isPass = hasScore && !isInvalid && numVal >= passVal;

            return (
              <View
                key={s.studentId}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderBottomWidth: idx === filteredStudents.length - 1 ? 0 : 1,
                  borderBottomColor: '#f1f5f3',
                  gap: 10,
                }}
              >
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                    <View
                      style={{
                        backgroundColor: '#ecfdf5',
                        paddingHorizontal: 7,
                        paddingVertical: 3,
                        borderRadius: 6,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                        {s.rollNo}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', flex: 1 }}
                    >
                      {s.name}
                    </Text>
                  </View>
                  {hasScore && (
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '700',
                        color: isInvalid ? '#dc2626' : isPass ? '#0a4b32' : '#d97706',
                        marginTop: 3,
                      }}
                    >
                      {isInvalid
                        ? `Exceeds max (${maxVal})`
                        : `${Math.round((numVal / maxVal) * 100)}% • ${isPass ? 'Pass' : 'Below Pass'}`}
                    </Text>
                  )}
                </View>

                <TextInput
                  value={rawVal}
                  onChangeText={(val) =>
                    setMarksMap((prev) => ({ ...prev, [s.studentId]: val }))
                  }
                  keyboardType="numeric"
                  placeholder={`/ ${totalMarks || '30'}`}
                  placeholderTextColor="#94a3b8"
                  style={{
                    width: 82,
                    height: 40,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: isInvalid ? '#dc2626' : hasScore ? '#0a4b32' : '#dce3df',
                    backgroundColor: hasScore ? '#f4fbf7' : '#fafcfb',
                    textAlign: 'center',
                    fontSize: 14,
                    fontWeight: '900',
                    color: isInvalid ? '#dc2626' : '#0f1f17',
                  }}
                />
              </View>
            );
          })
        )}

        <TouchableOpacity
          onPress={onSaveMarks}
          disabled={isSubmitting || students.length === 0}
          style={{
            marginTop: 16,
            backgroundColor: '#0a4b32',
            borderRadius: 13,
            height: 48,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            opacity: isSubmitting || students.length === 0 ? 0.55 : 1,
          }}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Send size={16} color="#ffffff" />
          )}
          <Text style={{ fontSize: 14, fontWeight: '900', color: '#ffffff' }}>
            {isSubmitting
              ? 'Submitting...'
              : publishNow
                ? `Publish Marks (${enteredCount} Students)`
                : `Save as Draft (${enteredCount} Students)`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
