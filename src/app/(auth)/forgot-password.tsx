import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { authService } from '../../services/authService';
import { CustomAlertModal, formatAuthErrorMessage } from '../../components/ui/CustomAlertModal';
import {
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  KeyRound,
  Mail,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [alertState, setAlertState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'error' | 'success';
    autoCloseMs?: number;
    onDone?: () => void;
  }>({ visible: false, title: '', message: '', variant: 'error' });

  const showPopup = (
    title: string,
    message: string,
    variant: 'error' | 'success' = 'error',
    autoCloseMs?: number,
    onDone?: () => void
  ) => {
    setAlertState({ visible: true, title, message, variant, autoCloseMs, onDone });
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      showPopup('Email Required', 'Please enter your registered institutional email address.');
      return;
    }
    if (!cleanEmail.includes('@')) {
      showPopup('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await authService.forgotPassword({ email: cleanEmail });
      if (Platform.OS !== 'web') {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
// step 1/5
