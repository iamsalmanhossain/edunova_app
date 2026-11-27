import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const STORAGE_KEYS = {
  TOKEN: 'edunova_token',
  REFRESH_TOKEN: 'edunova_refresh_token',
  USER_ROLE: 'edunova_user_role',
  USER: 'edunova_user',
  BIOMETRIC_ENABLED: 'edunova_biometric_enabled',
  BIOMETRIC_CREDENTIALS: 'edunova_biometric_credentials',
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
  },

  async getRefreshToken(): Promise<string | null> {
    return this.getItem(STORAGE_KEYS.REFRESH_TOKEN);
  },

  async setRefreshToken(token: string): Promise<void> {
    return this.setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
  },

  async getUserRole(): Promise<string | null> {
    return this.getItem(STORAGE_KEYS.USER_ROLE);
  },

  async setUserRole(role: string): Promise<void> {
    return this.setItem(STORAGE_KEYS.USER_ROLE, role);
  },

  async isBiometricEnabled(): Promise<boolean> {
    const val = await this.getItem(STORAGE_KEYS.BIOMETRIC_ENABLED);
    return val === 'true';
  },

  async setBiometricEnabled(enabled: boolean): Promise<void> {
    return this.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, enabled ? 'true' : 'false');
  },

  async getBiometricCredentials(): Promise<{ email: string; password: string } | null> {
    const raw = await this.getItem(STORAGE_KEYS.BIOMETRIC_CREDENTIALS);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as { email?: string; password?: string };
      if (parsed?.email && parsed?.password) {
        return { email: parsed.email, password: parsed.password };
      }
      return null;
    } catch {
      return null;
    }
  },

  async setBiometricCredentials(creds: { email: string; password: string }): Promise<void> {
    return this.setItem(STORAGE_KEYS.BIOMETRIC_CREDENTIALS, JSON.stringify(creds));
  },

  async clearBiometricCredentials(): Promise<void> {
    return this.deleteItem(STORAGE_KEYS.BIOMETRIC_CREDENTIALS);
  },

  async getSelectedInstituteId(): Promise<string | null> {
    return this.getItem(STORAGE_KEYS.SELECTED_INSTITUTE_ID);
  },

  async setSelectedInstituteId(id: string): Promise<void> {
    return this.setItem(STORAGE_KEYS.SELECTED_INSTITUTE_ID, id);
  },

  async getUser<T = unknown>(): Promise<T | null> {
    const raw = await this.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async setUser(user: unknown): Promise<void> {
    if (!user) {
      return this.deleteItem(STORAGE_KEYS.USER);
    }
    return this.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },

  async clearAllTokens(): Promise<void> {
    await Promise.all([
      this.deleteItem(STORAGE_KEYS.TOKEN),
      this.deleteItem(STORAGE_KEYS.REFRESH_TOKEN),
      this.deleteItem(STORAGE_KEYS.USER_ROLE),
      this.deleteItem(STORAGE_KEYS.USER),
    ]);
  },
};
