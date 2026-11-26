import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const STORAGE_KEYS = {
  TOKEN: 'edunova_token',
  REFRESH_TOKEN: 'edunova_refresh_token',
  USER_ROLE: 'edunova_user_role',
  USER: 'edunova_user',
  BIOMETRIC_ENABLED: 'edunova_biometric_enabled',
  SELECTED_INSTITUTE_ID: 'edunova_institute_id',
} as const;

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          return window.localStorage.getItem(key);
        }
        return null;
      }
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.setItem(key, value);
        }
        return;
      }
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.warn(`Failed to set item for key ${key}:`, error);
    }
  },

  async deleteItem(key: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && window.localStorage) {
          window.localStorage.removeItem(key);
        }
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.warn(`Failed to delete item for key ${key}:`, error);
    }
  },

  // Token Helpers
  async getAccessToken(): Promise<string | null> {
    return this.getItem(STORAGE_KEYS.TOKEN);
  },

  async setAccessToken(token: string): Promise<void> {
    return this.setItem(STORAGE_KEYS.TOKEN, token);
// step 1/2
