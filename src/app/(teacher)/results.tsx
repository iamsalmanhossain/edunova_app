import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from 'react-native';
import { teacherApi } from '../../services/portalApis';
import { Colors } from '../../constants/brand';
import { Award, Check, Save } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function TeacherResultsEntry() {
  const [marks, setMarks] = useState<Record<string, string>>({
    '540401': '28',
    '540402': '26',
    '540403': '29',
    '540404': '24',
    '540405': '27',
  });

  const handleSaveMarks = async () => {
    await teacherApi.submitResults(marks);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Continuous Marks Saved', 'Student assessment scores uploaded to institute registry.');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 }}>
          Continuous Assessment
        </Text>
        <Text style={{ fontSize: 13, color: Colors.text.secondary, marginBottom: 16 }}>
          Input continuous marks (Theory 30 / Practical 50) for 6th Semester CST
        </Text>

        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: Colors.border.soft,
          }}
        >
          {[
            { roll: '540401', name: 'Md. Salman Farsi' },
            { roll: '540402', name: 'Tanvir Ahmed' },
            { roll: '540403', name: 'Sadia Islam' },
            { roll: '540404', name: 'Nafis Fuad' },
            { roll: '540405', name: 'Jubayer Hossain' },
          ].map((s) => (
            <View
              key={s.roll}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: Colors.border.hairline,
              }}
            >
              <View>
                <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.text.primary }}>
                  {s.name}
                </Text>
                <Text style={{ fontSize: 12, color: Colors.text.muted }}>Roll #{s.roll}</Text>
              </View>

              <TextInput
                value={marks[s.roll] || ''}
                onChangeText={(val) => setMarks((prev) => ({ ...prev, [s.roll]: val }))}
                keyboardType="number-pad"
                placeholder="Score /30"
                style={{
                  width: 80,
                  height: 38,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: Colors.border.soft,
                  backgroundColor: Colors.background.canvas,
                  textAlign: 'center',
                  fontWeight: '700',
                  color: Colors.primary.deepForest,
                }}
              />
            </View>
          ))}

          <TouchableOpacity
            onPress={handleSaveMarks}
            style={{
              marginTop: 18,
              backgroundColor: Colors.primary.deepForest,
              borderRadius: 12,
              height: 46,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Save size={16} color="#ffffff" />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#ffffff', marginLeft: 6 }}>
              Save Assessment Scores
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
