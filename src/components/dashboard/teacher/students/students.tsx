import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { teacherApi } from '@/services/portalApis';
import { syncEngine } from '@/offline/syncEngine';
import { useAuthStore } from '@/store/authStore';
import { Pagination } from '@/components/common/Pagination';
import { Skeleton } from '@/components/common/Skeleton';
import { StudentDetailModal } from '@/components/dashboard/teacher/students/StudentDetailModal';
import { TeacherStudentItem } from '@/types';
import {
  Check,
  ChevronDown,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react-native';

const STUDENTS_PAGE_SIZE = 15;

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function getInitials(name?: string): string {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatShift(shift?: string | null): string {
  if (!shift) return '1st Shift';
  return shift.includes('SECOND') ? '2nd Shift' : '1st Shift';
}

export default function TeacherStudentsScreen() {
  const { height: windowHeight } = useWindowDimensions();
  const { activeShift } = useAuthStore();

  const [semester, setSemester] = useState<number | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [semModalOpen, setSemModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<TeacherStudentItem | null>(null);

  const { data: overview } = useQuery({
    queryKey: ['teacher-overview'],
    queryFn: () => teacherApi.getOverview(),
  });

  const {
    data: studentsData,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['teacher-all-students', semester, searchQuery.trim(), page],
    queryFn: () =>
      teacherApi.getStudents({
        semester,
        search: searchQuery.trim() || undefined,
        page,
        limit: STUDENTS_PAGE_SIZE,
      }),
  });

  const students = studentsData?.data || [];
  const totalStudents = studentsData?.meta?.total ?? students.length;
  const totalPages = studentsData?.meta?.totalPages ?? Math.max(1, Math.ceil(totalStudents / STUDENTS_PAGE_SIZE));

  const departmentName = overview?.scope?.departmentName || 'Department';
  const shiftLabel = formatShift(overview?.scope?.shift || activeShift);

  const hasFilters = semester !== undefined || searchQuery.trim().length > 0;

  const activeCount = useMemo(
    () => students.filter((s) => s.user?.status === 'ACTIVE').length,
    [students]
  );

  return (
    <SafeAreaView edges={[]} style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 8,
          paddingBottom: 115,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void syncEngine.syncNow().then(() => refetch());
            }}
            tintColor="#0a4b32"
          />
        }
      >
        {/* Hero Summary Card */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 16,
            marginBottom: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            shadowColor: '#0f1f17',
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.05,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 42,
                height: 42,
                borderRadius: 13,
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#cce5d8',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={21} color="#0a4b32" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 19, fontWeight: '900', color: '#0f1f17' }}>
                All Students
              </Text>
              <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 2, lineHeight: 16 }}>
                Department student directory, academic info & contacts
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <View
              style={{
                backgroundColor: '#f8faf9',
                borderWidth: 1,
                borderColor: '#dce3df',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>
                Dept: {departmentName}
              </Text>
            </View>
            <View
              style={{
                backgroundColor: '#ecfdf5',
                borderWidth: 1,
                borderColor: '#a7f3d0',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                {shiftLabel}
              </Text>
            </View>
          </View>

          {/* Stats Strip */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: '#f8faf9',
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              paddingVertical: 9,
              marginTop: 12,
            }}
          >
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#5a6b62' }}>TOTAL</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginTop: 1 }}>
                {totalStudents}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>ON PAGE</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
                {students.length}
              </Text>
            </View>
            <View style={{ width: 1, backgroundColor: '#e2e8e4' }} />
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: '#047857' }}>ACTIVE</Text>
              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0a4b32', marginTop: 1 }}>
                {activeCount}
              </Text>
            </View>
          </View>
        </View>

        {/* Filter & Search Card */}
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            marginBottom: 14,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={() => setSemModalOpen(true)}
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
                minWidth: 128,
                gap: 6,
              }}
            >
              <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#0f1f17' }}>
                {semester ? `${getOrdinal(semester)} Sem` : 'All Semesters'}
              </Text>
              <ChevronDown size={15} color="#5a6b62" />
            </TouchableOpacity>

            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#fafcfb',
                borderWidth: 1,
                borderColor: '#dce3df',
                borderRadius: 11,
                paddingHorizontal: 10,
                height: 42,
                gap: 7,
              }}
            >
              <Search size={15} color="#5a6b62" />
              <TextInput
                value={searchQuery}
                onChangeText={(txt) => {
                  setSearchQuery(txt);
                  setPage(1);
                }}
                placeholder="Search name, roll, reg no..."
                placeholderTextColor="#8a9991"
                style={{ flex: 1, fontSize: 13, color: '#0f1f17' }}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                >
                  <X size={15} color="#5a6b62" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        {/* Student List */}
        {isLoading ? (
          <View style={{ gap: 12 }}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: '#e2e8e4',
                  gap: 10,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Skeleton width={46} height={46} borderRadius={23} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Skeleton width="65%" height={15} borderRadius={6} />
                    <Skeleton width="45%" height={12} borderRadius={6} />
                  </View>
                </View>
                <Skeleton width="100%" height={34} borderRadius={10} />
              </View>
            ))}
          </View>
        ) : isError ? (
          <View
            style={{
              backgroundColor: '#fef2f2',
              borderRadius: 16,
              padding: 18,
              borderWidth: 1,
              borderColor: '#fecaca',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#991b1b' }}>
              Failed to Load Students
            </Text>
            <Text style={{ fontSize: 12, color: '#b91c1c', textAlign: 'center' }}>
              {error instanceof Error ? error.message : 'Unable to fetch student list.'}
            </Text>
            <TouchableOpacity
              onPress={() => void refetch()}
              style={{
                marginTop: 4,
                backgroundColor: '#fee2e2',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 10,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#991b1b' }}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : students.length === 0 ? (
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 28,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Users size={34} color="#94a3b8" />
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
              No Students Found
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
              {hasFilters
                ? 'Try adjusting your semester filter or search query.'
                : 'No students are enrolled in your department yet.'}
            </Text>
            {hasFilters && (
              <TouchableOpacity
                onPress={() => {
                  setSemester(undefined);
                  setSearchQuery('');
                  setPage(1);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 12,
                  backgroundColor: '#ecfdf5',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <RotateCcw size={13} color="#0a4b32" />
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                  Reset Filters
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
                paddingHorizontal: 2,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
                Showing {students.length} of {totalStudents} students
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#0a4b32' }}>
                Page {page} of {totalPages}
              </Text>
            </View>

            {students.map((st) => {
              const isActive = st.user?.status === 'ACTIVE';
              return (
                <TouchableOpacity
                  key={st.id}
                  activeOpacity={0.85}
                  onPress={() => setSelectedStudent(st)}
                  style={{
                    backgroundColor: '#ffffff',
                    borderRadius: 18,
                    padding: 14,
                    marginBottom: 11,
                    borderWidth: 1,
                    borderColor: '#e2e8e4',
                    borderLeftWidth: 4,
                    borderLeftColor: isActive ? '#0a4b32' : '#94a3b8',
                    gap: 10,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        backgroundColor: '#ecfdf5',
                        borderWidth: 1.5,
                        borderColor: '#cce5d8',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      {st.user?.avatarUrl ? (
                        <Image
                          source={{ uri: st.user.avatarUrl }}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={{ fontSize: 14, fontWeight: '900', color: '#0a4b32' }}>
                          {getInitials(st.user?.name)}
                        </Text>
                      )}
                    </View>

                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 6,
                        }}
                      >
                        <Text
                          numberOfLines={1}
                          style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', flex: 1 }}
                        >
                          {st.user?.name || 'Student'}
                        </Text>
                        <View
                          style={{
                            backgroundColor: isActive ? '#ecfdf5' : '#f1f5f9',
                            paddingHorizontal: 7,
                            paddingVertical: 2.5,
                            borderRadius: 6,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 9.5,
                              fontWeight: '800',
                              color: isActive ? '#0a4b32' : '#64748b',
                            }}
                          >
                            {st.user?.status || 'ACTIVE'}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        <View
                          style={{
                            backgroundColor: '#ecfdf5',
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 6,
                          }}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                            Roll: {st.rollNo}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: '#f4f7f5',
                            paddingHorizontal: 7,
                            paddingVertical: 2,
                            borderRadius: 6,
                          }}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#334155' }}>
                            {getOrdinal(st.semester)} Sem • {formatShift(st.shift)}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 8,
                      borderTopWidth: 1,
                      borderTopColor: '#f1f5f3',
                      gap: 8,
                    }}
                  >
                    <Text numberOfLines={1} style={{ fontSize: 11.5, color: '#5a6b62', flex: 1 }}>
                      {st.registrationNo ? `Reg: ${st.registrationNo}` : st.user?.email}
                      {st.session ? ` • ${st.session}` : ''}
                    </Text>

                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {!!st.user?.phone && (
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            void Linking.openURL(`tel:${st.user.phone}`);
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#ecfdf5',
                            paddingHorizontal: 9,
                            paddingVertical: 5,
                            borderRadius: 8,
                          }}
                        >
                          <Phone size={12} color="#0a4b32" />
                          <Text style={{ fontSize: 11, fontWeight: '800', color: '#0a4b32' }}>
                            Call
                          </Text>
                        </TouchableOpacity>
                      )}
                      {!!st.user?.email && (
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            void Linking.openURL(`mailto:${st.user.email}`);
                          }}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            backgroundColor: '#f8faf9',
                            borderWidth: 1,
                            borderColor: '#dce3df',
                            paddingHorizontal: 9,
                            paddingVertical: 5,
                            borderRadius: 8,
                          }}
                        >
                          <Mail size={12} color="#334155" />
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>
                            Email
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}

            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </>
        )}
      </ScrollView>

      {/* Semester Filter Modal */}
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
            padding: 16,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 360,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Filter by Semester
            </Text>
            {[undefined, 1, 2, 3, 4, 5, 6, 7].map((sem) => {
              const active = semester === sem;
              return (
                <TouchableOpacity
                  key={sem ?? 'all'}
                  onPress={() => {
                    setSemester(sem);
                    setPage(1);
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
                    {sem ? `${getOrdinal(sem)} Semester` : 'All Semesters'}
                  </Text>
                  {active && <Check size={16} color="#0a4b32" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
      />
    </SafeAreaView>
  );
}
