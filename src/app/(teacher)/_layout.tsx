import { Tabs } from 'expo-router';
import { Award, BookOpen, CheckSquare, LayoutDashboard, Users } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { PortalHeader } from '@/components/common/PortalHeader';

type CustomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_CONFIG: Record<string, { label: string }> = {
  dashboard: { label: 'Home' },
  'attendance/index': { label: 'Roll Call' },
  'diary/index': { label: 'Diary' },
  results: { label: 'Marks' },
  students: { label: 'Students' },
};

function resolveParentRouteName(routeName: string): string {
  if (routeName.startsWith('attendance/')) return 'attendance/index';
  if (routeName.startsWith('diary/')) return 'diary/index';
  return routeName;
}

function TabIcon({ name, color, focused }: { name: string; color: string; focused: boolean }) {
  const size = focused ? 24 : 21;
  const strokeWidth = focused ? 2.3 : 1.85;
  switch (name) {
    case 'dashboard':
      return <LayoutDashboard size={size} color={color} strokeWidth={strokeWidth} />;
    case 'attendance/index':
      return <CheckSquare size={size} color={color} strokeWidth={strokeWidth} />;
    case 'diary/index':
      return <BookOpen size={size} color={color} strokeWidth={strokeWidth} />;
    case 'results':
      return <Award size={size} color={color} strokeWidth={strokeWidth} />;
    case 'students':
      return <Users size={size} color={color} strokeWidth={strokeWidth} />;
    default:
      return <LayoutDashboard size={size} color={color} strokeWidth={strokeWidth} />;
  }
}

function TabItem({
  routeName,
  isFocused,
  onPress,
  onLongPress,
}: {
  routeName: string;
  isFocused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const anim = useRef(new Animated.Value(isFocused ? 1 : 0)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    Animated.timing(anim, {
      toValue: isFocused ? 1 : 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    }).start();
  }, [isFocused]);

  const iconTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -19],
  });

  const iconScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });

  const label = TAB_CONFIG[routeName]?.label || routeName;

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.85}
      style={{
        flex: 1,
        height: 66,
        alignItems: 'center',
        justifyContent: 'flex-start',
        zIndex: 3,
      }}
    >
      <Animated.View
        style={{
          marginTop: 12,
          width: 24,
          height: 24,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ translateY: iconTranslateY }, { scale: iconScale }],
        }}
      >
        <TabIcon
          name={routeName}
          color={isFocused ? '#0a4b32' : '#64748b'}
          focused={isFocused}
        />
      </Animated.View>

      <View
        style={{
          position: 'absolute',
          bottom: 7,
          left: 2,
          right: 2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          style={{
            fontSize: 10.5,
            fontWeight: isFocused ? '800' : '600',
            color: isFocused ? '#0a4b32' : '#64748b',
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function CustomTeacherTabBar({ state, emitter, navigateToTab }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);

  const visibleRoutes = state.routes.filter((r) => Boolean(TAB_CONFIG[r.name]));
  const currentRouteName = state.routes[state.index]?.name || 'dashboard';
  const activeParentName = resolveParentRouteName(currentRouteName);
  const rawActiveIndex = visibleRoutes.findIndex((r) => r.name === activeParentName);
  const hasActiveTab = rawActiveIndex >= 0;
  const activeVisibleIndex = hasActiveTab ? rawActiveIndex : 0;

  const tabCount = visibleRoutes.length || 5;
  const tabWidth = barWidth > 0 ? barWidth / tabCount : 0;

  const slideX = useRef(new Animated.Value(0)).current;
  const useNativeDriver = Platform.OS !== 'web';

  useEffect(() => {
    if (tabWidth > 0) {
      Animated.spring(slideX, {
        toValue: activeVisibleIndex * tabWidth,
        friction: 8,
        tension: 75,
        useNativeDriver,
      }).start();
    }
  }, [activeVisibleIndex, tabWidth]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && w !== barWidth) {
      setBarWidth(w);
      slideX.setValue(activeVisibleIndex * (w / tabCount));
    }
  };

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        alignItems: 'center',
        paddingBottom: Math.max(insets.bottom, 8),
        backgroundColor: 'transparent',
      }}
    >
      <View
        onLayout={handleLayout}
        style={{
          width: '97%',
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: '#ffffff',
          borderRadius: 24,
          height: 66,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          shadowColor: '#0f1f17',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 16,
          elevation: 10,
          position: 'relative',
          overflow: 'visible',
        }}
      >
        {tabWidth > 0 && hasActiveTab && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -26,
              left: 0,
              width: tabWidth,
              height: 62,
              alignItems: 'center',
              justifyContent: 'center',
              transform: [{ translateX: slideX }],
              zIndex: 1,
            }}
          >
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: '#fcfdfc',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: '#ffffff',
                  borderWidth: 1.5,
                  borderColor: '#d1fae5',
                  shadowColor: '#0a4b32',
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.18,
                  shadowRadius: 10,
                  elevation: 8,
                }}
              />
            </View>
          </Animated.View>
        )}

        {visibleRoutes.map((route) => {
          const isFocused = route.name === activeParentName;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabItem
              key={route.key}
              routeName={route.name}
              isFocused={isFocused}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TeacherLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: '#fcfdfc' }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#fcfdfc' }}>
        <PortalHeader
          portalLabel="Teacher Portal"
          profileRoute="/(teacher)/profile"
          resultsRoute="/(teacher)/results"
          diaryRoute="/(teacher)/diary"
        />
      </SafeAreaView>
      <Tabs
        tabBar={(props) => <CustomTeacherTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="dashboard" options={{ title: 'Home' }} />
        <Tabs.Screen name="attendance/index" options={{ title: 'Roll Call' }} />
        <Tabs.Screen name="diary/index" options={{ title: 'Diary' }} />
        <Tabs.Screen name="results" options={{ title: 'Marks' }} />
        <Tabs.Screen name="students" options={{ title: 'Students' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        <Tabs.Screen name="attendance/session" options={{ href: null }} />
        <Tabs.Screen name="diary/create" options={{ href: null }} />
        <Tabs.Screen name="diary/edit/[id]" options={{ href: null }} />
      </Tabs>
    </View>
  );
}
