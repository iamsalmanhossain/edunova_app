import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Award,
  Check,
  ChevronDown,
  Edit3,
  Eye,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { cgpaService } from '@/services/cgpaService';
import { CgpaBreakdownItem, Probidhan } from '@/types';
import {
  calculateWeightedCgpaFromBreakdown,
  clampGpa,
  formatProbidhanName,
  getOrdinalSemesterLabel,
} from '@/utils/cgpa';
import { SemesterGpaModal } from './SemesterGpaModal';
import { StudentCgpaSkeleton } from '@/components/common/Skeleton';

interface MyCgpaTabProps {
  probidhans: Probidhan[];
  onShowToast: (title: string, message: string, variant: 'success' | 'error' | 'info') => void;
}

export const MyCgpaTab: React.FC<MyCgpaTabProps> = ({ probidhans, onShowToast }) => {
  const queryClient = useQueryClient();

  const [simulated8thGpa, setSimulated8thGpa] = useState<number>(4.0);
  const [sliderDraft, setSliderDraft] = useState<number>(4.0);
  const [simInputText, setSimInputText] = useState<string>('4.00');
  const [previewProbidhanId, setPreviewProbidhanId] = useState<string | undefined>(undefined);
  const [probidhanPickerMode, setProbidhanPickerMode] = useState<'active' | 'preview' | null>(null);
  const [editingSemester, setEditingSemester] = useState<{
    semester: number;
    gpa?: number;
    isReferred?: boolean;
  } | null>(null);

  const {
    data: performance,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['student-cgpa-performance', simulated8thGpa, previewProbidhanId],
    queryFn: () =>
      cgpaService.getStudentPerformance({
        simulated8thGpa,
        probidhanId: previewProbidhanId,
      }),
  });

  const invalidateCgpaQueries = () => {
    queryClient.invalidateQueries({ queryKey: ['student-cgpa-performance'] });
    queryClient.invalidateQueries({ queryKey: ['student-overview'] });
  };

  const updateProbidhanMutation = useMutation({
    mutationFn: (probidhanId: string) =>
      cgpaService.updateStudentProbidhan({ probidhanId, simulated8thGpa }),
    onSuccess: (res) => {
      setPreviewProbidhanId(undefined);
      invalidateCgpaQueries();
      onShowToast(
        'Probidhan Updated',
        res.message || `Switched to ${formatProbidhanName(res.probidhan?.name)}.`,
        'success'
      );
    },
    onError: (err) => {
      onShowToast(
        'Update Failed',
        err instanceof Error ? err.message : 'Unable to update Probidhan.',
        'error'
      );
    },
  });

  const upsertSemesterMutation = useMutation({
    mutationFn: async (params: { semester: number; gpa: number; isReferred: boolean }) => {
      const departmentId =
        performance?.results?.[0]?.departmentId ||
        (await cgpaService.resolveDepartmentId(performance?.student?.department));
      return cgpaService.upsertStudentSemesterGpa({
        departmentId,
        probidhanId: previewProbidhanId || performance?.probidhan?.id,
        semester: params.semester,
        gpa: params.gpa,
        isReferred: params.isReferred,
      });
    },
    onSuccess: (res) => {
      setEditingSemester(null);
      invalidateCgpaQueries();
      onShowToast('GPA Saved', res.message || 'Semester GPA saved successfully.', 'success');
    },
    onError: (err) => {
      onShowToast(
        'Save Failed',
        err instanceof Error ? err.message : 'Unable to save semester GPA.',
        'error'
      );
    },
  });

  const deleteSemesterMutation = useMutation({
    mutationFn: (semester: number) => cgpaService.deleteStudentSemesterGpa(semester),
    onSuccess: (res) => {
      invalidateCgpaQueries();
      onShowToast(
        'Semester Removed',
        res.message || `Semester ${res.semester} GPA removed.`,
        'info'
      );
    },
    onError: (err) => {
      onShowToast(
        'Delete Failed',
        err instanceof Error ? err.message : 'Unable to remove semester GPA.',
        'error'
      );
    },
  });

  const activeProbidhanId = performance?.probidhan?.id;
  const activeProbidhanObj = useMemo(
    () => probidhans.find((p) => p.id === activeProbidhanId) || probidhans[0],
    [probidhans, activeProbidhanId]
  );

  const isPreviewing = Boolean(previewProbidhanId && previewProbidhanId !== activeProbidhanId);
  const cumulativeCgpa = useMemo(
    () => calculateWeightedCgpaFromBreakdown(performance?.breakdown),
    [performance?.breakdown]
  );

  const breakdownMap = useMemo(() => {
    const map = new Map<number, CgpaBreakdownItem>();
    for (const item of performance?.breakdown || []) {
      map.set(item.semester, item);
    }
    return map;
  }, [performance?.breakdown]);

  const savedResultsMap = useMemo(() => {
    const map = new Map<number, { gpa: number; isReferred: boolean }>();
    for (const r of performance?.results || []) {
      map.set(r.semester, { gpa: Number(r.gpa), isReferred: Boolean(r.isReferred) });
    }
    return map;
  }, [performance?.results]);

  const handleConfirmDelete = (semester: number) => {
    Alert.alert(
      'Remove Semester GPA',
      `Are you sure you want to remove your saved GPA for ${getOrdinalSemesterLabel(
        semester
      )} Semester?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => deleteSemesterMutation.mutate(semester),
        },
      ]
    );
  };

  const applySimulatorValue = (val: number) => {
    const clamped = clampGpa(val);
    setSliderDraft(clamped);
    setSimInputText(clamped.toFixed(2));
    setSimulated8thGpa(clamped);
  };

  const handleSimInputSubmit = () => {
    const parsed = Number.parseFloat(simInputText.trim());
    if (Number.isNaN(parsed)) {
      setSimInputText(sliderDraft.toFixed(2));
      return;
    }
    applySimulatorValue(parsed);
  };

  if (isLoading && !performance) {
    return (
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        <StudentCgpaSkeleton />
      </ScrollView>
    );
  }

  const analytics = performance?.analytics;
  const referredSummary = analytics?.referredSummary;
  const trend = analytics?.trend || 'stable';
  const hasSavedSem8 = savedResultsMap.has(8);

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: 110 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => {
            void refetch();
          }}
          tintColor="#0a4b32"
        />
      }
    >
      {isError && (
        <View
          style={{
            backgroundColor: '#fef2f2',
            borderRadius: 16,
            padding: 12,
            marginBottom: 12,
            borderWidth: 1,
            borderColor: '#fecaca',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertTriangle size={16} color="#dc2626" />
          <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>
            {error instanceof Error ? error.message : 'Failed to load student performance.'}
          </Text>
        </View>
      )}

      {/* Probidhan Selector & Preview Card */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          marginBottom: 12,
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
          }}
        >
          <View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
              Active Regulation
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17', marginTop: 2 }}>
              {formatProbidhanName(performance?.probidhan?.name || activeProbidhanObj?.name)}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setProbidhanPickerMode('active')}
            disabled={updateProbidhanMutation.isPending}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#ecfdf5',
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#a7f3d0',
            }}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0a4b32' }}>Change</Text>
            <ChevronDown size={14} color="#0a4b32" />
          </TouchableOpacity>
        </View>

        <View
          style={{
            height: 1,
            backgroundColor: '#f1f5f9',
            marginVertical: 10,
          }}
        />

        {/* Preview Another Probidhan */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <TouchableOpacity
            onPress={() => setProbidhanPickerMode('preview')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: '#f8faf9',
              paddingHorizontal: 12,
              paddingVertical: 9,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#e2e8e4',
            }}
          >
            <Eye size={14} color="#5a6b62" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#3c4e45', flex: 1 }}>
              {isPreviewing
                ? `Previewing: ${formatProbidhanName(performance?.probidhan?.name)}`
                : 'Preview Another Probidhan'}
            </Text>
            <ChevronDown size={14} color="#94a3b8" />
          </TouchableOpacity>

          {isPreviewing && (
            <>
              <TouchableOpacity
                onPress={() =>
                  previewProbidhanId && updateProbidhanMutation.mutate(previewProbidhanId)
                }
                disabled={updateProbidhanMutation.isPending}
                style={{
                  backgroundColor: '#0a4b32',
                  paddingHorizontal: 14,
                  paddingVertical: 9,
                  borderRadius: 12,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>Apply</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setPreviewProbidhanId(undefined)}
                style={{
                  backgroundColor: '#f4f6f5',
                  paddingHorizontal: 10,
                  paddingVertical: 9,
                  borderRadius: 12,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>Reset</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      {/* KPI Grid: 2-Column Row (CGPA + Referred Summary) */}
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
        {/* CGPA Card */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#0a4b32',
            borderRadius: 20,
            padding: 15,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#a7f3d0' }}>
              Cumulative CGPA
            </Text>
            <Award size={16} color="#c48b28" />
          </View>
          <Text style={{ fontSize: 26, fontWeight: '900', color: '#ffffff' }}>
            {cumulativeCgpa.toFixed(2)}
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#a7f3d0' }}> / 4.00</Text>
          </Text>
          <Text style={{ fontSize: 11, color: 'rgba(209, 250, 229, 0.85)', marginTop: 6 }}>
            Actual Avg: {(performance?.actualCgpa ?? 0).toFixed(2)} •{' '}
            {performance?.totalSubmittedWeight ?? 0}% weight
          </Text>
        </View>

        {/* Referred Summary Card */}
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 15,
            borderWidth: 1,
            borderColor: referredSummary?.hasReferred ? '#fde68a' : '#e2e8e4',
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>
              Referred Summary
            </Text>
            <AlertTriangle
              size={16}
              color={referredSummary?.hasReferred ? '#d97706' : '#10b981'}
            />
          </View>
          <Text
            style={{
              fontSize: 24,
              fontWeight: '900',
              color: referredSummary?.hasReferred ? '#b45309' : '#0f1f17',
            }}
          >
            {referredSummary?.totalReferred ?? 0}
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#5a6b62' }}> Semesters</Text>
          </Text>
          <Text style={{ fontSize: 11, color: '#5a6b62', marginTop: 6 }}>
            {referredSummary?.hasReferred && referredSummary.referredSemesters?.length > 0
              ? `Sem: ${referredSummary.referredSemesters.join(', ')}`
              : 'All cleared — No referred'}
          </Text>
        </View>
      </View>

      {/* GPA Trend Full-Width Card */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 15,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: '#e2e8e4',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor:
                  trend === 'declining' ? '#fef2f2' : trend === 'improving' ? '#ecfdf5' : '#f4f6f5',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {trend === 'declining' ? (
                <TrendingDown size={16} color="#dc2626" />
              ) : trend === 'improving' ? (
                <TrendingUp size={16} color="#0a4b32" />
              ) : (
                <Minus size={16} color="#5a6b62" />
              )}
            </View>
            <View>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
                GPA Trend: {trend.charAt(0).toUpperCase() + trend.slice(1)}
              </Text>
              <Text style={{ fontSize: 11, color: '#5a6b62' }}>
                {analytics?.totalCompletedSemesters ?? 0} completed semester(s)
                {analytics?.gpaChangeFromPrevious != null
                  ? ` • Δ ${analytics.gpaChangeFromPrevious >= 0 ? '+' : ''}${analytics.gpaChangeFromPrevious.toFixed(2)}`
                  : ''}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View
            style={{
              flex: 1,
              backgroundColor: '#f8faf9',
              borderRadius: 12,
              padding: 10,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#5a6b62' }}>
              Highest Semester
            </Text>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0a4b32', marginTop: 2 }}>
              {analytics?.highestSemester
                ? `Sem ${analytics.highestSemester.semester} (${analytics.highestSemester.gpa.toFixed(2)})`
                : '—'}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              backgroundColor: '#f8faf9',
              borderRadius: 12,
              padding: 10,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '600', color: '#5a6b62' }}>
              Lowest Semester
            </Text>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', marginTop: 2 }}>
              {analytics?.lowestSemester
                ? `Sem ${analytics.lowestSemester.semester} (${analytics.lowestSemester.gpa.toFixed(2)})`
                : '—'}
            </Text>
          </View>
        </View>
      </View>

      {/* 8th-Semester GPA Simulator */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          marginBottom: 14,
          borderWidth: 1,
          borderColor: '#e2e8e4',
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <Sparkles size={16} color="#c48b28" />
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
              8th-Semester GPA Simulator
            </Text>
          </View>
          <TextInput
            value={simInputText}
            onChangeText={setSimInputText}
            onBlur={handleSimInputSubmit}
            onSubmitEditing={handleSimInputSubmit}
            keyboardType="decimal-pad"
            maxLength={4}
            style={{
              width: 68,
              textAlign: 'center',
              backgroundColor: '#f8faf9',
              borderWidth: 1,
              borderColor: '#d1ddd6',
              borderRadius: 10,
              paddingVertical: 5,
              fontSize: 14,
              fontWeight: '800',
              color: '#0a4b32',
            }}
          />
        </View>

        <Slider
          minimumValue={0}
          maximumValue={4}
          step={0.05}
          value={sliderDraft}
          onValueChange={(val) => {
            const rounded = clampGpa(val);
            setSliderDraft(rounded);
            setSimInputText(rounded.toFixed(2));
          }}
          onSlidingComplete={(val) => applySimulatorValue(val)}
          minimumTrackTintColor="#0a4b32"
          maximumTrackTintColor="#d1ddd6"
          thumbTintColor="#0a4b32"
          disabled={hasSavedSem8}
        />

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: 4,
          }}
        >
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>0.00</Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: '#5a6b62' }}>
            {hasSavedSem8
              ? '8th semester GPA is already saved'
              : `Projected CGPA: ${(performance?.projectedCgpa ?? 0).toFixed(2)} / 4.00`}
          </Text>
          <Text style={{ fontSize: 11, color: '#5a6b62' }}>4.00</Text>
        </View>
      </View>

      {/* Semester 1–8 Cards */}
      <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17', marginBottom: 10 }}>
        Semester Breakdown (1 – 8)
      </Text>

      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
        const item = breakdownMap.get(sem);
        const saved = savedResultsMap.get(sem);
        const weight =
          item?.weight ?? activeProbidhanObj?.semesterWeights?.[String(sem)] ?? 0;

        let statusLabel = 'Pending';
        let badgeBg = '#f4f6f5';
        let badgeColor = '#5a6b62';

        if (item?.isSimulated) {
          statusLabel = 'Simulated';
          badgeBg = '#eff6ff';
          badgeColor = '#1d4ed8';
        } else if (saved?.isReferred || item?.isReferred) {
          statusLabel = 'Referred';
          badgeBg = '#fef3c7';
          badgeColor = '#b45309';
        } else if (saved || item) {
          statusLabel = 'Passed';
          badgeBg = '#ecfdf5';
          badgeColor = '#0a4b32';
        }

        const displayGpa = saved?.gpa ?? item?.gpa;
        const displayWeighted = item?.weightedPoints ?? (displayGpa != null ? (displayGpa * weight) / 100 : null);

        return (
          <View
            key={sem}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 14,
              marginBottom: 10,
              borderWidth: 1,
              borderColor:
                statusLabel === 'Referred'
                  ? '#fde68a'
                  : statusLabel === 'Simulated'
                  ? '#bfdbfe'
                  : '#e2e8e4',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: '#f4f6f5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '900', color: '#0f1f17' }}>
                    S{sem}
                  </Text>
                </View>
                <View>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#0f1f17' }}>
                    {getOrdinalSemesterLabel(sem)} Semester
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#5a6b62', marginTop: 1 }}>
                    Weight: {weight}%
                    {displayWeighted != null
                      ? ` • Weighted: ${displayWeighted.toFixed(3)}`
                      : ''}
                  </Text>
                </View>
              </View>

              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <View
                  style={{
                    backgroundColor: badgeBg,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: badgeColor }}>
                    {statusLabel}
                  </Text>
                </View>
                <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17' }}>
                  {displayGpa != null ? displayGpa.toFixed(2) : '—'}
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: 8,
                marginTop: 10,
                paddingTop: 10,
                borderTopWidth: 1,
                borderTopColor: '#f1f5f9',
              }}
            >
              {saved && (
                <TouchableOpacity
                  onPress={() => handleConfirmDelete(sem)}
                  disabled={deleteSemesterMutation.isPending}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: '#fef2f2',
                  }}
                >
                  <Trash2 size={13} color="#dc2626" />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#dc2626' }}>
                    Remove
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() =>
                  setEditingSemester({
                    semester: sem,
                    gpa: saved?.gpa,
                    isReferred: saved?.isReferred ?? false,
                  })
                }
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 10,
                  backgroundColor: saved ? '#f4f6f5' : '#0a4b32',
                }}
              >
                {saved ? (
                  <Edit3 size={13} color="#0f1f17" />
                ) : (
                  <Plus size={13} color="#ffffff" />
                )}
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: saved ? '#0f1f17' : '#ffffff',
                  }}
                >
                  {saved ? 'Edit GPA' : 'Add GPA'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      })}

      {/* Probidhan Picker Modal */}
      <Modal
        visible={probidhanPickerMode !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setProbidhanPickerMode(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
            onPress={() => setProbidhanPickerMode(null)}
          />
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 22,
              padding: 18,
              maxHeight: '70%',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
              {probidhanPickerMode === 'preview'
                ? 'Preview Another Probidhan'
                : 'Select Your Probidhan'}
            </Text>
            <Text style={{ fontSize: 12, color: '#5a6b62', marginBottom: 12 }}>
              {probidhanPickerMode === 'preview'
                ? 'Temporarily preview your CGPA under another regulation.'
                : 'Choose your official BTEB regulation.'}
            </Text>
            <ScrollView>
              {probidhans.map((p) => {
                const isSelected =
                  probidhanPickerMode === 'preview'
                    ? (previewProbidhanId || activeProbidhanId) === p.id
                    : activeProbidhanId === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      const mode = probidhanPickerMode;
                      setProbidhanPickerMode(null);
                      if (mode === 'preview') {
                        setPreviewProbidhanId(p.id);
                      } else {
                        updateProbidhanMutation.mutate(p.id);
                      }
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderRadius: 14,
                      marginBottom: 8,
                      backgroundColor: isSelected ? '#ecfdf5' : '#f8faf9',
                      borderWidth: 1,
                      borderColor: isSelected ? '#0a4b32' : '#e2e8e4',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: isSelected ? '#0a4b32' : '#0f1f17',
                      }}
                    >
                      {formatProbidhanName(p.name)}
                    </Text>
                    {isSelected && <Check size={16} color="#0a4b32" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add/Edit Semester GPA Modal */}
      {editingSemester !== null && (
        <SemesterGpaModal
          visible
          semester={editingSemester.semester}
          initialGpa={editingSemester.gpa}
          initialIsReferred={editingSemester.isReferred}
          isSaving={upsertSemesterMutation.isPending}
          onClose={() => setEditingSemester(null)}
          onSave={(semester, gpa, isReferred) =>
            upsertSemesterMutation.mutate({ semester, gpa, isReferred })
          }
        />
      )}
    </ScrollView>
  );
};
