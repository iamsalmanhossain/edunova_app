import React from 'react';
import { View, Text, ScrollView, SafeAreaView } from 'react-native';
import { Colors, DEFAULT_INSTITUTE } from '../../constants/brand';
import { useAuthStore } from '../../store/authStore';
import { Building2, Users, CheckCircle } from 'lucide-react-native';

export default function AdminDepartments() {
  const { currentInstitute } = useAuthStore();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Accredited Departments
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Institutional engineering faculties accredited under BTEB
        </Text>

        {(currentInstitute?.departments || []).map((dept) => (
          <View
            key={dept.id}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 18,
              marginBottom: 14,
              borderWidth: 1,
              borderColor: Colors.border.soft,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ backgroundColor: '#ecfdf5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: Colors.primary.deepForest }}>
                  CODE: {dept.code}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <CheckCircle size={14} color="#10b981" />
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#10b981', marginLeft: 4 }}>
                  ACTIVE ACCREDITED
                </Text>
              </View>
            </View>

            <Text style={{ fontSize: 17, fontWeight: '800', color: Colors.text.primary, marginTop: 10 }}>
              {dept.name}
            </Text>

            <View style={{ flexDirection: 'row', marginTop: 12, gap: 12 }}>
              <View style={{ flex: 1, backgroundColor: Colors.background.canvas, padding: 10, borderRadius: 10 }}>
                <Text style={{ fontSize: 11, color: Colors.text.muted }}>Shifts Operating</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginTop: 2 }}>
                  1st & 2nd Shift
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: Colors.background.canvas, padding: 10, borderRadius: 10 }}>
                <Text style={{ fontSize: 11, color: Colors.text.muted }}>Duration</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginTop: 2 }}>
                  4 Years (8 Semesters)
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
