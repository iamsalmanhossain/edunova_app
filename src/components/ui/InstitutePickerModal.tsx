import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Colors } from '../../constants/brand';
import { useAuthStore } from '../../store/authStore';
import { commonService } from '../../services/commonService';
import { Institute } from '../../types';
import { Building2, Check, AlertCircle } from 'lucide-react-native';

interface InstitutePickerProps {
  visible: boolean;
  onClose: () => void;
}

export const InstitutePickerModal: React.FC<InstitutePickerProps> = ({ visible, onClose }) => {
  const { currentInstitute, setCurrentInstitute } = useAuthStore();

  const {
    data: institutes = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['public-institutes'],
    queryFn: () => commonService.getInstitutes(),
    enabled: visible,
  });

  const handleSelect = (inst: Institute) => {
    void setCurrentInstitute(inst);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.5)',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            backgroundColor: '#ffffff',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 20,
            maxHeight: '75%',
          }}
        >
          <View
            style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: '#cbd5e1',
              alignSelf: 'center',
              marginBottom: 16,
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Building2 size={22} color={Colors.primary.deepForest} />
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                color: Colors.text.primary,
                marginLeft: 8,
              }}
            >
              Select Academic Institute
            </Text>
          </View>

          <Text
            style={{
              fontSize: 13,
              color: Colors.text.secondary,
              marginBottom: 16,
            }}
          >
            Choose from registered polytechnic colleges and institutions.
          </Text>

          {isLoading ? (
            <View style={{ paddingVertical: 30, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={Colors.primary.deepForest} />
              <Text style={{ fontSize: 12, color: Colors.text.secondary, marginTop: 8 }}>
                Loading institutes...
              </Text>
            </View>
          ) : isError ? (
            <View style={{ paddingVertical: 20, alignItems: 'center', gap: 8 }}>
              <AlertCircle size={24} color="#dc2626" />
              <Text style={{ fontSize: 12, color: '#991b1b' }}>
                Unable to load institutes list.
              </Text>
              <TouchableOpacity
                onPress={() => void refetch()}
                style={{
                  backgroundColor: '#fee2e2',
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                  borderRadius: 8,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#991b1b' }}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : institutes.length === 0 ? (
            <View style={{ paddingVertical: 24, alignItems: 'center' }}>
              <Text style={{ fontSize: 13, color: Colors.text.secondary }}>
                No institutes found.
              </Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {institutes.map((inst) => {
                const isSelected = inst.id === currentInstitute.id;
                const badge = inst.shortName || inst.code;
                return (
                  <TouchableOpacity
                    key={inst.id}
                    onPress={() => handleSelect(inst)}
                    activeOpacity={0.7}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 16,
                      borderRadius: 14,
                      marginBottom: 10,
                      borderWidth: 1.5,
                      borderColor: isSelected ? Colors.primary.deepForest : Colors.border.soft,
                      backgroundColor: isSelected ? '#f0fdf4' : '#ffffff',
                    }}
                  >
                    <View style={{ flex: 1, paddingRight: 10 }}>
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: '700',
                          color: isSelected ? Colors.primary.deepForest : Colors.text.primary,
                        }}
                      >
                        {badge ? `${badge} • ` : ''}
                        {inst.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 12,
                          color: Colors.text.secondary,
                          marginTop: 4,
                        }}
                      >
                        Code: {inst.code || '—'}
                        {inst.departments?.length
                          ? ` • ${inst.departments.length} Accredited Depts`
                          : ''}
                      </Text>
                    </View>

                    {isSelected && (
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          backgroundColor: Colors.primary.deepForest,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={14} color="#ffffff" />
                      </View>
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <TouchableOpacity
            onPress={onClose}
            style={{
              marginTop: 16,
              paddingVertical: 14,
              borderRadius: 12,
              backgroundColor: Colors.background.elevated,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '600', color: Colors.text.secondary }}>
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};
