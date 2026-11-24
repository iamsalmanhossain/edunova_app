import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export const biometricService = {
  async isHardwareAvailable(): Promise<boolean> {
    if (Platform.OS === 'web') return false;
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      return hasHardware && isEnrolled;
    } catch {
      return false;
    }
  },

  async authenticate(promptMessage = 'Authenticate to access bdEduNova'): Promise<boolean> {
    if (Platform.OS === 'web') return true;
    try {
      const hasHardware = await this.isHardwareAvailable();
      if (!hasHardware) return false;

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage,
        cancelLabel: 'Use Password',
        disableDeviceFallback: false,
        fallbackLabel: 'Enter PIN',
      });

      if (result.success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return true;
      } else {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return false;
      }
    } catch (e) {
      console.warn('Biometric auth error:', e);
      return false;
    }
  },
};
