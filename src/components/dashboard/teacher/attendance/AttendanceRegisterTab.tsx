import React from 'react';
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { DatePickerField } from '@/components/common/DatePickerField';
import { TeacherAttendanceSkeleton } from '@/components/common/Skeleton';
import { AttendanceRegisterData, AttendanceRegisterStudent, TeacherSubject } from '@/types';
import { Calendar, ChevronDown, Download, FileText, Search } from 'lucide-react-native';

interface AttendanceRegisterTabProps {
  exportingFile: 'pdf' | 'excel' | null;
  onExportRegister: (format: 'pdf' | 'excel') => void;
  regSemester: number;
  onOpenSemModal: () => void;
  activeRegSubject?: TeacherSubject;
  onOpenSubModal: () => void;
  regFromDate: string;
  setRegFromDate: (d: string) => void;
  regToDate: string;
  setRegToDate: (d: string) => void;
  onLoadRegister: () => void;
  registerData?: AttendanceRegisterData;
  regStudents: AttendanceRegisterStudent[];
  regDates: string[];
  regSearch: string;
  setRegSearch: (s: string) => void;
  loadingRegister: boolean;
}

export const AttendanceRegisterTab: React.FC<AttendanceRegisterTabProps> = ({
  exportingFile,
  onExportRegister,
  regSemester,
  onOpenSemModal,
  activeRegSubject,
  onOpenSubModal,
  regFromDate,
  setRegFromDate,
  regToDate,
  setRegToDate,
  onLoadRegister,
  registerData,
  regStudents,
  regDates,
  regSearch,
  setRegSearch,
  loadingRegister,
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
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Calendar size={17} color="#0a4b32" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
              Multi-Date Attendance Register
            </Text>
            <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
              View date-by-date student roll sheet and export official landscape reports
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <TouchableOpacity
            onPress={() => onExportRegister('pdf')}
            disabled={exportingFile !== null}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingVertical: 10,
              backgroundColor: '#ffffff',
            }}
          >
            {exportingFile === 'pdf' ? (
              <ActivityIndicator size="small" color="#dc2626" />
            ) : (
              <Download size={14} color="#dc2626" />
            )}
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>Export PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onExportRegister('excel')}
            disabled={exportingFile !== null}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 11,
              paddingVertical: 10,
              backgroundColor: '#ffffff',
            }}
          >
            {exportingFile === 'excel' ? (
              <ActivityIndicator size="small" color="#059669" />
            ) : (
              <FileText size={14} color="#059669" />
            )}
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>Export Excel</Text>
          </TouchableOpacity>
        </View>

        <View style={{ gap: 10 }}>
          <View>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
              SEMESTER *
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
                paddingVertical: 10,
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17' }}>
                Semester {regSemester}
              </Text>
              <ChevronDown size={15} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
              SELECT SUBJECT *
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
                paddingVertical: 10,
              }}
            >
              <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: '#0f1f17', flex: 1 }}>
                {activeRegSubject
                  ? `${activeRegSubject.code} - ${activeRegSubject.name}`
                  : 'Select Subject'}
              </Text>
              <ChevronDown size={15} color="#5a6b62" />
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                FROM DATE
              </Text>
              <DatePickerField
                value={regFromDate}
                onChange={setRegFromDate}
                placeholder="From date"
                clearable
                compact
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62', marginBottom: 4 }}>
                TO DATE
              </Text>
              <DatePickerField
                value={regToDate}
                onChange={setRegToDate}
                placeholder="To date"
                clearable
                compact
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={onLoadRegister}
            activeOpacity={0.85}
            style={{
              backgroundColor: '#0a4b32',
              borderRadius: 12,
              paddingVertical: 12,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#ffffff' }}>Load Register</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
            ENROLLED
          </Text>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 4 }}>
            {registerData?.summary?.totalStudents ?? regStudents.length}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
            CLASSES
          </Text>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 4 }}>
            {registerData?.summary?.totalClassDays ?? registerData?.totalHeld ?? regDates.length}
          </Text>
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 14,
            padding: 12,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '800', color: '#5a6b62' }}>
            AVG TURNOUT
          </Text>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#b45309', marginTop: 4 }}>
            {Math.round(registerData?.summary?.averageAttendanceRate ?? 0)}%
          </Text>
        </View>
      </View>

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
            borderColor: '#dce3df',
            borderRadius: 11,
            paddingHorizontal: 11,
            height: 40,
            gap: 8,
          }}
        >
          <Search size={15} color="#5a6b62" />
          <TextInput
            value={regSearch}
            onChangeText={setRegSearch}
            placeholder="Filter by roll or student name..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, fontSize: 12.5, color: '#0f1f17' }}
          />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>Swipe horizontally to view dates</Text>
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
            Showing {regStudents.length} Students
          </Text>
        </View>

        {loadingRegister ? (
          <TeacherAttendanceSkeleton />
        ) : regStudents.length === 0 ? (
          <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 20 }}>
            No register records found for this selection.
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
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#0a4b32',
                  paddingVertical: 10,
                  paddingHorizontal: 10,
                }}
              >
                <Text style={{ width: 76, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                  ROLL NO
                </Text>
                <Text style={{ width: 150, fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                  STUDENT NAME
                </Text>
                <Text style={{ width: 42, fontSize: 11, fontWeight: '800', color: '#a7f3d0', textAlign: 'center' }}>
                  P
                </Text>
                <Text style={{ width: 42, fontSize: 11, fontWeight: '800', color: '#fda4af', textAlign: 'center' }}>
                  A
                </Text>
                <Text style={{ width: 50, fontSize: 11, fontWeight: '800', color: '#fde68a', textAlign: 'center' }}>
                  %
                </Text>
                {regDates.map((d) => (
                  <Text
                    key={d}
                    style={{ width: 64, fontSize: 10, fontWeight: '700', color: '#e2f5ec', textAlign: 'center' }}
                  >
                    {d.slice(5)}
                  </Text>
                ))}
              </View>

              {regStudents.map((row, idx) => (
                <View
                  key={row.studentId}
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
                  <Text style={{ width: 76, fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
                    {row.rollNo}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ width: 150, fontSize: 12, fontWeight: '700', color: '#0f1f17', paddingRight: 6 }}
                  >
                    {row.name}
                  </Text>
                  <Text style={{ width: 42, fontSize: 11.5, fontWeight: '800', color: '#047857', textAlign: 'center' }}>
                    {row.totalPresent}
                  </Text>
                  <Text style={{ width: 42, fontSize: 11.5, fontWeight: '800', color: '#dc2626', textAlign: 'center' }}>
                    {row.totalAbsent}
                  </Text>
                  <Text style={{ width: 50, fontSize: 11.5, fontWeight: '900', color: '#0f1f17', textAlign: 'center' }}>
                    {Math.round(row.percentage)}%
                  </Text>
                  {regDates.map((d) => {
                    const mark =
                      row.attendanceMap?.[d] ||
                      (row.statuses?.[d] === 'PRESENT'
                        ? 'P'
                        : row.statuses?.[d] === 'ABSENT'
                          ? 'A'
                          : '-');
                    return (
                      <Text
                        key={d}
                        style={{
                          width: 64,
                          fontSize: 11,
                          fontWeight: '800',
                          textAlign: 'center',
                          color: mark === 'P' ? '#047857' : mark === 'A' ? '#dc2626' : '#94a3b8',
                        }}
                      >
                        {mark}
                      </Text>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  );
};
