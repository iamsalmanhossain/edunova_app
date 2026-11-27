import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { academicFeaturesService, teacherApi } from '../../services/portalApis';
import { downloadPdfDirectly } from '../../utils/downloadPdf';
import {
  Award,
  Download,
  X,
  ChevronDown,
  Check,
  Calendar,
  Users,
  BarChart3,
  GraduationCap,
} from 'lucide-react-native';

interface MasterOverviewModalProps {
  visible: boolean;
  onClose: () => void;
  departmentId: string;
  instituteName: string;
  departmentName: string;
}

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

export const MasterOverviewModal: React.FC<MasterOverviewModalProps> = ({
  visible,
  onClose,
  departmentId,
  instituteName,
  departmentName,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const [selectedSemester, setSelectedSemester] = useState<number>(1);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [semesterPickerOpen, setSemesterPickerOpen] = useState(false);
  const [subjectPickerOpen, setSubjectPickerOpen] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  const { data: subjects = [], isLoading: loadingSubjects } = useQuery({
    queryKey: ['master-overview-subjects', departmentId, selectedSemester],
    queryFn: () => teacherApi.getSubjects(departmentId, selectedSemester),
    enabled: visible && Boolean(departmentId),
  });

  // Auto-select first subject when semester or subjects list changes
  useEffect(() => {
    if (subjects.length > 0) {
      const stillExists = subjects.some((s) => s.id === selectedSubjectId);
      if (!stillExists) {
        setSelectedSubjectId(subjects[0].id);
      }
    } else {
      setSelectedSubjectId('');
    }
  }, [subjects, selectedSemester]);

  const {
    data: masterData,
    isLoading: loadingMaster,
    isError: isMasterError,
    error: masterError,
  } = useQuery({
    queryKey: ['master-subject-overview', selectedSubjectId, selectedSemester],
    queryFn: () =>
      academicFeaturesService.getMasterSubjectOverview(selectedSubjectId, selectedSemester),
    enabled: visible && Boolean(selectedSubjectId),
  });

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const students = masterData?.students || [];

  const handleExportPdf = async () => {
    if (!selectedSubjectId) {
      Alert.alert('Select Subject', 'Please select a subject first.');
      return;
    }
    setExportingPdf(true);
    try {
      const pdfUrl = await teacherApi.getSubjectMasterOverviewPdfUrl(
        selectedSubjectId,
        selectedSemester
      );
      await downloadPdfDirectly(
        pdfUrl,
        `${selectedSubject?.code || 'Master'}_${selectedSubject?.name || 'Overview'}_Sem${selectedSemester}`
      );
    } catch (err) {
      Alert.alert(
        'Export Error',
        err instanceof Error ? err.message : 'Unable to generate Master Overview PDF.'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(15, 31, 23, 0.55)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 12,
        }}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={{
            width: '100%',
            maxWidth: 680,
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
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 14,
              borderBottomWidth: 1,
              borderBottomColor: '#f1f5f9',
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  backgroundColor: '#0a4b32',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Award size={20} color="#fde68a" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                  Master Academic &amp; Attendance Report
                </Text>
                <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2 }}>
                  Comprehensive evaluation linking daily attendance &amp; exam marks
                </Text>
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

            <TouchableOpacity
              onPress={() => void handleExportPdf()}
              disabled={!selectedSubjectId || exportingPdf}
              activeOpacity={0.85}
              style={{
                backgroundColor: selectedSubjectId ? '#0a4b32' : '#94a3b8',
                borderRadius: 12,
                paddingVertical: 11,
                paddingHorizontal: 16,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {exportingPdf ? (
                <ActivityIndicator size="small" color="#fde68a" />
              ) : (
                <Download size={15} color="#fde68a" />
              )}
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>
                {exportingPdf ? 'Downloading PDF...' : 'Export Master PDF (Landscape)'}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            {/* Filter Controls */}
            <View
              style={{
                padding: 16,
                backgroundColor: '#f8faf9',
                borderBottomWidth: 1,
                borderBottomColor: '#edf2ef',
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 72, fontSize: 12, fontWeight: '700', color: '#475569' }}>
                  Semester:
                </Text>
                <TouchableOpacity
                  onPress={() => setSemesterPickerOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: '#0a4b32',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
                    {getOrdinal(selectedSemester)} Semester
                  </Text>
                  <ChevronDown size={15} color="#0a4b32" />
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 72, fontSize: 12, fontWeight: '700', color: '#475569' }}>
                  Subject:
                </Text>
                <TouchableOpacity
                  onPress={() => setSubjectPickerOpen(true)}
                  activeOpacity={0.85}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#ffffff',
                    borderWidth: 1,
                    borderColor: '#dce3df',
                    borderRadius: 11,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}
                  >
                    {loadingSubjects
                      ? 'Loading subjects...'
                      : selectedSubject
                        ? `${selectedSubject.code} - ${selectedSubject.name}`
                        : 'No subjects in this semester'}
                  </Text>
                  <ChevronDown size={15} color="#5a6b62" />
                </TouchableOpacity>
              </View>
            </View>

            {/* 4-Metric Summary Strip */}
            <View
              style={{
                padding: 14,
                backgroundColor: '#f3f7f5',
                borderBottomWidth: 1,
                borderBottomColor: '#e2e8e4',
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Calendar size={16} color="#0a4b32" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Classes Held (T | P)
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '900', color: '#0f1f17' }}>
                      {masterData?.totalClassesHeld ?? 0} ({masterData?.theoryClassesHeld ?? 0} T |{' '}
                      {masterData?.practicalClassesHeld ?? 0} P)
                    </Text>
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Users size={16} color="#047857" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Class Avg Attendance
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '900', color: '#047857' }}>
                      {Math.round(masterData?.classAvgAttendance ?? 0)}%
                    </Text>
                  </View>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <BarChart3 size={16} color="#b45309" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Class Avg Score
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '900', color: '#b45309' }}>
                      {Math.round(masterData?.classAvgMarksPct ?? 0)}%
                    </Text>
                  </View>
                </View>

                <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <GraduationCap size={16} color="#0a4b32" />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>
                      Total Evaluated
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 12.5, fontWeight: '900', color: '#0f1f17' }}>
                      {students.length} Students
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Preview Table */}
            <View style={{ padding: 14 }}>
              {loadingMaster ? (
                <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color="#0a4b32" />
                  <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 8 }}>
                    Loading master overview...
                  </Text>
                </View>
              ) : isMasterError ? (
                <Text style={{ fontSize: 12, color: '#dc2626', textAlign: 'center', padding: 20 }}>
                  {masterError instanceof Error
                    ? masterError.message
                    : 'Unable to load subject overview.'}
                </Text>
              ) : students.length === 0 ? (
                <Text style={{ fontSize: 12.5, color: '#5a6b62', textAlign: 'center', padding: 24 }}>
                  No student records found for this subject yet.
                </Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
                  <View
                    style={{
                      borderWidth: 1,
                      borderColor: '#e2e8e4',
                      borderRadius: 12,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Table Header */}
                    <View
                      style={{
                        flexDirection: 'row',
                        backgroundColor: '#0a4b32',
                        paddingVertical: 10,
                        paddingHorizontal: 10,
                      }}
                    >
                      <Text style={{ width: 68, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                        Roll
                      </Text>
                      <Text style={{ width: 150, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                        Student Name
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#a7f3d0', textAlign: 'center' }}>
                        T.Pres
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#fda4af', textAlign: 'center' }}>
                        T.Abs
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#ffffff', textAlign: 'center' }}>
                        T.%
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#a7f3d0', textAlign: 'center' }}>
                        P.Pres
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#fda4af', textAlign: 'center' }}>
                        P.Abs
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#ffffff', textAlign: 'center' }}>
                        P.%
                      </Text>
                      <Text style={{ width: 62, fontSize: 11, fontWeight: '800', color: '#fde68a', textAlign: 'center' }}>
                        Marks %
                      </Text>
                      <Text style={{ width: 52, fontSize: 11, fontWeight: '800', color: '#fde68a', textAlign: 'center' }}>
                        Grade
                      </Text>
                    </View>

                    {/* Table Rows */}
                    {students.map((row, idx) => (
                      <View
                        key={row.studentId || idx}
                        style={{
                          flexDirection: 'row',
                          paddingVertical: 9,
                          paddingHorizontal: 10,
                          backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8faf9',
                          borderTopWidth: 1,
                          borderTopColor: '#edf2ef',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ width: 68, fontSize: 11.5, fontWeight: '700', color: '#0f1f17' }}>
                          {row.rollNo}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={{ width: 150, fontSize: 12, fontWeight: '700', color: '#0f1f17', paddingRight: 6 }}
                        >
                          {row.studentName}
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '700', color: '#047857', textAlign: 'center' }}>
                          {row.theoryPresent}
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '700', color: '#dc2626', textAlign: 'center' }}>
                          {row.theoryAbsent}
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '800', color: '#0f1f17', textAlign: 'center' }}>
                          {Math.round(row.theoryAttdPct)}%
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '700', color: '#047857', textAlign: 'center' }}>
                          {row.practicalPresent}
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '700', color: '#dc2626', textAlign: 'center' }}>
                          {row.practicalAbsent}
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '800', color: '#0f1f17', textAlign: 'center' }}>
                          {Math.round(row.practicalAttdPct)}%
                        </Text>
                        <Text style={{ width: 62, fontSize: 11.5, fontWeight: '800', color: '#b45309', textAlign: 'center' }}>
                          {Math.round(row.overallPercentage)}%
                        </Text>
                        <Text style={{ width: 52, fontSize: 11.5, fontWeight: '900', color: '#0a4b32', textAlign: 'center' }}>
                          {row.overallGrade || '—'}
                        </Text>
                      </View>
                    ))}
                  </View>
                </ScrollView>
              )}
            </View>
          </ScrollView>

          {/* Footer */}
          <View
            style={{
              paddingHorizontal: 16,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: '#e2e8e4',
              backgroundColor: '#f8faf9',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Text style={{ fontSize: 11, color: '#475569', flex: 1 }}>
              Institute: <Text style={{ fontWeight: '800', color: '#0f1f17' }}>{instituteName}</Text> • Dept:{' '}
              <Text style={{ fontWeight: '800', color: '#0f1f17' }}>{departmentName}</Text>
            </Text>

            <TouchableOpacity
              onPress={onClose}
              style={{
                flexShrink: 0,
                backgroundColor: '#ffffff',
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 10,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                Close Window
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Semester Picker Sub-Modal */}
      <Modal
        visible={semesterPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSemesterPickerOpen(false)}
      >
        <Pressable
          onPress={() => setSemesterPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <Pressable
            onPress={() => {}}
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
              const active = sem === selectedSemester;
              return (
                <TouchableOpacity
                  key={sem}
                  onPress={() => {
                    setSelectedSemester(sem);
                    setSemesterPickerOpen(false);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 11,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: active ? '#ecfdf5' : '#ffffff',
                    borderWidth: 1,
                    borderColor: active ? '#0a4b32' : '#e2e8e4',
                    marginBottom: 8,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: active ? '#0a4b32' : '#0f1f17',
                    }}
                  >
                    {getOrdinal(sem)} Semester
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Subject Picker Sub-Modal */}
      <Modal
        visible={subjectPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSubjectPickerOpen(false)}
      >
        <Pressable
          onPress={() => setSubjectPickerOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
          }}
        >
          <Pressable
            onPress={() => {}}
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
              Select Subject ({getOrdinal(selectedSemester)} Sem)
            </Text>
            {subjects.length === 0 ? (
              <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 16 }}>
                No subjects available in this semester.
              </Text>
            ) : (
              <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
                {subjects.map((sub) => {
                  const active = sub.id === selectedSubjectId;
                  return (
                    <TouchableOpacity
                      key={sub.id}
                      onPress={() => {
                        setSelectedSubjectId(sub.id);
                        setSubjectPickerOpen(false);
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 11,
                        paddingHorizontal: 12,
                        borderRadius: 10,
                        backgroundColor: active ? '#ecfdf5' : '#ffffff',
                        borderWidth: 1,
                        borderColor: active ? '#0a4b32' : '#e2e8e4',
                        marginBottom: 8,
                        gap: 8,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#0a4b32' }}>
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
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
};
