import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  GraduationCap,
  Sparkles,
  BookOpen,
  Award,
  CheckCircle2,
  Lightbulb,
  Bell,
  FileText,
  Clock,
  Star,
  ArrowRight,
} from 'lucide-react-native';

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  badgeText: string;
  mainIcon: 'cap' | 'attendance' | 'results' | 'diary';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'potential',
    title: 'Unlock Your Potential',
    description:
      'Welcome to bdEduNova! Your journey to smart polytechnic learning and digital campus life starts here.',
    badgeText: 'BTEB Digital Campus',
    mainIcon: 'cap',
  },
  {
    id: 'attendance',
    title: 'Track Live Attendance',
    description:
      'Monitor Theory & Practical presence across every shift and stay above 75% BTEB exam eligibility.',
    badgeText: '75%+ Eligibility Guard',
    mainIcon: 'attendance',
  },
  {
    id: 'results',
    title: 'Instant Results & CGPA',
    description:
      'View published midterm and final grades, calculate term GPA, and download official PDF mark sheets.',
    badgeText: 'Verified Transcripts',
    mainIcon: 'results',
  },
  {
    id: 'diary',
    title: 'Digital Class Diary',
    description:
      'Access daily lecture summaries, downloadable study notes, and upcoming exam alerts anytime.',
    badgeText: 'Smart Study Logs',
    mainIcon: 'diary',
  },
];

function SlideIllustration({
  slide,
  floatAnim,
  orbitAnim,
  pulseAnim,
}: {
  slide: OnboardingSlide;
  floatAnim: Animated.Value;
  orbitAnim: Animated.Value;
  pulseAnim: Animated.Value;
}) {
  const floatY = floatAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 8],
  });

  const orbitY1 = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [6, -6],
  });

  const orbitY2 = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-7, 7],
  });

  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.07],
  });

  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.12],
  });

  const renderMainIcon = () => {
    switch (slide.mainIcon) {
      case 'attendance':
        return <CheckCircle2 size={64} color="#ffffff" strokeWidth={2} />;
      case 'results':
        return <Award size={64} color="#c48b28" strokeWidth={2} />;
      case 'diary':
        return <BookOpen size={64} color="#ffffff" strokeWidth={2} />;
      default:
        return <GraduationCap size={66} color="#c48b28" strokeWidth={2} />;
    }
  };

  return (
    <View
      style={{
        height: 270,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
      }}
    >
      {/* Pulsing Soft Emerald Halo */}
      <Animated.View
        style={{
          position: 'absolute',
          width: 210,
          height: 210,
          borderRadius: 105,
          backgroundColor: '#ecfdf5',
          borderWidth: 1.5,
          borderColor: '#a7f3d0',
          transform: [{ scale: ringScale }],
          opacity: ringOpacity,
        }}
      />

      {/* Inner Decorative Circle */}
      <View
        style={{
          position: 'absolute',
          width: 170,
          height: 170,
          borderRadius: 85,
          backgroundColor: '#f0f7f3',
          borderWidth: 1,
          borderColor: '#dce3df',
        }}
      />

      {/* Floating Top-Left Badge (Lightbulb / Sparkles) */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 26,
          left: 34,
          transform: [{ translateY: orbitY1 }],
          backgroundColor: '#fef8ec',
          borderWidth: 1,
          borderColor: '#fde68a',
          width: 48,
          height: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#c48b28',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.18,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <Lightbulb size={22} color="#c48b28" />
      </Animated.View>

      {/* Floating Top-Right Badge (Star) */}
      <Animated.View
        style={{
          position: 'absolute',
          top: 32,
          right: 36,
          transform: [{ translateY: orbitY2 }],
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#e2e8e4',
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <Star size={20} color="#c48b28" fill="#fde68a" />
      </Animated.View>

      {/* Floating Bottom-Left Badge */}
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 34,
          left: 28,
          transform: [{ translateY: orbitY2 }],
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#dce3df',
          width: 46,
          height: 46,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#0a4b32',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        {slide.mainIcon === 'attendance' ? (
          <Clock size={20} color="#0a4b32" />
        ) : (
          <FileText size={20} color="#0a4b32" />
        )}
      </Animated.View>

      {/* Floating Bottom-Right Badge */}
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 28,
          right: 32,
          transform: [{ translateY: orbitY1 }],
          backgroundColor: '#ecfdf5',
          borderWidth: 1,
          borderColor: '#a7f3d0',
          width: 48,
          height: 48,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#0a4b32',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.14,
          shadowRadius: 8,
          elevation: 3,
        }}
      >
        <Bell size={20} color="#0a4b32" />
      </Animated.View>

      {/* Main Floating Centerpiece Card */}
      <Animated.View
        style={{
          transform: [{ translateY: floatY }],
          width: 126,
          height: 126,
          borderRadius: 34,
          backgroundColor: '#0a4b32',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: '#0d593c',
          shadowColor: '#0a4b32',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: 0.3,
          shadowRadius: 18,
          elevation: 10,
        }}
      >
        {renderMainIcon()}
      </Animated.View>

      {/* Floating Pill Label */}
      <Animated.View
        style={{
          position: 'absolute',
          bottom: 6,
          transform: [{ translateY: floatY }],
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#dce3df',
          paddingHorizontal: 12,
          paddingVertical: 5,
          borderRadius: 20,
          flexDirection: 'row',
          alignItems: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.08,
          shadowRadius: 6,
          elevation: 3,
        }}
      >
        <Sparkles size={12} color="#c48b28" />
        <Text
          style={{
// step 1/2
