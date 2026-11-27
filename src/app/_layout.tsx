import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { setSessionExpiredCallback } from '../services/apiClient';
import { router } from 'expo-router';
import { Alert } from 'react-native';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 mins
    },
  },
});

export default function RootLayout() {
  const { initializeAuth, logout } = useAuthStore();

  useEffect(() => {
    initializeAuth();

    // Hook session expiration callback
    setSessionExpiredCallback(() => {
      Alert.alert('Session Expired', 'Your institutional login has expired. Please sign in again.');
      logout();
      router.replace('/(auth)/login');
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(student)" />
        <Stack.Screen name="(teacher)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="settings" />
        <Stack.Screen
          name="modal/pdf-viewer"
          options={{
            presentation: 'modal',
          }}
        />
      </Stack>
    </QueryClientProvider>
  );
}
