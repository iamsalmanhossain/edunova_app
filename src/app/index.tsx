import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { GraduationCap } from 'lucide-react-native';
import { useAuthStore } from '@/store/authStore';
import { Colors } from '@/constants/brand';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export default function Index() {
  const { isAuthenticated, user, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
    } else if (user.role === 'STUDENT') {
      router.replace('/(student)/dashboard');
    } else if (user.role === 'TEACHER') {
      router.replace('/(teacher)/dashboard');
    } else if (user.role === 'ADMIN') {
      router.replace('/(admin)/dashboard');
    } else {
      router.replace('/(auth)/login');
    }
  }, [isAuthenticated, user, isLoading]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background.white }}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 24,
            backgroundColor: Colors.primary.deepForest,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
            shadowColor: Colors.primary.deepForest,
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.22,
            shadowRadius: 14,
            elevation: 6,
          }}
        >
          <GraduationCap size={46} color={Colors.accent.academicGold} strokeWidth={2} />
        </View>

        <Text
          style={{
            fontSize: 24,
            fontWeight: '900',
            color: Colors.text.primary,
            letterSpacing: -0.4,
            marginBottom: 14,
          }}
        >
          BD<Text style={{ color: Colors.primary.deepForest }}>EduNova</Text>
        </Text>

        <ActivityIndicator size="small" color={Colors.primary.deepForest} />
      </View>

      <View style={{ alignItems: 'center', paddingBottom: 20 }}>
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: Colors.text.muted,
          }}
        >
          v{APP_VERSION}
        </Text>
      </View>
    </SafeAreaView>
  );
}
