import React, { useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, Animated, Easing, Platform } from 'react-native';
import { Colors } from '../../constants/brand';

interface SkeletonProps {
  height?: number;
  width?: number | string;
  borderRadius?: number;
  style?: object;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  height = 20,
  width = '100%',
  borderRadius = 8,
  style,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.45)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          height,
          width: width as number | '100%',
          borderRadius,
          backgroundColor: '#e2ebe6',
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
};

export const LoadingScreen: React.FC<{ message?: string }> = ({ message = 'Loading institutional data...' }) => {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: Colors.background.canvas,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: Colors.primary.deepForest,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 10,
          elevation: 4,
        }}
      >
        <ActivityIndicator size="small" color="#ffffff" />
      </View>
      <Text
        style={{
          fontSize: 16,
          fontWeight: '600',
          color: Colors.text.primary,
          marginBottom: 6,
        }}
      >
        bdEduNova
      </Text>
      <Text
        style={{
          fontSize: 13,
          color: Colors.text.secondary,
        }}
      >
        {message}
      </Text>
    </View>
  );
};
