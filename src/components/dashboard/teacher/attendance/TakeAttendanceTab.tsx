import React from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { DatePickerField } from '@/components/common/DatePickerField';
import { TeacherAttendanceSkeleton } from '@/components/common/Skeleton';
import {
  AttendanceEligibleStudent,
  AttendanceSessionHistoryItem,
  TeacherSubject,
} from '@/types';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Eye,
  MessageSquare,
  RotateCcw,
  Search,
  Send,
  Users,
  X,
  XCircle,
} from 'lucide-react-native';

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

interface TakeAttendanceTabProps {
  eligibleStudents: AttendanceEligibleStudent[];
  filteredTakeStudents: AttendanceEligibleStudent[];
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  takeSemester: number;
  onOpenSemModal: () => void;
  loadingTakeSubjects: boolean;
  activeTakeSubject?: TeacherSubject;
  onOpenSubModal: () => void;
  sessionDate: string;
  setSessionDate: (d: string) => void;
  classType: 'THEORY' | 'PRACTICAL';
  setClassType: (t: 'THEORY' | 'PRACTICAL') => void;
  duplicateSession?: AttendanceSessionHistoryItem;
  onOpenBreakdown: (id: string) => void;
  loadingStudents: boolean;
  shiftLabel: string;
  onOpenPreEnroll: () => void;
  studentSearch: string;
  setStudentSearch: (s: string) => void;
  statusFilter: 'ALL' | 'PRESENT' | 'ABSENT';
  setStatusFilter: (f: 'ALL' | 'PRESENT' | 'ABSENT') => void;
  attendanceMap: Record<string, 'PRESENT' | 'ABSENT'>;
  setAttendanceMap: React.Dispatch<React.SetStateAction<Record<string, 'PRESENT' | 'ABSENT'>>>;
  remarksMap: Record<string, string>;
  setRemarksMap: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  sessionRemarks: string;
  setSessionRemarks: (r: string) => void;
  isSubmitting: boolean;
  onSubmitAttendance: () => void;
}

