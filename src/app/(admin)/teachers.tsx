import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/portalApis';
import { Colors } from '../../constants/brand';
import { GraduationCap, Mail } from 'lucide-react-native';

export default function AdminTeachers() {
  const [selectedDept, setSelectedDept] = useState<string>('ALL');
  const { data } = useQuery({
    queryKey: ['admin-teachers', selectedDept],
    queryFn: () => adminApi.getTeachers(selectedDept === 'ALL' ? undefined : { departmentId: selectedDept }),
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Faculty Directory
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Institutional faculty roster & department assignments
        </Text>

        {/* Dept filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          {['ALL', 'CST', 'FOOD', 'ENT', 'RAC'].map((d) => (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDept(d)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 16,
                backgroundColor: selectedDept === d ? Colors.primary.deepForest : '#ffffff',
                borderWidth: 1,
                borderColor: selectedDept === d ? Colors.primary.deepForest : Colors.border.soft,
                marginRight: 8,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: selectedDept === d ? '#ffffff' : Colors.text.secondary }}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {(Array.isArray(data) ? data : (data as any)?.teachers || []).map((t: any) => (
          <View
            key={t.id}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 16,
              marginBottom: 10,
              borderWidth: 1,
              borderColor: Colors.border.soft,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: '#ecfdf5',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 14,
              }}
            >
              <GraduationCap size={22} color={Colors.primary.deepForest} />
            </View>

            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.text.primary }}>
                  {t.name}
                </Text>
                <View style={{ backgroundColor: '#f1f5f9', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: Colors.text.secondary }}>
                    {t.department}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: Colors.primary.deepForest, fontWeight: '600', marginTop: 2 }}>
                {t.designation}
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text.muted, marginTop: 2 }}>
                {t.email}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
