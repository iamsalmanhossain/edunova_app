import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { TeacherAttendanceSkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
import { AttendanceSessionHistoryItem } from '@/types';
import { Calendar, ChevronDown, Clock, Eye, FileText, Filter } from 'lucide-react-native';

interface SessionHistoryTabProps {
  histTotal: number;
  histType: 'ALL' | 'THEORY' | 'PRACTICAL';
  setHistType: (t: 'ALL' | 'THEORY' | 'PRACTICAL') => void;
  histSemester: number | undefined;
  setHistPage: (p: number) => void;
  onOpenSemModal: () => void;
  loadingHistory: boolean;
  historySessions: AttendanceSessionHistoryItem[];
  histPage: number;
  histTotalPages: number;
  onViewSession: (sessionId: string) => void;
}

export const SessionHistoryTab: React.FC<SessionHistoryTabProps> = ({
  histTotal,
  histType,
  setHistType,
  histSemester,
  setHistPage,
  onOpenSemModal,
  loadingHistory,
  historySessions,
  histPage,
  histTotalPages,
  onViewSession,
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: '#ecfdf5',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Clock size={17} color="#0a4b32" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17' }}>
              Attendance Session Logs &amp; History
            </Text>
            <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
              Past roll call sessions, lecture dates, class types, and student turnouts
            </Text>
          </View>
        </View>

        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: '#ecfdf5',
            borderWidth: 1,
            borderColor: '#cce5d8',
            paddingHorizontal: 11,
            paddingVertical: 5,
            borderRadius: 999,
          }}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0a4b32' }}>
            Total Sessions: {histTotal}
          </Text>
        </View>

        {/* Class Type Switch */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#f1f5f3',
            borderRadius: 12,
            padding: 4,
          }}
        >
          {(
            [
              { key: 'ALL', label: 'All Classes' },
              { key: 'THEORY', label: 'Theory' },
              { key: 'PRACTICAL', label: 'Practical' },
            ] as const
          ).map((item) => {
            const active = histType === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  setHistType(item.key);
                  setHistPage(1);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 9,
                  alignItems: 'center',
                  backgroundColor: active ? '#0a4b32' : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: active ? '#ffffff' : '#475569',
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Semester Filter */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Filter size={14} color="#5a6b62" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>Semester:</Text>
          </View>
          <TouchableOpacity
            onPress={onOpenSemModal}
            style={{
              flex: 1,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#dce3df',
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 8,
              backgroundColor: '#ffffff',
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0f1f17' }}>
              {histSemester ? `Semester ${histSemester}` : 'All Semesters'}
            </Text>
            <ChevronDown size={15} color="#5a6b62" />
          </TouchableOpacity>
        </View>
      </View>

      {loadingHistory ? (
        <TeacherAttendanceSkeleton />
      ) : historySessions.length === 0 ? (
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 32,
            alignItems: 'center',
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: '#cbd5e1',
          }}
        >
          <FileText size={34} color="#94a3b8" />
          <Text style={{ fontSize: 14.5, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
            No matching attendance sessions found
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
            Try adjusting your class type or semester filter.
          </Text>
        </View>
      ) : (
        <>
          {historySessions.map((sess) => {
            const total = sess.totalCount ?? 0;
            const present = sess.presentCount ?? 0;
            const turnout = total > 0 ? Math.round((present / total) * 100) : 0;
            return (
              <View
                key={sess.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 6,
                  }}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '900', color: '#0f1f17' }}>
                    {sess.subject.code} - {sess.subject.name}
                  </Text>
                  <View
                    style={{
                      backgroundColor: '#ecfdf5',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: '#cce5d8',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#047857' }}>
                      Semester {sess.semester}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: '#eff6ff',
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: '#bfdbfe',
                    }}
                  >
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#1d4ed8' }}>
                      {sess.type}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Calendar size={12} color="#5a6b62" />
                  <Text style={{ fontSize: 11.5, color: '#5a6b62' }}>
                    {sess.date?.split('T')[0]}
                  </Text>
                </View>

                <View
                  style={{
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <View>
                    <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32' }}>
                      {turnout}% ({present}/{total})
                    </Text>
                    <Text style={{ fontSize: 10.5, color: '#5a6b62' }}>Attendance Turnout</Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => onViewSession(sess.id)}
                    activeOpacity={0.85}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      borderWidth: 1,
                      borderColor: '#dce3df',
                      backgroundColor: '#ffffff',
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                    }}
                  >
                    <Eye size={14} color="#0a4b32" />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#0f1f17' }}>
                      View &amp; Edit
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          <Pagination
            currentPage={histPage}
            totalPages={histTotalPages}
            onPageChange={setHistPage}
          />
        </>
      )}
    </View>
  );
};