export const TakeAttendanceTab: React.FC<TakeAttendanceTabProps> = ({
  eligibleStudents,
  filteredTakeStudents,
  presentCount,
  absentCount,
  attendanceRate,
  takeSemester,
  onOpenSemModal,
  loadingTakeSubjects,
  activeTakeSubject,
  onOpenSubModal,
  sessionDate,
  setSessionDate,
  classType,
  setClassType,
  duplicateSession,
  onOpenBreakdown,
  loadingStudents,
  shiftLabel,
  onOpenPreEnroll,
  studentSearch,
  setStudentSearch,
  statusFilter,
  setStatusFilter,
  attendanceMap,
  setAttendanceMap,
  remarksMap,
  setRemarksMap,
  sessionRemarks,
  setSessionRemarks,
  isSubmitting,
  onSubmitAttendance,
}) => {
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: '#ecfdf5',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CheckCircle2 size={15} color="#0a4b32" />
          </View>
          <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
            Daily Digital Attendance &amp; Roll Call
          </Text>
        </View>
        <Text style={{ fontSize: 11.5, color: '#5a6b62', marginBottom: 12 }}>
          Select semester, subject, and date to record and submit student attendance
        </Text>

        {/* 4-Metric Bar */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#f8faf9',
            borderRadius: 14,
            paddingVertical: 10,
            borderWidth: 1,
            borderColor: '#edf2ef',
            marginBottom: 14,
          }}
        >
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#5a6b62' }}>TOTAL</Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
              {eligibleStudents.length}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#047857' }}>PRESENT</Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#047857', marginTop: 2 }}>
              {presentCount}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#dc2626' }}>ABSENT</Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#dc2626', marginTop: 2 }}>
              {absentCount}
            </Text>
          </View>
          <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text style={{ fontSize: 10, fontWeight: '700', color: '#b45309' }}>RATE</Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0a4b32', marginTop: 2 }}>
              {attendanceRate}%
            </Text>
          </View>
        </View>

        {/* Form Controls */}
        <View style={{ gap: 10 }}>
          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Semester Level *
            </Text>
            <TouchableOpacity
              onPress={onOpenSemModal}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 11,
                backgroundColor: '#ffffff',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                Semester {takeSemester} ({getOrdinal(takeSemester)})
              </Text>
              <ChevronDown size={16} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Course / Subject *
            </Text>
            <TouchableOpacity
              onPress={onOpenSubModal}
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 11,
                backgroundColor: '#ffffff',
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}>
                {loadingTakeSubjects
                  ? 'Loading subjects...'
                  : activeTakeSubject
                    ? `${activeTakeSubject.code} - ${activeTakeSubject.name}`
                    : 'No subjects in this semester'}
              </Text>
              <ChevronDown size={16} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Session Date *
            </Text>
            <DatePickerField
              value={sessionDate}
              onChange={setSessionDate}
              placeholder="Select session date"
            />
          </View>

          <View>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f1f17', marginBottom: 5 }}>
              Class Category
            </Text>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: '#f1f5f3',
                borderRadius: 12,
                padding: 4,
                borderWidth: 1,
                borderColor: '#e2e8e4',
              }}
            >
              {(['THEORY', 'PRACTICAL'] as const).map((cat) => {
                const active = classType === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    onPress={() => setClassType(cat)}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 9,
                      alignItems: 'center',
                      backgroundColor: active ? '#0a4b32' : 'transparent',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: active ? '#ffffff' : '#475569',
                      }}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {duplicateSession && (
            <View
              style={{
                backgroundColor: '#fffbeb',
                borderWidth: 1,
                borderColor: '#fde68a',
                borderRadius: 12,
                padding: 12,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={16} color="#b45309" />
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#92400e', flex: 1 }}>
                  {classType} attendance already submitted for {sessionDate}.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => onOpenBreakdown(duplicateSession.id)}
                style={{
                  alignSelf: 'flex-start',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: '#f59e0b',
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                }}
              >
                <Eye size={13} color="#b45309" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#b45309' }}>
                  View &amp; Edit Existing Session
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      {loadingStudents ? (
        <TeacherAttendanceSkeleton />
      ) : eligibleStudents.length === 0 ? (
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 26,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 8,
          }}
        >
          <Users size={30} color="#94a3b8" />
          <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
            No Students Found in Scope
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center' }}>
            No active or pre-enrolled students for Semester {takeSemester} in {shiftLabel}.
          </Text>
          <TouchableOpacity
            onPress={onOpenPreEnroll}
            style={{
              marginTop: 4,
              backgroundColor: '#ecfdf5',
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
              + Pre-Enroll Missing Students
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              gap: 10,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                borderWidth: 1,
                borderColor: studentSearch ? '#0a4b32' : '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 11,
                height: 42,
                gap: 8,
              }}
            >
              <Search size={15} color="#5a6b62" />
              <TextInput
                value={studentSearch}
                onChangeText={setStudentSearch}
                placeholder="Search by name, roll no, or reg no..."
                placeholderTextColor="#94a3b8"
                style={{ flex: 1, fontSize: 13, fontWeight: '600', color: '#0f1f17' }}
              />
              {studentSearch.length > 0 && (
                <TouchableOpacity onPress={() => setStudentSearch('')}>
                  <X size={15} color="#5a6b62" />
                </TouchableOpacity>
              )}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {(
                [
                  { key: 'ALL', label: `All (${eligibleStudents.length})` },
                  { key: 'PRESENT', label: `Present (${presentCount})` },
                  { key: 'ABSENT', label: `Absent (${absentCount})` },
                ] as const
              ).map((f) => {
                const active = statusFilter === f.key;
                return (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setStatusFilter(f.key)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 999,
                      backgroundColor: active ? '#0a4b32' : '#f8faf9',
                      borderWidth: 1,
                      borderColor: active ? '#0a4b32' : '#e2e8e4',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '800',
                        color: active ? '#ffffff' : '#334155',
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <TouchableOpacity
                onPress={() => {
                  const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                  eligibleStudents.forEach((s) => (next[s.id] = 'PRESENT'));
                  setAttendanceMap(next);
                }}
                style={{
                  backgroundColor: '#ecfdf5',
                  borderWidth: 1,
                  borderColor: '#a7f3d0',
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  borderRadius: 9,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#047857' }}>
                  Mark All Present
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                  eligibleStudents.forEach((s) => (next[s.id] = 'ABSENT'));
                  setAttendanceMap(next);
                }}
                style={{
                  backgroundColor: '#fff1f2',
                  borderWidth: 1,
                  borderColor: '#fecdd3',
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  borderRadius: 9,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#be123c' }}>
                  Mark All Absent
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  const next: Record<string, 'PRESENT' | 'ABSENT'> = {};
                  eligibleStudents.forEach((s) => {
                    next[s.id] =
                      (attendanceMap[s.id] || 'PRESENT') === 'PRESENT' ? 'ABSENT' : 'PRESENT';
                  });
                  setAttendanceMap(next);
                }}
                style={{
                  backgroundColor: '#f8faf9',
                  borderWidth: 1,
                  borderColor: '#dce3df',
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  borderRadius: 9,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <RotateCcw size={12} color="#334155" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155' }}>Invert</Text>
              </TouchableOpacity>
            </View>
          </View>

          {filteredTakeStudents.map((st) => {
            const isPresent = (attendanceMap[st.id] || 'PRESENT') === 'PRESENT';
            return (
              <View
                key={st.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 16,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: isPresent ? '#dce8e1' : '#fecdd3',
                  gap: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      backgroundColor: '#ecfdf5',
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '900', color: '#0a4b32' }}>
                      {st.rollNo}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                      {st.user?.name || 'Student'}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 1 }}>
                      Reg: {st.registrationNo || '—'}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => {
                      void Haptics.selectionAsync().catch(() => {});
                      setAttendanceMap((prev) => ({
                        ...prev,
                        [st.id]: isPresent ? 'ABSENT' : 'PRESENT',
                      }));
                    }}
                    activeOpacity={0.8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      backgroundColor: isPresent ? '#059669' : '#e11d48',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    {isPresent ? (
                      <CheckCircle2 size={14} color="#ffffff" />
                    ) : (
                      <XCircle size={14} color="#ffffff" />
                    )}
                    <Text style={{ fontSize: 11.5, fontWeight: '900', color: '#ffffff' }}>
                      {isPresent ? 'PRESENT' : 'ABSENT'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: '#edf2ef',
                    backgroundColor: '#fafcfb',
                    borderRadius: 10,
                    paddingHorizontal: 10,
                    height: 36,
                    gap: 7,
                  }}
                >
                  <MessageSquare size={13} color="#94a3b8" />
                  <TextInput
                    value={remarksMap[st.id] || ''}
                    onChangeText={(txt) => setRemarksMap((prev) => ({ ...prev, [st.id]: txt }))}
                    placeholder="Add note (e.g. Late, Sick leave)..."
                    placeholderTextColor="#94a3b8"
                    style={{ flex: 1, fontSize: 11.5, color: '#0f1f17' }}
                  />
                </View>
              </View>
            );
          })}

          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              gap: 10,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
              Session Notes / Chapter Covered (Optional)
            </Text>
            <TextInput
              value={sessionRemarks}
              onChangeText={setSessionRemarks}
              placeholder="e.g. Chapter 3: Functions, practical lab experiments..."
              placeholderTextColor="#94a3b8"
              style={{
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 12.5,
                color: '#0f1f17',
              }}
            />

            <TouchableOpacity
              onPress={onSubmitAttendance}
              disabled={isSubmitting || Boolean(duplicateSession)}
              activeOpacity={0.85}
              style={{
                backgroundColor: duplicateSession ? '#94a3b8' : '#0a4b32',
                borderRadius: 13,
                paddingVertical: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Send size={15} color="#ffffff" />
              )}
              <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#ffffff' }}>
                {duplicateSession
                  ? `Already Submitted (${classType})`
                  : isSubmitting
                    ? 'Submitting...'
                    : `Submit Attendance (${presentCount} Present)`}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
};
