import { useEffect } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/authStore';
import { LoadingScreen } from '@/components/common/Skeleton';

export default function Index() {
  const { isAuthenticated, user, isLoading } = useAuthStore();

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
    } else {
      if (user.role === 'STUDENT') {
        router.replace('/(student)/dashboard');
      } else if (user.role === 'TEACHER') {
        router.replace('/(teacher)/dashboard');
      } else if (user.role === 'ADMIN') {
        router.replace('/(admin)/dashboard');
      } else {
        router.replace('/(auth)/login');
      }
    }
  }, [isAuthenticated, user, isLoading]);

  return <LoadingScreen message="Checking institutional credentials..." />;
}
