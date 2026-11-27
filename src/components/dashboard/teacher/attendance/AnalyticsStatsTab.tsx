import React from 'react';
import { Text, View } from 'react-native';
import { TeacherAttendanceSkeleton } from '@/components/common/Skeleton';
import { SubjectAttendanceStat } from '@/types';
import { BarChart3, BookOpen, Calendar, Layers, TrendingUp } from 'lucide-react-native';

interface AnalyticsStatsTabProps {
  loadingStats: boolean;
  totalHeldSessions: number;
  overallTurnout: number;
  totalTheorySessions: number;
  totalPracticalSessions: number;
  statSubjects: SubjectAttendanceStat[];
}

export const AnalyticsStatsTab: React.FC<AnalyticsStatsTabProps> = ({
  loadingStats,
  totalHeldSessions,
  overallTurnout,
  totalTheorySessions,
  totalPracticalSessions,
  statSubjects,
}) => {
  if (loadingStats) {
    return <TeacherAttendanceSkeleton />;
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
              TOTAL SESSIONS
            </Text>
            <Calendar size={16} color="#0a4b32" />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
            {totalHeldSessions}
          </Text>
          <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>Classes Conducted</Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
              TURNOUT RATE
            </Text>
            <TrendingUp size={16} color="#059669" />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#059669', marginTop: 8 }}>
            {overallTurnout}%
          </Text>
          <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
            Average Student Turnout
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
              CLASSIFICATION
            </Text>
            <Layers size={16} color="#b45309" />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
            {totalTheorySessions} Th / {totalPracticalSessions} Lab
          </Text>
          <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
            Theory &amp; Practical Classes
          </Text>
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#5a6b62' }}>
              ACTIVE COURSES
            </Text>
            <BookOpen size={16} color="#2563eb" />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '900', color: '#0f1f17', marginTop: 8 }}>
            {statSubjects.length}
          </Text>
          <Text style={{ fontSize: 10.5, color: '#5a6b62', marginTop: 2 }}>
            Department Subjects
          </Text>
        </View>
      </View>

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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BarChart3 size={17} color="#0a4b32" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
              Course-wise Attendance Performance
            </Text>
            <Text style={{ fontSize: 11, color: '#5a6b62' }}>
              Detailed breakdown of classes held and attendance rates per course
            </Text>
          </View>
        </View>

        {statSubjects.length === 0 ? (
          <Text style={{ fontSize: 12, color: '#5a6b62', textAlign: 'center', padding: 16 }}>
            No subject attendance stats available yet.
          </Text>
        ) : (
          statSubjects.map((sub) => {
            const pct = Math.round(sub.averageAttendanceRate || 0);
            return (
              <View
                key={sub.subjectId}
                style={{
                  backgroundColor: '#f8faf9',
                  borderRadius: 12,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: '#edf2ef',
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                      {sub.subjectCode}
                    </Text>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', marginTop: 1 }}>
                      {sub.subjectName}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 2 }}>
                      Classes Conducted: {sub.totalSessionsHeld}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '900', color: '#047857' }}>{pct}%</Text>
                </View>
                <View
                  style={{
                    height: 5,
                    backgroundColor: '#e2e8e4',
                    borderRadius: 3,
                    marginTop: 8,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.min(100, Math.max(0, pct))}%`,
                      backgroundColor: '#10b981',
                      borderRadius: 3,
                    }}
                  />
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};
