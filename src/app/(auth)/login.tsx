import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { authService } from '../../services/authService';
import { biometricService } from '../../services/biometricService';
import {
  CustomAlertModal,
  formatAuthErrorMessage,
} from '../../components/ui/CustomAlertModal';
import {
  Lock,
  Mail,
  Fingerprint,
  LogIn,
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hasBiometrics, setHasBiometrics] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const { setUser } = useAuthStore();

  useEffect(() => {
    biometricService.isHardwareAvailable().then(setHasBiometrics);
  }, []);

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, onDone });
  };

  const navigateByRole = (role: string) => {
    if (role === 'STUDENT') {
      router.replace('/(student)/dashboard');
    } else if (role === 'TEACHER') {
      router.replace('/(teacher)/dashboard');
    } else if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      router.replace('/(admin)/dashboard');
    } else {
      router.replace('/(student)/dashboard');
    }
  };

  const handleLogin = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail) {
      showPopup(
        'Email Required',
        'Please enter your institutional email address to sign in.'
      );
      return;
    }

    if (!cleanEmail.includes('@')) {
      showPopup(
        'Invalid Email Format',
        'Please enter a valid email address (for example, user@kigpi.gov.bd).'
      );
      return;
    }

    if (!cleanPassword) {
      showPopup(
        'Password Required',
        'Please enter your account password to continue.'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login({ email: cleanEmail, password: cleanPassword });
      const loggedUser = res.user;
      setUser(loggedUser);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

// step 1/4
