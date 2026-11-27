import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { teacherApi } from '@/services/portalApis';
import { TeacherResultDetailStudent } from '@/types';
import { downloadExcelDirectly, downloadPdfDirectly } from '@/utils/downloadPdf';
import { Award, Check, Download, Edit2, FileSpreadsheet, Percent, Search, Users, X } from 'lucide-react-native';

interface ResultDetailModalProps {
  resultId: string | null;
  onClose: () => void;
  onError?: (msg: string) => void;
  onSuccess?: (msg: string) => void;
}

export const ResultDetailModal: React.FC<ResultDetailModalProps> = ({
  resultId,
  onClose,
  onError,
  onSuccess,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [editScore, setEditScore] = useState('');
  const [editRemarks, setEditRemarks] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-result-detail', resultId],
    queryFn: () => teacherApi.getResultDetails(resultId!),
    enabled: Boolean(resultId),
  });

  const updateMarkMutation = useMutation({
    mutationFn: ({
      studentId,
      obtainedMarks,
      remarks,
    }: {
      studentId: string;
      obtainedMarks: number;
      remarks?: string;
    }) => teacherApi.updateSingleMark(resultId!, studentId, { obtainedMarks, remarks }),
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setEditingStudentId(null);
      void queryClient.invalidateQueries({ queryKey: ['teacher-result-detail', resultId] });
      void queryClient.invalidateQueries({ queryKey: ['teacher-results'] });
      onSuccess?.('Student mark updated successfully.');
    },
    onError: (err) => {
      onError?.(err instanceof Error ? err.message : 'Unable to update mark.');
    },
  });

  const exam = data?.exam;
  const students = data?.students || [];

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        (s.registrationNo || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const startEdit = (student: TeacherResultDetailStudent) => {
    setEditingStudentId(student.studentId);
    setEditScore(
      student.marksEntry?.obtainedMarks !== undefined
        ? String(student.marksEntry.obtainedMarks)
        : ''
    );
    setEditRemarks(student.marksEntry?.remarks || '');
  };

  const saveEdit = (student: TeacherResultDetailStudent) => {
    const num = Number(editScore);
    const maxMarks = exam?.totalMarks ?? 100;
    if (editScore.trim() === '' || Number.isNaN(num) || num < 0 || num > maxMarks) {
      onError?.(`Please enter a valid score between 0 and ${maxMarks}.`);
      return;
    }
    updateMarkMutation.mutate({
      studentId: student.studentId,
      obtainedMarks: num,
      remarks: editRemarks.trim() || undefined,
    });
  };

  return (
    <Modal visible={Boolean(resultId)} transparent animationType="fade" onRequestClose={onClose}>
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
            maxWidth: 540,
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
                  borderRadius: 11,
                  backgroundColor: '#ecfdf5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Award size={19} color="#0a4b32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                  {exam?.name || 'Exam Result Details'}
                </Text>
                <Text numberOfLines={1} style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                  {exam ? `${exam.subject.code} • ${exam.subject.name}` : 'Loading exam details...'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: '#f8faf9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} color="#475569" />
            </TouchableOpacity>
          </View>

          {isLoading ? (
            <View style={{ padding: 40, alignItems: 'center' }}>
              <ActivityIndicator size="small" color="#0a4b32" />
              <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
                Loading student marks...
              </Text>
            </View>
          ) : (
            <ScrollView
              style={{ flexShrink: 1 }}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              showsVerticalScrollIndicator
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {exam && (
                <>
                  {/* Exam Header Info matching breakdown spec */}
                  <View style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <View
                        style={{
                          backgroundColor: '#ecfdf5',
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 999,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '900', color: '#0a4b32' }}>
                          {exam.examType.replace(/_/g, ' ')}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11.5, color: '#5a6b62', fontWeight: '600', flex: 1 }}>
                        Semester {exam.semester} •{' '}
                        {exam.shift === 'SECOND_SHIFT' ? '2nd Shift' : '1st Shift'}
                        {exam.session ? ` • Session ${exam.session}` : ''}
                      </Text>
                    </View>

                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
                      {exam.name}
                    </Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0a4b32' }}>
                      {exam.subject.code} - {exam.subject.name}
                    </Text>
                  </View>

                  {/* Total Marks | Pass Marks | Students Strip */}
                  <View
                    style={{
                      backgroundColor: '#f8faf9',
                      borderRadius: 14,
                      paddingVertical: 12,
                      paddingHorizontal: 10,
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                      flexDirection: 'row',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>
                        TOTAL MARKS
                      </Text>
                      <Text style={{ fontSize: 17, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
                        {exam.totalMarks}
                      </Text>
                    </View>
                    <View style={{ width: 1, height: 30, backgroundColor: '#dce3df' }} />
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>
                        PASS MARKS
                      </Text>
                      <Text style={{ fontSize: 17, fontWeight: '900', color: '#0a4b32', marginTop: 2 }}>
                        {exam.passMarks ?? Math.round(exam.totalMarks * 0.4)}
                      </Text>
                    </View>
                    <View style={{ width: 1, height: 30, backgroundColor: '#dce3df' }} />
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>
                        STUDENTS
                      </Text>
                      <Text style={{ fontSize: 17, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
                        {data?.stats?.totalEligibleStudents ?? students.length}
                      </Text>
                    </View>
                  </View>

                  {/* Enrolled Students & Marks Recorded */}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <View
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 9,
                        backgroundColor: '#f8faf9',
                        borderRadius: 14,
                        padding: 12,
                        borderWidth: 1,
                        borderColor: '#e2e8e4',
                      }}
                    >
                      <Users size={18} color="#0a4b32" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>
                          ENROLLED STUDENTS
                        </Text>
                        <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
                          {data?.stats?.totalEligibleStudents ?? students.length} Students
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 9,
                        backgroundColor: '#ecfdf5',
                        borderRadius: 14,
                        padding: 12,
                        borderWidth: 1,
                        borderColor: '#cce5d8',
                      }}
                    >
                      <Award size={18} color="#0a4b32" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>
                          MARKS RECORDED
                        </Text>
                        <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#0a4b32', marginTop: 2 }}>
                          {data?.stats?.marksEnteredCount ?? 0} of{' '}
                          {data?.stats?.totalEligibleStudents ?? students.length}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Pending Marks Banner */}
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      backgroundColor: '#fef8ec',
                      borderRadius: 14,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: '#fde68a',
                    }}
                  >
                    <Percent size={17} color="#b45309" />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#b45309' }}>
                        PENDING MARKS
                      </Text>
                      <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#92400e', marginTop: 1 }}>
                        {data?.stats?.pendingMarksCount ?? 0} Students
                      </Text>
                    </View>
                  </View>

                  {/* Download Marks Actions (PDF & Excel) */}
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity
                      onPress={async () => {
                        try {
                          const url = await teacherApi.getResultPdfUrl(exam.id);
                          await downloadPdfDirectly(
                            url,
                            `${exam.subject.code}_${exam.name}_Marks`
                          );
                        } catch (err) {
                          onError?.(err instanceof Error ? err.message : 'Unable to download PDF.');
                        }
                      }}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: '#0a4b32',
                        borderRadius: 11,
                        paddingHorizontal: 12,
                        paddingVertical: 11,
                      }}
                    >
                      <Download size={14} color="#ffffff" />
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                        Download PDF
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={async () => {
                        try {
                          const url = await teacherApi.getResultExcelUrl(exam.id);
                          await downloadExcelDirectly(
                            url,
                            `${exam.subject.code}_${exam.name}_Marks`
                          );
                        } catch (err) {
                          onError?.(err instanceof Error ? err.message : 'Unable to download Excel.');
                        }
                      }}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        backgroundColor: '#ecfdf5',
                        borderWidth: 1,
                        borderColor: '#cce5d8',
                        borderRadius: 11,
                        paddingHorizontal: 12,
                        paddingVertical: 11,
                      }}
                    >
                      <FileSpreadsheet size={14} color="#0a4b32" />
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                        Download Excel
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}

              {/* Search */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: '#fafcfb',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  borderRadius: 11,
                  paddingHorizontal: 10,
                  height: 40,
                  gap: 8,
                }}
              >
                <Search size={15} color="#5a6b62" />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search student by name or roll..."
                  placeholderTextColor="#8a9991"
                  style={{ flex: 1, fontSize: 13, color: '#0f1f17' }}
                />
              </View>

              {filteredStudents.map((student) => {
                const isEditing = editingStudentId === student.studentId;
                const entry = student.marksEntry;
                return (
                  <View
                    key={student.studentId}
                    style={{
                      backgroundColor: '#ffffff',
                      borderRadius: 14,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: isEditing ? '#0a4b32' : '#e2e8e4',
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <View
                            style={{
                              backgroundColor: '#ecfdf5',
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                              #{student.rollNo}
                            </Text>
                          </View>
                          <Text
                            numberOfLines={1}
                            style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', flex: 1 }}
                          >
                            {student.name}
                          </Text>
                        </View>
                        {!!entry?.remarks && !isEditing && (
                          <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 3 }}>
                            Note: {entry.remarks}
                          </Text>
                        )}
                      </View>

                      {!isEditing && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          {entry ? (
                            <View style={{ alignItems: 'flex-end' }}>
                              <Text style={{ fontSize: 14, fontWeight: '900', color: '#0a4b32' }}>
                                {entry.obtainedMarks} / {entry.totalMarks}
                              </Text>
                              <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#5a6b62' }}>
                                Grade {entry.grade} ({entry.percentage}%)
                              </Text>
                            </View>
                          ) : (
                            <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#94a3b8' }}>
                              Pending
                            </Text>
                          )}

                          <TouchableOpacity
                            onPress={() => startEdit(student)}
                            style={{
                              width: 32,
                              height: 32,
                              borderRadius: 9,
                              backgroundColor: '#f4f7f5',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Edit2 size={14} color="#0a4b32" />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>

                    {isEditing && (
                      <View style={{ marginTop: 10, gap: 8 }}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <TextInput
                            value={editScore}
                            onChangeText={setEditScore}
                            keyboardType="numeric"
                            placeholder={`Marks (0-${exam?.totalMarks ?? 100})`}
                            style={{
                              flex: 1,
                              backgroundColor: '#fafcfb',
                              borderWidth: 1,
                              borderColor: '#dce3df',
                              borderRadius: 9,
                              paddingHorizontal: 10,
                              height: 38,
                              fontSize: 13,
                              fontWeight: '800',
                              color: '#0f1f17',
                            }}
                          />
                          <TextInput
                            value={editRemarks}
                            onChangeText={setEditRemarks}
                            placeholder="Remarks (optional)"
                            style={{
                              flex: 1.5,
                              backgroundColor: '#fafcfb',
                              borderWidth: 1,
                              borderColor: '#dce3df',
                              borderRadius: 9,
                              paddingHorizontal: 10,
                              height: 38,
                              fontSize: 12.5,
                              color: '#0f1f17',
                            }}
                          />
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                          <TouchableOpacity
                            onPress={() => setEditingStudentId(null)}
                            style={{
                              paddingHorizontal: 12,
                              paddingVertical: 7,
                              borderRadius: 8,
                              backgroundColor: '#f4f7f5',
                            }}
                          >
                            <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
                              Cancel
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            disabled={updateMarkMutation.isPending}
                            onPress={() => saveEdit(student)}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 4,
                              paddingHorizontal: 12,
                              paddingVertical: 7,
                              borderRadius: 8,
                              backgroundColor: '#0a4b32',
                            }}
                          >
                            <Check size={13} color="#ffffff" />
                            <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>
                              {updateMarkMutation.isPending ? 'Saving...' : 'Save'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};
