import React from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { teacherApi } from '@/services/portalApis';
import { TeacherResultsSkeleton } from '@/components/common/Skeleton';
import { Pagination } from '@/components/common/Pagination';
import { downloadExcelDirectly, downloadPdfDirectly } from '@/utils/downloadPdf';
import { ExamType, TeacherResultListItem } from '@/types';
import {
  Award,
  ChevronDown,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react-native';

function getOrdinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

function formatExamType(type: ExamType): string {
  return type.replace(/_/g, ' ');
}

interface ExamResultsTabProps {
  resStatusFilter: 'ALL' | 'PUBLISHED' | 'DRAFT';
  setResStatusFilter: (s: 'ALL' | 'PUBLISHED' | 'DRAFT') => void;
  resSemesterFilter: number | undefined;
  setResSemesterFilter: (s: number | undefined) => void;
  onOpenSemModal: () => void;
  resSearch: string;
  setResSearch: (q: string) => void;
  resPage: number;
  setResPage: (p: number) => void;
  totalPages: number;
  loadingResults: boolean;
  filteredResults: TeacherResultListItem[];
  onViewDetail: (id: string) => void;
  isTogglingPublish: boolean;
  onTogglePublish: (id: string, nextStatus: 'PUBLISHED' | 'DRAFT') => void;
  onRequestDelete: (item: TeacherResultListItem) => void;
  onAlert: (title: string, message: string, variant: 'success' | 'error' | 'info') => void;
}

export const ExamResultsTab: React.FC<ExamResultsTabProps> = ({
  resStatusFilter,
  setResStatusFilter,
  resSemesterFilter,
  setResSemesterFilter,
  onOpenSemModal,
  resSearch,
  setResSearch,
  resPage,
  setResPage,
  totalPages,
  loadingResults,
  filteredResults,
  onViewDetail,
  isTogglingPublish,
  onTogglePublish,
  onRequestDelete,
  onAlert,
}) => {
  return (
    <View style={{ gap: 12 }}>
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
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(
            [
              { key: 'ALL', label: 'All' },
              { key: 'PUBLISHED', label: 'Published' },
              { key: 'DRAFT', label: 'Drafts' },
            ] as const
          ).map((item) => {
            const active = resStatusFilter === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => {
                  setResStatusFilter(item.key);
                  setResPage(1);
                }}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: active ? '#0a4b32' : '#f4f7f5',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: active ? '#ffffff' : '#5a6b62',
                  }}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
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
              paddingHorizontal: 10,
              height: 40,
              minWidth: 120,
              gap: 6,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0f1f17' }}>
              {resSemesterFilter ? `${getOrdinal(resSemesterFilter)} Sem` : 'All Semesters'}
            </Text>
            <ChevronDown size={14} color="#5a6b62" />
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
              height: 40,
              gap: 6,
            }}
          >
            <Search size={14} color="#5a6b62" />
            <TextInput
              value={resSearch}
              onChangeText={setResSearch}
              placeholder="Search exam or subject..."
              placeholderTextColor="#8a9991"
              style={{ flex: 1, fontSize: 12.5, color: '#0f1f17' }}
            />
          </View>
        </View>
      </View>

      {loadingResults ? (
        <TeacherResultsSkeleton />
      ) : filteredResults.length === 0 ? (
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
          <Award size={32} color="#94a3b8" />
          <Text style={{ fontSize: 15, fontWeight: '800', color: '#0f1f17', marginTop: 10 }}>
            No Exam Results Found
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 4, textAlign: 'center' }}>
            Submit marks from the Enter Marks tab to see saved exams here.
          </Text>
          {(resStatusFilter !== 'ALL' || resSemesterFilter !== undefined || resSearch !== '') && (
            <TouchableOpacity
              onPress={() => {
                setResStatusFilter('ALL');
                setResSemesterFilter(undefined);
                setResSearch('');
                setResPage(1);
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
          {filteredResults.map((item) => {
            const isPublished = item.status === 'PUBLISHED';
            return (
              <View
                key={item.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 18,
                  padding: 15,
                  borderWidth: 1,
                  borderColor: isPublished ? '#cce5d8' : '#fde68a',
                  borderLeftWidth: 4,
                  borderLeftColor: isPublished ? '#0a4b32' : '#d97706',
                  gap: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <View
                        style={{
                          backgroundColor: '#ecfdf5',
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#0a4b32' }}>
                          {item.subject?.code} • {getOrdinal(item.semester)} Sem
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: '#f1f5f9',
                          paddingHorizontal: 7,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>
                          {formatExamType(item.examType)}
                        </Text>
                      </View>
                    </View>

                    <Text style={{ fontSize: 15.5, fontWeight: '900', color: '#0f1f17', marginTop: 6 }}>
                      {item.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 1 }}>
                      {item.subject?.name} • Total {item.totalMarks} Marks
                    </Text>
                  </View>

                  <View
                    style={{
                      paddingHorizontal: 9,
                      paddingVertical: 4,
                      borderRadius: 8,
                      backgroundColor: isPublished ? '#ecfdf5' : '#fef8ec',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '900',
                        color: isPublished ? '#0a4b32' : '#b45309',
                      }}
                    >
                      {item.status}
                    </Text>
                  </View>
                </View>

                {item.stats &&
                  ((item.stats.marksEnteredCount ?? 0) > 0 ||
                    (item.stats.totalEligibleStudents ?? 0) > 0 ||
                    item.stats.averageMarks !== undefined ||
                    item.stats.passRate !== undefined) && (
                    <View
                      style={{
                        flexDirection: 'row',
                        backgroundColor: '#f8faf9',
                        borderRadius: 11,
                        padding: 9,
                        gap: 8,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#64748b' }}>
                          ENTERED
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: '#0f1f17' }}>
                          {(item.stats.totalEligibleStudents ?? 0) > 0
                            ? `${item.stats.marksEnteredCount ?? 0} / ${item.stats.totalEligibleStudents}`
                            : `${item.stats.marksEnteredCount ?? 0}`}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#64748b' }}>
                          AVERAGE
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32' }}>
                          {item.stats.averageMarks !== undefined ? item.stats.averageMarks : '—'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#64748b' }}>
                          PASS RATE
                        </Text>
                        <Text style={{ fontSize: 13, fontWeight: '900', color: '#0a4b32' }}>
                          {item.stats.passRate !== undefined ? `${item.stats.passRate}%` : '—'}
                        </Text>
                      </View>
                    </View>
                  )}

                <View
                  style={{
                    gap: 8,
                    paddingTop: 8,
                    borderTopWidth: 1,
                    borderTopColor: '#f1f5f9',
                  }}
                >
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => onViewDetail(item.id)}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        backgroundColor: '#ecfdf5',
                        borderWidth: 1,
                        borderColor: '#cce5d8',
                        paddingHorizontal: 10,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                    >
                      <Eye size={13} color="#0a4b32" />
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                        View &amp; Edit
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      disabled={isTogglingPublish}
                      onPress={() =>
                        onTogglePublish(item.id, isPublished ? 'DRAFT' : 'PUBLISHED')
                      }
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        backgroundColor: isPublished ? '#fef8ec' : '#0a4b32',
                        borderWidth: 1,
                        borderColor: isPublished ? '#fde68a' : '#0a4b32',
                        paddingHorizontal: 10,
                        paddingVertical: 9,
                        borderRadius: 10,
                      }}
                    >
                      <Globe size={13} color={isPublished ? '#b45309' : '#ffffff'} />
                      <Text
                        numberOfLines={1}
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: isPublished ? '#b45309' : '#ffffff',
                        }}
                      >
                        {isPublished ? 'Unpublish' : 'Publish'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TouchableOpacity
                      onPress={async () => {
                        try {
                          const url = await teacherApi.getResultPdfUrl(item.id);
                          await downloadPdfDirectly(
                            url,
                            `${item.subject?.code || 'Subject'}_${item.name}_Marks`
                          );
                        } catch (err) {
                          onAlert(
                            'Download Failed',
                            err instanceof Error ? err.message : 'Unable to download PDF.',
                            'error'
                          );
                        }
                      }}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        backgroundColor: '#f8faf9',
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        borderRadius: 10,
                      }}
                    >
                      <Download size={13} color="#0a4b32" />
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                        PDF
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={async () => {
                        try {
                          const url = await teacherApi.getResultExcelUrl(item.id);
                          await downloadExcelDirectly(
                            url,
                            `${item.subject?.code || 'Subject'}_${item.name}_Marks`
                          );
                        } catch (err) {
                          onAlert(
                            'Export Failed',
                            err instanceof Error ? err.message : 'Unable to download Excel.',
                            'error'
                          );
                        }
                      }}
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                        backgroundColor: '#f8faf9',
                        borderWidth: 1,
                        borderColor: '#dce3df',
                        paddingHorizontal: 10,
                        paddingVertical: 8,
                        borderRadius: 10,
                      }}
                    >
                      <FileSpreadsheet size={13} color="#0a4b32" />
                      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>
                        Excel
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onRequestDelete(item)}
                      style={{
                        width: 42,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#fff1f2',
                        borderWidth: 1,
                        borderColor: '#fecdd3',
                        paddingVertical: 8,
                        borderRadius: 10,
                      }}
                    >
                      <Trash2 size={14} color="#be123c" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })}

          <Pagination currentPage={resPage} totalPages={totalPages} onPageChange={setResPage} />
        </>
      )}
    </View>
  );
};
