import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '../../../services/portalApis';
import { AttendanceStatus } from '../../../types';
import { ArrowLeft, Check, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function AttendanceSession() {
  const params = useLocalSearchParams<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    semester: string;
    shift: string;
  }>();

  const semesterNum = Number(params.semester) || 1;
  const shiftVal = (params.shift as string) || 'FIRST_SHIFT';

  const { data: eligibleData, isLoading, isError, error } = useQuery({
    queryKey: ['eligible-students', params.subjectId, semesterNum, shiftVal],
    queryFn: () =>
      teacherApi.getEligibleStudents({
        subjectId: params.subjectId || '',
        semester: semesterNum,
        shift: shiftVal,
      }),
  });

  const studentsList: any[] = Array.isArray(eligibleData)
    ? eligibleData
    : eligibleData?.students || eligibleData?.data || [];

  const [attendanceMap, setAttendanceMap] = useState<Record<string, AttendanceStatus>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (studentsList.length > 0 && Object.keys(attendanceMap).length === 0) {
      const initialMap: Record<string, AttendanceStatus> = {};
      studentsList.forEach((stu: any) => {
        const id = stu.studentId || stu.id;
        initialMap[id] = 'PRESENT';
      });
      setAttendanceMap(initialMap);
    }
  }, [studentsList]);

  const setSingleStatus = async (studentId: string, status: AttendanceStatus) => {
    await Haptics.selectionAsync();
    setAttendanceMap((prev) => ({ ...prev, [studentId]: status }));
  };

  const handleMarkAllPresent = async () => {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newMap: Record<string, AttendanceStatus> = {};
    studentsList.forEach((s: any) => {
      const id = s.studentId || s.id;
      newMap[id] = 'PRESENT';
    });
    setAttendanceMap(newMap);
  };

  const presentCount = Object.values(attendanceMap).filter((s) => s === 'PRESENT').length;
  const absentCount = Object.values(attendanceMap).filter((s) => s === 'ABSENT').length;
  const lateCount = Object.values(attendanceMap).filter((s) => s === 'LATE').length;

  const handleSubmit = async () => {
    if (studentsList.length === 0) return;

    setIsSubmitting(true);
    try {
      const records = studentsList.map((s: any) => {
        const id = s.studentId || s.id;
        return {
          studentId: id,
          status: attendanceMap[id] || 'PRESENT',
        };
      });

      await teacherApi.createAttendanceSession({
        subjectId: params.subjectId || '',
        semester: semesterNum,
        shift: shiftVal,
        date: new Date().toISOString().split('T')[0],
        type: 'THEORY',
        records,
      });

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Roll Call Submitted',
        `Successfully logged: ${presentCount} Present • ${absentCount} Absent • ${lateCount} Late`,
        [{ text: 'Done', onPress: () => router.back() }]
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to submit attendance session to server.';
      Alert.alert('Submission Error', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      {/* Header Bar */}
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: '#e2e8e4',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: '#f4f6f5',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={18} color="#0f1f17" />
        </TouchableOpacity>

        <View style={{ flex: 1, marginHorizontal: 12 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#0f1f17' }} numberOfLines={1}>
            {params.subjectName || 'Roll Call Session'}
          </Text>
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>
            Code: {params.subjectCode} • Sem {semesterNum} • {shiftVal === 'SECOND_SHIFT' ? '2nd Shift' : '1st Shift'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleMarkAllPresent}
          style={{
            backgroundColor: '#ecfdf5',
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: '#a7f3d0',
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
            All Present
          </Text>
        </TouchableOpacity>
      </View>

      {/* Student List */}
      {isLoading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#0a4b32" />
          <Text style={{ fontSize: 13, color: '#5a6b62', marginTop: 10 }}>Fetching enrolled students...</Text>
        </View>
      ) : isError ? (
        <View style={{ margin: 20, padding: 18, backgroundColor: '#fef2f2', borderRadius: 14, borderWidth: 1, borderColor: '#fecaca' }}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: '#b91c1c' }}>Error Loading Students</Text>
          <Text style={{ fontSize: 12, color: '#7f1d1d', marginTop: 4 }}>
            {(error as any)?.response?.data?.message || (error as any)?.message}
          </Text>
        </View>
      ) : studentsList.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Users size={36} color="#94a3b8" />
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0f1f17', marginTop: 10 }}>
            No Students Found
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
            Ensure students are pre-enrolled or registered in this semester and shift.
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 100 }}>
          {studentsList.map((stu: any, idx: number) => {
            const stuId = stu.studentId || stu.id || `stu-${idx}`;
            const stuName = stu.name || stu.user?.name || `Student ${idx + 1}`;
            const stuRoll = stu.rollNo || stu.student?.rollNo || 'N/A';
            const status = attendanceMap[stuId] || 'PRESENT';

            const isPresent = status === 'PRESENT';
            const isAbsent = status === 'ABSENT';
            const isLate = status === 'LATE';

            return (
              <View
                key={stuId}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: isAbsent ? '#fca5a5' : isLate ? '#fde68a' : '#e2e8e4',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View
                      style={{
                        backgroundColor: '#f1f5f9',
                        paddingHorizontal: 8,
                        paddingVertical: 2,
                        borderRadius: 6,
                        marginRight: 8,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                        #{stuRoll}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0f1f17' }}>
                      {stuName}
                    </Text>
                  </View>
                </View>

                {/* 1-Tap Toggle Segmented Buttons */}
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity
                    onPress={() => setSingleStatus(stuId, 'PRESENT')}
                    activeOpacity={0.7}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isPresent ? '#10b981' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: isPresent ? '#10b981' : '#e2e8e4',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '800', color: isPresent ? '#ffffff' : '#64748b' }}>
                      P
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setSingleStatus(stuId, 'ABSENT')}
                    activeOpacity={0.7}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isAbsent ? '#f43f5e' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: isAbsent ? '#f43f5e' : '#e2e8e4',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '800', color: isAbsent ? '#ffffff' : '#64748b' }}>
                      A
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setSingleStatus(stuId, 'LATE')}
                    activeOpacity={0.7}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isLate ? '#f59e0b' : '#f1f5f9',
                      borderWidth: 1,
                      borderColor: isLate ? '#f59e0b' : '#e2e8e4',
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '800', color: isLate ? '#ffffff' : '#64748b' }}>
                      L
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Sticky Bottom Bar */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#ffffff',
          borderTopWidth: 1,
          borderTopColor: '#e2e8e4',
          paddingHorizontal: 20,
          paddingVertical: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          elevation: 10,
        }}
      >
        <View>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#0f1f17' }}>
            {presentCount} Present • {absentCount} Absent • {lateCount} Late
          </Text>
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>
            Total: {studentsList.length} Students
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleSubmit}
          disabled={isSubmitting || studentsList.length === 0}
          activeOpacity={0.85}
          style={{
            backgroundColor: '#0a4b32',
            paddingHorizontal: 18,
            paddingVertical: 11,
            borderRadius: 12,
            flexDirection: 'row',
            alignItems: 'center',
            opacity: studentsList.length === 0 ? 0.6 : 1,
          }}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Check size={16} color="#ffffff" />
              <Text style={{ fontSize: 14, fontWeight: '800', color: '#ffffff', marginLeft: 6 }}>
                Submit Sheet
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
