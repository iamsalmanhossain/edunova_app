import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react-native';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseYmd(value?: string): { year: number; month: number; day: number } | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatYmd(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

function formatDisplayDate(value?: string): string | null {
  const parsed = parseYmd(value);
  if (!parsed) return null;
  const dd = String(parsed.day).padStart(2, '0');
  return `${dd} ${SHORT_MONTHS[parsed.month]} ${parsed.year}`;
}

interface DatePickerFieldProps {
  value: string;
  onChange: (dateStr: string) => void;
  placeholder?: string;
  clearable?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function DatePickerField({
  value,
  onChange,
  placeholder = 'Select date',
  clearable = false,
  compact = false,
  style,
}: DatePickerFieldProps) {
  const [open, setOpen] = useState(false);

  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      ymd: formatYmd(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const parsedValue = useMemo(() => parseYmd(value), [value]);

  const [viewYear, setViewYear] = useState(() => parsedValue?.year ?? today.year);
  const [viewMonth, setViewMonth] = useState(() => parsedValue?.month ?? today.month);

  const handleOpen = () => {
    const target = parseYmd(value);
    setViewYear(target?.year ?? today.year);
    setViewMonth(target?.month ?? today.month);
    setOpen(true);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; ymd: string | null }> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, ymd: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, ymd: formatYmd(viewYear, viewMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, ymd: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const displayText = formatDisplayDate(value);

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleOpen}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#ffffff',
            borderWidth: 1,
            borderColor: '#dce3df',
            borderRadius: 11,
            paddingHorizontal: compact ? 10 : 12,
            height: compact ? 40 : 44,
            gap: 8,
          },
          style,
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
          <Calendar size={compact ? 14 : 16} color="#0a4b32" />
          <Text
            numberOfLines={1}
            style={{
              fontSize: compact ? 12.5 : 13,
              fontWeight: displayText ? '700' : '500',
              color: displayText ? '#0f1f17' : '#8a9991',
              flex: 1,
            }}
          >
            {displayText || placeholder}
          </Text>
        </View>

        {clearable && !!value && (
          <TouchableOpacity
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            style={{
              width: 20,
              height: 20,
              borderRadius: 10,
              backgroundColor: '#f1f5f3',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={12} color="#5a6b62" />
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 31, 23, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 18,
          }}
        >
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />

          <View
            style={{
              width: '100%',
              maxWidth: 350,
              backgroundColor: '#ffffff',
              borderRadius: 20,
              padding: 16,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              shadowColor: '#000',
              shadowOpacity: 0.15,
              shadowRadius: 18,
              elevation: 10,
            }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <TouchableOpacity
                onPress={handlePrevMonth}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#f4f7f5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronLeft size={18} color="#0f1f17" />
              </TouchableOpacity>

              <Text style={{ fontSize: 15, fontWeight: '900', color: '#0f1f17' }}>
                {MONTHS[viewMonth]} {viewYear}
              </Text>

              <TouchableOpacity
                onPress={handleNextMonth}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: '#f4f7f5',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronRight size={18} color="#0f1f17" />
              </TouchableOpacity>
            </View>

            {/* Weekday labels */}
            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              {WEEKDAYS.map((wd) => (
                <View key={wd} style={{ width: '14.285%', alignItems: 'center', paddingVertical: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#5a6b62' }}>{wd}</Text>
                </View>
              ))}
            </View>

            {/* Day grid */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {calendarCells.map((cell, idx) => {
                if (!cell.day || !cell.ymd) {
                  return <View key={`empty-${idx}`} style={{ width: '14.285%', height: 38 }} />;
                }
                const isSelected = value === cell.ymd;
                const isToday = today.ymd === cell.ymd;
                return (
                  <View
                    key={cell.ymd}
                    style={{
                      width: '14.285%',
                      height: 38,
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 2,
                    }}
                  >
                    <TouchableOpacity
                      onPress={() => {
                        onChange(cell.ymd!);
                        setOpen(false);
                      }}
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isSelected
                          ? '#0a4b32'
                          : isToday
                            ? '#ecfdf5'
                            : 'transparent',
                        borderWidth: isToday && !isSelected ? 1 : 0,
                        borderColor: '#0a4b32',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: isSelected || isToday ? '900' : '600',
                          color: isSelected ? '#ffffff' : isToday ? '#0a4b32' : '#0f1f17',
                        }}
                      >
                        {cell.day}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>

            {/* Footer */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 14,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#edf1ee',
                gap: 8,
              }}
            >
              <TouchableOpacity
                onPress={() => {
                  onChange(today.ymd);
                  setOpen(false);
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                  backgroundColor: '#ecfdf5',
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '800', color: '#0a4b32' }}>Today</Text>
              </TouchableOpacity>

              <View style={{ flexDirection: 'row', gap: 8 }}>
                {clearable && !!value && (
                  <TouchableOpacity
                    onPress={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 10,
                      backgroundColor: '#fef2f2',
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#dc2626' }}>Clear</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setOpen(false)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 10,
                    backgroundColor: '#f4f7f5',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: '#5a6b62' }}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
