import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { teacherApi } from '../../../../services/portalApis';
import { Colors } from '../../../../constants/brand';
import { ArrowLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function EditDiaryEntry() {
  const params = useLocalSearchParams<{ id: string }>();
  const [chapter, setChapter] = useState('Chapter 5: Relational Algebra & Normalization');
  const [topicsCovered, setTopicsCovered] = useState(
    'Covered 1NF, 2NF, 3NF and BCNF with practical examples. Solved functional dependencies.'
  );

  const handleUpdate = async () => {
    await teacherApi.updateDiary(params.id, { chapter, topicsTaught: topicsCovered });
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Updated', 'Diary entry successfully updated.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.canvas }}>
      <View
        style={{
          paddingHorizontal: 20,
          paddingVertical: 14,
          backgroundColor: '#ffffff',
          borderBottomWidth: 1,
          borderBottomColor: Colors.border.soft,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: Colors.background.canvas,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}
        >
          <ArrowLeft size={18} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 17, fontWeight: '800', color: Colors.text.primary }}>
          Edit Diary Entry #{params.id}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View style={{ backgroundColor: '#ffffff', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: Colors.border.soft }}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 6 }}>
            Chapter
          </Text>
          <TextInput
            value={chapter}
            onChangeText={setChapter}
            style={{
              backgroundColor: Colors.background.canvas,
              borderRadius: 10,
              paddingHorizontal: 12,
              height: 44,
              marginBottom: 14,
            }}
          />

          <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.text.primary, marginBottom: 6 }}>
            Topics Covered
          </Text>
          <TextInput
            value={topicsCovered}
            onChangeText={setTopicsCovered}
            multiline
            numberOfLines={4}
            style={{
              backgroundColor: Colors.background.canvas,
              borderRadius: 10,
              padding: 12,
              minHeight: 90,
              marginBottom: 20,
              textAlignVertical: 'top',
            }}
          />

          <TouchableOpacity
            onPress={handleUpdate}
            style={{
              backgroundColor: Colors.primary.deepForest,
              borderRadius: 12,
              height: 48,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#ffffff' }}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
