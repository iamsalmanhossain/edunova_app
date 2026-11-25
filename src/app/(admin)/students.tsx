import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../services/portalApis';
import { Colors } from '../../constants/brand';
import { Search, UserCheck } from 'lucide-react-native';

export default function AdminStudents() {
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState<string>('ALL');

  const { data } = useQuery({
    queryKey: ['admin-students', search, selectedDept],
    queryFn: () => adminApi.getStudents({ search, departmentId: selectedDept === 'ALL' ? undefined : selectedDept }),
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Student Registry
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Searchable institutional database of enrolled students
        </Text>

        {/* Search input */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: '#ffffff',
            borderRadius: 12,
            paddingHorizontal: 12,
            borderWidth: 1,
            borderColor: Colors.border.soft,
            height: 46,
            marginBottom: 12,
          }}
        >
          <Search size={18} color={Colors.text.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, roll, or reg no..."
            placeholderTextColor={Colors.text.muted}
            style={{ flex: 1, marginLeft: 8, fontSize: 14, color: Colors.text.primary }}
          />
        </View>

        {/* Dept Filters */}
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

        {/* List */}
        {(data?.data || []).map((s) => (
          <View
            key={s.id}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 14,
              padding: 14,
              marginBottom: 10,
              borderWidth: 1,
              borderColor: Colors.border.soft,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.text.primary }}>
                {s.name}
              </Text>
              <Text style={{ fontSize: 12, color: Colors.text.muted, marginTop: 2 }}>
                Roll: {s.studentProfile?.rollNo || 'N/A'} • Reg: {s.studentProfile?.registrationNo || 'N/A'}
              </Text>
              <Text style={{ fontSize: 11, color: Colors.text.secondary, marginTop: 2 }}>
                {s.email}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ backgroundColor: '#ecfdf5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: Colors.primary.deepForest }}>
                  {s.studentProfile?.department?.code || 'DEPT'} (Sem {s.studentProfile?.semester || 1})
                </Text>
              </View>
              <Text style={{ fontSize: 10, color: Colors.text.muted, marginTop: 4 }}>
                {s.studentProfile?.shift === 'SECOND_SHIFT' ? '2nd Shift' : '1st Shift'}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
