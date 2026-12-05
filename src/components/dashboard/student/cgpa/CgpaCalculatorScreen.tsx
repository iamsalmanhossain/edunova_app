import React, { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Calculator, GraduationCap } from 'lucide-react-native';
import { cgpaService } from '@/services/cgpaService';
import { CustomAlertModal, AlertVariant } from '@/components/common/CustomAlertModal';
import { StudentCgpaSkeleton } from '@/components/common/Skeleton';
import { MyCgpaTab } from './MyCgpaTab';
import { QuickCalculatorTab } from './QuickCalculatorTab';

type CgpaTab = 'my-cgpa' | 'quick-calc';

export default function CgpaCalculatorScreen() {
  const [activeTab, setActiveTab] = useState<CgpaTab>('my-cgpa');
  const [toastState, setToastState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: AlertVariant;
  }>({
    visible: false,
    title: '',
    message: '',
    variant: 'info',
  });

  const { data: probidhans = [], isLoading: loadingProbidhans } = useQuery({
    queryKey: ['probidhans'],
    queryFn: () => cgpaService.getProbidhans(),
    staleTime: 5 * 60 * 1000,
  });

  const showToast = (title: string, message: string, variant: 'success' | 'error' | 'info') => {
    setToastState({
      visible: true,
      title,
      message,
      variant,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <View
        style={{
          flex: 1,
          width: '97%',
          maxWidth: 720,
          alignSelf: 'center',
          paddingTop: 6,
        }}
      >
        {/* Header */}
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontSize: 20, fontWeight: '900', color: '#0f1f17' }}>
            CGPA &amp; Probidhan Calculator
          </Text>
          <Text style={{ fontSize: 12, color: '#5a6b62', marginTop: 2 }}>
            Track your semester GPAs, simulate 8th semester, or calculate by regulation
          </Text>
        </View>

        {/* 2-Tab Switcher */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: '#f1f5f3',
            borderRadius: 16,
            padding: 4,
            marginBottom: 14,
          }}
        >
          <TouchableOpacity
            onPress={() => setActiveTab('my-cgpa')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === 'my-cgpa' ? '#0a4b32' : 'transparent',
            }}
          >
            <GraduationCap
              size={16}
              color={activeTab === 'my-cgpa' ? '#ffffff' : '#5a6b62'}
            />
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: activeTab === 'my-cgpa' ? '#ffffff' : '#5a6b62',
              }}
            >
              My CGPA
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('quick-calc')}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 10,
              borderRadius: 12,
              backgroundColor: activeTab === 'quick-calc' ? '#0a4b32' : 'transparent',
            }}
          >
            <Calculator
              size={16}
              color={activeTab === 'quick-calc' ? '#ffffff' : '#5a6b62'}
            />
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: activeTab === 'quick-calc' ? '#ffffff' : '#5a6b62',
              }}
            >
              Quick Calculator
            </Text>
          </TouchableOpacity>
        </View>

        {loadingProbidhans && probidhans.length === 0 ? (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
            <StudentCgpaSkeleton />
          </ScrollView>
        ) : activeTab === 'my-cgpa' ? (
          <MyCgpaTab probidhans={probidhans} onShowToast={showToast} />
        ) : (
          <QuickCalculatorTab probidhans={probidhans} onShowToast={showToast} />
        )}
      </View>

      <CustomAlertModal
        visible={toastState.visible}
        title={toastState.title}
        message={toastState.message}
        variant={toastState.variant}
        buttonText="OK"
        autoCloseMs={toastState.variant === 'success' ? 2200 : undefined}
        onClose={() => setToastState((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}
