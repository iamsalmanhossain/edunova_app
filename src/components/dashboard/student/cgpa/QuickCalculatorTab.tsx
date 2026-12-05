import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  Award,
  Check,
  ChevronDown,
  Info,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Share2,
  UserCheck,
  X,
} from 'lucide-react-native';
import { cgpaService } from '@/services/cgpaService';
import { ApiClientError } from '@/services/apiClient';
import { useSyncStore } from '@/store/syncStore';
import { CgpaCalculateResponse, CgpaLookupResponse, Probidhan } from '@/types';
import {
  calculateWeightedCgpaFromBreakdown,
  calculateWeightedCgpaFromWeights,
  clampGpa,
  formatProbidhanName,
  getOrdinalSemesterLabel,
} from '@/utils/cgpa';

interface QuickCalculatorTabProps {
  probidhans: Probidhan[];
  onShowToast: (title: string, message: string, variant: 'success' | 'error' | 'info') => void;
}

const DEFAULT_SEMESTERS: Record<number, number> = {
  1: 4,
  2: 4,
  3: 4,
  4: 4,
  5: 4,
  6: 4,
  7: 4,
  8: 4,
};

export const QuickCalculatorTab: React.FC<QuickCalculatorTabProps> = ({
  probidhans,
  onShowToast,
}) => {
  const isOnline = useSyncStore((s) => s.isOnline);
  const [rollInput, setRollInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupInfo, setLookupInfo] = useState<string | null>(null);
  const [lookupStudent, setLookupStudent] = useState<CgpaLookupResponse | null>(null);
  const [referredSemesters, setReferredSemesters] = useState<Set<number>>(new Set());

  const [selectedProbidhanId, setSelectedProbidhanId] = useState<string>('');
  const [isProbidhanOverridden, setIsProbidhanOverridden] = useState(false);
  const [probidhanModalOpen, setProbidhanModalOpen] = useState(false);

  const [semesterGpas, setSemesterGpas] = useState<Record<number, number>>(DEFAULT_SEMESTERS);
  const [semesterTexts, setSemesterTexts] = useState<Record<number, string>>({
    1: '4.00',
    2: '4.00',
    3: '4.00',
    4: '4.00',
    5: '4.00',
    6: '4.00',
    7: '4.00',
    8: '4.00',
  });
  const [calcResult, setCalcResult] = useState<CgpaCalculateResponse | null>(null);

  const activeProbidhan = useMemo(
    () => probidhans.find((p) => p.id === selectedProbidhanId) || probidhans[0],
    [probidhans, selectedProbidhanId]
  );

  // Sync with POST /cgpa/calculate (debounced) while keeping instant local calculation
  useEffect(() => {
    if (!activeProbidhan?.id) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await cgpaService.calculateCgpa({
          probidhanId: activeProbidhan.id,
          semesters: [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({
            semester: sem,
            gpa: semesterGpas[sem] ?? 4,
            isReferred: referredSemesters.has(sem),
          })),
        });
        if (!cancelled) {
          setCalcResult(res);
        }
      } catch {
        // Fallback silently to local weighted calculation
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeProbidhan?.id, semesterGpas, referredSemesters]);

  const finalCgpa = useMemo(() => {
    if (
      calcResult &&
      calcResult.probidhan?.id === activeProbidhan?.id &&
      calcResult.breakdown?.length === 8
    ) {
      return calculateWeightedCgpaFromBreakdown(calcResult.breakdown);
    }
    return calculateWeightedCgpaFromWeights(semesterGpas, activeProbidhan?.semesterWeights);
  }, [calcResult, activeProbidhan, semesterGpas]);

  const updateSemesterGpa = (sem: number, nextVal: number) => {
    const clamped = clampGpa(nextVal);
    setSemesterGpas((prev) => ({ ...prev, [sem]: clamped }));
    setSemesterTexts((prev) => ({ ...prev, [sem]: clamped.toFixed(2) }));
  };

  const handleSemesterTextBlur = (sem: number) => {
    const parsed = Number.parseFloat((semesterTexts[sem] || '').trim());
    if (Number.isNaN(parsed)) {
      setSemesterTexts((prev) => ({ ...prev, [sem]: (semesterGpas[sem] ?? 4).toFixed(2) }));
      return;
    }
    updateSemesterGpa(sem, parsed);
  };

  const handleLookup = async () => {
    const trimmed = rollInput.trim();
    if (!trimmed) {
      setLookupError('Please enter a roll number.');
      return;
    }

    setLookupLoading(true);
    setLookupError(null);
    setLookupInfo(null);

    try {
      const res = await cgpaService.lookupByRoll(
        trimmed,
        isProbidhanOverridden ? activeProbidhan?.id : undefined
      );
      setLookupStudent(res);

      if (!isProbidhanOverridden && res.probidhan?.id) {
        const exists = probidhans.some((p) => p.id === res.probidhan.id);
        if (exists) {
          setSelectedProbidhanId(res.probidhan.id);
        }
      }

      if (!res.semesters || res.semesters.length === 0) {
        setReferredSemesters(new Set());
        setLookupInfo(
          'Student found, but no saved semester GPAs yet. You can enter them manually below.'
        );
        return;
      }

      const nextGpas: Record<number, number> = { ...DEFAULT_SEMESTERS };
      const nextTexts: Record<number, string> = {
        1: '4.00',
        2: '4.00',
        3: '4.00',
        4: '4.00',
        5: '4.00',
        6: '4.00',
        7: '4.00',
        8: '4.00',
      };
      const nextReferred = new Set<number>();

      for (const item of res.semesters) {
        if (item.semester >= 1 && item.semester <= 8) {
          const val = clampGpa(Number(item.gpa));
          nextGpas[item.semester] = val;
          nextTexts[item.semester] = val.toFixed(2);
          if (item.isReferred) {
            nextReferred.add(item.semester);
          }
        }
      }

      setSemesterGpas(nextGpas);
      setSemesterTexts(nextTexts);
      setReferredSemesters(nextReferred);
      onShowToast(
        'Results Loaded',
        `Loaded ${res.semesters.length} semester GPA(s) for ${res.studentName}.`,
        'success'
      );
    } catch (err) {
      const apiErr = err as ApiClientError;
      if (apiErr?.status === 429) {
        setLookupError('Too many lookup requests. Please wait a moment and try again.');
      } else if (apiErr?.status === 404) {
        setLookupError(apiErr.message || 'No student found with this roll number.');
      } else if (apiErr?.status === 400) {
        setLookupError(apiErr.message || 'rollNo is required');
      } else {
        setLookupError(
          err instanceof Error ? err.message : 'Unable to lookup student results.'
        );
      }
      setLookupStudent(null);
    } finally {
      setLookupLoading(false);
    }
  };

  const handleClearLookup = () => {
    setRollInput('');
    setLookupStudent(null);
    setLookupError(null);
    setLookupInfo(null);
    setReferredSemesters(new Set());
    setIsProbidhanOverridden(false);
    if (probidhans.length > 0) {
      setSelectedProbidhanId(probidhans[0].id);
    }
    handleResetGpas();
  };

  const handleResetGpas = () => {
    setSemesterGpas({ ...DEFAULT_SEMESTERS });
    setSemesterTexts({
      1: '4.00',
      2: '4.00',
      3: '4.00',
      4: '4.00',
      5: '4.00',
      6: '4.00',
      7: '4.00',
      8: '4.00',
    });
    setReferredSemesters(new Set());
  };

  const handleShare = async () => {
    const regName = formatProbidhanName(activeProbidhan?.name);
    const lines = [1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
      const w = activeProbidhan?.semesterWeights?.[String(sem)] ?? 0;
      return `Sem ${sem} (${w}%): ${(semesterGpas[sem] ?? 4).toFixed(2)}`;
    });

    const header = lookupStudent
      ? `${lookupStudent.studentName} (Roll: ${lookupStudent.rollNo} • ${lookupStudent.department})\n`
      : '';

    try {
      await Share.share({
        message: `${header}${regName} — Final CGPA: ${finalCgpa.toFixed(2)} / 4.00\n\n${lines.join('\n')}`,
      });
    } catch {
      onShowToast('Share Failed', 'Could not open the share sheet.', 'error');
    }
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
      {/* Roll Number Lookup Bar (hidden when offline) */}
      {isOnline && (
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
        <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17', marginBottom: 8 }}>
          Roll Number Lookup
        </Text>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <View
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#f8faf9',
              borderWidth: 1,
              borderColor: '#d1ddd6',
              borderRadius: 12,
              paddingHorizontal: 10,
            }}
          >
            <Search size={15} color="#5a6b62" />
            <TextInput
              value={rollInput}
              onChangeText={(text) => {
                setRollInput(text);
                if (lookupError) setLookupError(null);
              }}
              onSubmitEditing={handleLookup}
              placeholder="Enter Roll No (e.g. 6121001)"
              placeholderTextColor="#94a3b8"
              keyboardType="default"
              returnKeyType="search"
              style={{
                flex: 1,
                paddingVertical: 10,
                paddingHorizontal: 8,
                fontSize: 13.5,
                fontWeight: '600',
                color: '#0f1f17',
              }}
            />
            {(rollInput.length > 0 || lookupStudent) && (
              <TouchableOpacity onPress={handleClearLookup} hitSlop={8}>
                <X size={16} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={handleLookup}
            disabled={lookupLoading}
            style={{
              backgroundColor: '#0a4b32',
              paddingHorizontal: 14,
              paddingVertical: 11,
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: lookupLoading ? 0.7 : 1,
            }}
          >
            {lookupLoading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#ffffff' }}>
                Load Results
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {lookupStudent && (
          <View
            style={{
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#ecfdf5',
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: '#a7f3d0',
            }}
          >
            <UserCheck size={16} color="#0a4b32" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#0a4b32', flex: 1 }}>
              {lookupStudent.studentName} • Roll: {lookupStudent.rollNo} • {lookupStudent.department}
            </Text>
          </View>
        )}

        {lookupInfo && (
          <View
            style={{
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#eff6ff',
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: '#bfdbfe',
            }}
          >
            <Info size={16} color="#1d4ed8" />
            <Text style={{ fontSize: 12, color: '#1e40af', flex: 1 }}>{lookupInfo}</Text>
          </View>
        )}

        {lookupError && (
          <View
            style={{
              marginTop: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              backgroundColor: '#fef2f2',
              borderRadius: 12,
              padding: 10,
              borderWidth: 1,
              borderColor: '#fecaca',
            }}
          >
            <AlertCircle size={16} color="#dc2626" />
            <Text style={{ fontSize: 12, color: '#991b1b', flex: 1 }}>{lookupError}</Text>
          </View>
        )}
        </View>
      )}

      {/* Calculator Card */}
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
        {/* Regulation Dropdown + Reset & Share */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <TouchableOpacity
            onPress={() => setProbidhanModalOpen(true)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#f8faf9',
              borderWidth: 1,
              borderColor: '#d1ddd6',
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#0f1f17' }}>
              {formatProbidhanName(activeProbidhan?.name)}
            </Text>
            <ChevronDown size={16} color="#5a6b62" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleResetGpas}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#f4f6f5',
              paddingHorizontal: 11,
              paddingVertical: 10,
              borderRadius: 12,
            }}
          >
            <RotateCcw size={14} color="#5a6b62" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#5a6b62' }}>Reset</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShare}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#ecfdf5',
              paddingHorizontal: 11,
              paddingVertical: 10,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: '#a7f3d0',
            }}
          >
            <Share2 size={14} color="#0a4b32" />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>Share</Text>
          </TouchableOpacity>
        </View>

        {/* Prominent Green FINAL CGPA Box */}
        <View
          style={{
            backgroundColor: '#0a4b32',
            borderRadius: 18,
            padding: 18,
            alignItems: 'center',
            marginBottom: 16,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Award size={16} color="#c48b28" />
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: '#a7f3d0',
                letterSpacing: 0.8,
              }}
            >
              FINAL CGPA
            </Text>
          </View>
          <Text style={{ fontSize: 34, fontWeight: '900', color: '#ffffff' }}>
            {finalCgpa.toFixed(2)}{' '}
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#a7f3d0' }}>/ 4.00</Text>
          </Text>
          <Text style={{ fontSize: 11.5, color: 'rgba(209, 250, 229, 0.85)', marginTop: 4 }}>
            Calculated using {formatProbidhanName(activeProbidhan?.name)} weights
          </Text>
        </View>

        {/* 8 Semester Stepper Cards */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => {
            const weight = activeProbidhan?.semesterWeights?.[String(sem)] ?? 0;
            const currentVal = semesterGpas[sem] ?? 4;
            const isReferred = referredSemesters.has(sem);

            return (
              <View
                key={sem}
                style={{
                  width: '48.2%',
                  backgroundColor: isReferred ? '#fffbeb' : '#f8faf9',
                  borderRadius: 16,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: isReferred ? '#f59e0b' : '#e2e8e4',
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#0f1f17' }}>
                    {getOrdinalSemesterLabel(sem)} Sem
                  </Text>
                  <View
                    style={{
                      backgroundColor: isReferred ? '#fef3c7' : '#ecfdf5',
                      paddingHorizontal: 6,
                      paddingVertical: 2,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '800',
                        color: isReferred ? '#b45309' : '#0a4b32',
                      }}
                    >
                      {isReferred ? `Ref • ${weight}%` : `${weight}%`}
                    </Text>
                  </View>
                </View>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 4,
                  }}
                >
                  <TouchableOpacity
                    onPress={() => updateSemesterGpa(sem, currentVal - 0.05)}
                    style={{
                      width: 32,
                      height: 34,
                      borderRadius: 10,
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#d1ddd6',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Minus size={14} color="#0f1f17" />
                  </TouchableOpacity>

                  <TextInput
                    value={semesterTexts[sem]}
                    onChangeText={(text) =>
                      setSemesterTexts((prev) => ({ ...prev, [sem]: text }))
                    }
                    onBlur={() => handleSemesterTextBlur(sem)}
                    onSubmitEditing={() => handleSemesterTextBlur(sem)}
                    keyboardType="decimal-pad"
                    maxLength={4}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#d1ddd6',
                      borderRadius: 10,
                      paddingVertical: 6,
                      fontSize: 14,
                      fontWeight: '800',
                      color: '#0f1f17',
                    }}
                  />

                  <TouchableOpacity
                    onPress={() => updateSemesterGpa(sem, currentVal + 0.05)}
                    style={{
                      width: 32,
                      height: 34,
                      borderRadius: 10,
                      backgroundColor: '#ffffff',
                      borderWidth: 1,
                      borderColor: '#d1ddd6',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Plus size={14} color="#0f1f17" />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Semester Wise GPA Priorities for Regulations Table */}
      {probidhans.length > 0 && (
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
          }}
        >
          <Text style={{ fontSize: 14.5, fontWeight: '900', color: '#0f1f17', marginBottom: 4 }}>
            Semester Wise GPA Priorities for Regulations
          </Text>
          <Text style={{ fontSize: 11.5, color: '#5a6b62', marginBottom: 12 }}>
            Weight distribution (%) across 1st–8th semesters
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#0a4b32',
                  borderTopLeftRadius: 12,
                  borderTopRightRadius: 12,
                  paddingVertical: 10,
                  paddingHorizontal: 8,
                }}
              >
                <Text style={{ width: 120, fontSize: 11.5, fontWeight: '800', color: '#ffffff' }}>
                  Regulation
                </Text>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <Text
                    key={sem}
                    style={{
                      width: 48,
                      textAlign: 'center',
                      fontSize: 11.5,
                      fontWeight: '800',
                      color: '#ffffff',
                    }}
                  >
                    {getOrdinalSemesterLabel(sem)}
                  </Text>
                ))}
                <Text
                  style={{
                    width: 64,
                    textAlign: 'center',
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: '#a7f3d0',
                  }}
                >
                  Total
                </Text>
              </View>

              {/* Table Rows */}
              {probidhans.map((p, idx) => {
                const isSelected = p.id === activeProbidhan?.id;
                const total = [1, 2, 3, 4, 5, 6, 7, 8].reduce(
                  (sum, s) => sum + (Number(p.semesterWeights?.[String(s)]) || 0),
                  0
                );
                return (
                  <View
                    key={p.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: 10,
                      paddingHorizontal: 8,
                      backgroundColor: isSelected
                        ? '#ecfdf5'
                        : idx % 2 === 0
                        ? '#ffffff'
                        : '#f8faf9',
                      borderBottomWidth: 1,
                      borderBottomColor: '#e2e8e4',
                    }}
                  >
                    <Text
                      style={{
                        width: 120,
                        fontSize: 12,
                        fontWeight: isSelected ? '800' : '700',
                        color: isSelected ? '#0a4b32' : '#0f1f17',
                      }}
                    >
                      {formatProbidhanName(p.name)}
                    </Text>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <Text
                        key={sem}
                        style={{
                          width: 48,
                          textAlign: 'center',
                          fontSize: 12,
                          fontWeight: '600',
                          color: '#3c4e45',
                        }}
                      >
                        {p.semesterWeights?.[String(sem)] ?? 0}%
                      </Text>
                    ))}
                    <Text
                      style={{
                        width: 64,
                        textAlign: 'center',
                        fontSize: 12,
                        fontWeight: '800',
                        color: '#0a4b32',
                      }}
                    >
                      {total}%
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Regulation Picker Modal */}
      <Modal
        visible={probidhanModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setProbidhanModalOpen(false)}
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
            onPress={() => setProbidhanModalOpen(false)}
          />
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 22,
              padding: 18,
              maxHeight: '70%',
            }}
          >
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#0f1f17', marginBottom: 12 }}>
              Select Regulation
            </Text>
            <ScrollView>
              {probidhans.map((p) => {
                const isSelected = p.id === activeProbidhan?.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      setSelectedProbidhanId(p.id);
                      setIsProbidhanOverridden(true);
                      setProbidhanModalOpen(false);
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
    </ScrollView>
  );
};
