import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, Platform } from 'react-native';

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

export const StudentDashboardSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      {/* Welcome Banner Skeleton */}
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 10,
        }}
      >
        <Skeleton width={190} height={22} borderRadius={12} />
        <Skeleton width="70%" height={26} borderRadius={8} />
        <Skeleton width="95%" height={14} borderRadius={6} />
        <Skeleton width="80%" height={14} borderRadius={6} />
      </View>

      {/* 2x2 Metrics Grid Skeleton */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1].map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              gap: 10,
            }}
          >
            <Skeleton width={34} height={34} borderRadius={17} />
            <Skeleton width="75%" height={12} borderRadius={6} />
            <Skeleton width="50%" height={24} borderRadius={8} />
            <Skeleton width="65%" height={11} borderRadius={6} />
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1].map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              backgroundColor: '#ffffff',
              borderRadius: 18,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              gap: 10,
            }}
          >
            <Skeleton width={34} height={34} borderRadius={17} />
            <Skeleton width="75%" height={12} borderRadius={6} />
            <Skeleton width="60%" height={24} borderRadius={8} />
            <Skeleton width="70%" height={11} borderRadius={6} />
          </View>
        ))}
      </View>

      {/* Subjects Card Skeleton */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={170} height={18} borderRadius={6} />
          <Skeleton width={74} height={24} borderRadius={12} />
        </View>
        {[0, 1, 2].map((i) => (
          <View
            key={i}
            style={{
              borderRadius: 14,
              padding: 14,
              borderWidth: 1,
              borderColor: '#eef2ef',
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Skeleton width={56} height={20} borderRadius={6} />
              <Skeleton width={64} height={20} borderRadius={6} />
            </View>
            <Skeleton width="80%" height={16} borderRadius={6} />
            <Skeleton width={120} height={12} borderRadius={6} />
          </View>
        ))}
      </View>
    </View>
  );
};

export const StudentAttendanceSkeleton: React.FC<{ mode?: 'stats' | 'history' }> = ({
  mode = 'stats',
}) => {
  if (mode === 'history') {
    return (
      <View style={{ gap: 10 }}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 16,
              padding: 14,
              borderWidth: 1,
              borderColor: '#e2e8e4',
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View style={{ flex: 1, gap: 7 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Skeleton width={56} height={18} borderRadius={6} />
                <Skeleton width={66} height={18} borderRadius={6} />
              </View>
              <Skeleton width="78%" height={15} borderRadius={6} />
              <Skeleton width="52%" height={11} borderRadius={6} />
            </View>
            <Skeleton width={78} height={28} borderRadius={10} />
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={{ gap: 14 }}>
      {/* Hero Card Skeleton */}
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 8 }}>
            <Skeleton width={130} height={12} borderRadius={6} />
            <Skeleton width={95} height={34} borderRadius={10} />
          </View>
          <Skeleton width={88} height={36} borderRadius={12} />
        </View>
        <Skeleton width="100%" height={8} borderRadius={4} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
        </View>
      </View>

      {/* Subject Cards Skeleton */}
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ gap: 6, flex: 1 }}>
              <Skeleton width={64} height={18} borderRadius={6} />
              <Skeleton width="72%" height={16} borderRadius={6} />
            </View>
            <Skeleton width={58} height={28} borderRadius={10} />
          </View>
          <Skeleton width="100%" height={6} borderRadius={3} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Skeleton style={{ flex: 1 }} height={44} borderRadius={10} />
            <Skeleton style={{ flex: 1 }} height={44} borderRadius={10} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const StudentResultsSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      {/* Hero GPA Skeleton */}
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 8 }}>
            <Skeleton width={120} height={12} borderRadius={6} />
            <Skeleton width={110} height={32} borderRadius={10} />
          </View>
          <Skeleton width={82} height={34} borderRadius={12} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
        </View>
      </View>

      {/* Result Cards Skeleton */}
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ gap: 6, flex: 1 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Skeleton width={70} height={18} borderRadius={6} />
                <Skeleton width={52} height={18} borderRadius={6} />
              </View>
              <Skeleton width="76%" height={16} borderRadius={6} />
              <Skeleton width="55%" height={12} borderRadius={6} />
            </View>
            <Skeleton width={68} height={30} borderRadius={10} />
          </View>
          <Skeleton width="100%" height={6} borderRadius={3} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width={90} height={14} borderRadius={6} />
            <Skeleton width={118} height={30} borderRadius={8} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const StudentDiarySkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 12,
        }}
      >
        <Skeleton width={140} height={12} borderRadius={6} />
        <Skeleton width={100} height={30} borderRadius={10} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
        </View>
      </View>

      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Skeleton width={140} height={22} borderRadius={8} />
            <Skeleton width={80} height={14} borderRadius={6} />
          </View>
          <Skeleton width="65%" height={17} borderRadius={6} />
          <Skeleton width="95%" height={13} borderRadius={6} />
          <Skeleton width="80%" height={13} borderRadius={6} />
          <Skeleton width={140} height={34} borderRadius={10} />
        </View>
      ))}
    </View>
  );
};

export const StudentProfileSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 20,
          gap: 14,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={160} height={14} borderRadius={6} />
          <Skeleton width={76} height={22} borderRadius={8} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Skeleton width={70} height={70} borderRadius={35} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="72%" height={18} borderRadius={6} />
            <Skeleton width="55%" height={13} borderRadius={6} />
            <Skeleton width="64%" height={12} borderRadius={6} />
          </View>
        </View>
      </View>

      {[0, 1].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 12,
          }}
        >
          <Skeleton width={140} height={15} borderRadius={6} />
          <Skeleton width="100%" height={42} borderRadius={10} />
          <Skeleton width="100%" height={42} borderRadius={10} />
        </View>
      ))}
    </View>
  );
};

export const TeacherDashboardSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      {/* Hero Banner Skeleton */}
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 10,
        }}
      >
        <Skeleton width={170} height={22} borderRadius={12} />
        <Skeleton width="72%" height={24} borderRadius={8} />
        <Skeleton width="60%" height={14} borderRadius={6} />
        <Skeleton width="100%" height={38} borderRadius={12} />
      </View>

      {/* 2x2 Metrics Grid Skeleton */}
      {[0, 1].map((row) => (
        <View key={row} style={{ flexDirection: 'row', gap: 10 }}>
          {[0, 1].map((col) => (
            <View
              key={col}
              style={{
                flex: 1,
                backgroundColor: '#ffffff',
                borderRadius: 18,
                padding: 14,
                borderWidth: 1,
                borderColor: '#e2e8e4',
                gap: 10,
              }}
            >
              <Skeleton width={34} height={34} borderRadius={17} />
              <Skeleton width="75%" height={12} borderRadius={6} />
              <Skeleton width="50%" height={24} borderRadius={8} />
              <Skeleton width="65%" height={11} borderRadius={6} />
            </View>
          ))}
        </View>
      ))}

      {/* Quick Actions Skeleton */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} style={{ flex: 1 }} height={74} borderRadius={16} />
        ))}
      </View>

      {/* Summary Card Skeleton */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 10,
        }}
      >
        <Skeleton width={180} height={16} borderRadius={6} />
        <Skeleton width="100%" height={52} borderRadius={12} />
        <Skeleton width="100%" height={52} borderRadius={12} />
      </View>
    </View>
  );
};

export const TeacherAttendanceSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 12 }}>
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 10,
        }}
      >
        <Skeleton width={180} height={18} borderRadius={6} />
        <Skeleton width="90%" height={12} borderRadius={6} />
        <Skeleton width="100%" height={54} borderRadius={14} />
      </View>
      {[0, 1, 2, 3].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Skeleton width={70} height={28} borderRadius={8} />
              <View style={{ gap: 5, flex: 1 }}>
                <Skeleton width="70%" height={15} borderRadius={6} />
                <Skeleton width="50%" height={11} borderRadius={6} />
              </View>
            </View>
            <Skeleton width={92} height={34} borderRadius={10} />
          </View>
          <Skeleton width="100%" height={36} borderRadius={10} />
        </View>
      ))}
    </View>
  );
};

export const TeacherDiarySkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={150} height={18} borderRadius={6} />
          <Skeleton width={96} height={34} borderRadius={10} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={48} borderRadius={12} />
        </View>
      </View>

      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Skeleton width={130} height={22} borderRadius={8} />
            <Skeleton width={76} height={14} borderRadius={6} />
          </View>
          <Skeleton width="68%" height={17} borderRadius={6} />
          <Skeleton width="95%" height={13} borderRadius={6} />
          <Skeleton width="75%" height={13} borderRadius={6} />
        </View>
      ))}
    </View>
  );
};

export const TeacherResultsSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 14 }}>
      <View
        style={{
          backgroundColor: '#e8f0ec',
          borderRadius: 22,
          padding: 18,
          gap: 12,
        }}
      >
        <Skeleton width={160} height={18} borderRadius={8} />
        <Skeleton width="78%" height={12} borderRadius={6} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton style={{ flex: 1 }} height={50} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={50} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={50} borderRadius={12} />
        </View>
      </View>

      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 16,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Skeleton width={150} height={18} borderRadius={8} />
            <Skeleton width={76} height={22} borderRadius={8} />
          </View>
          <Skeleton width="65%" height={14} borderRadius={6} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Skeleton style={{ flex: 1 }} height={38} borderRadius={10} />
            <Skeleton style={{ flex: 1 }} height={38} borderRadius={10} />
          </View>
        </View>
      ))}
    </View>
  );
};

export const StudentCgpaSkeleton: React.FC = () => {
  return (
    <View style={{ gap: 12 }}>
      {/* Probidhan Selector Skeleton */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 6 }}>
            <Skeleton width={110} height={12} borderRadius={6} />
            <Skeleton width={150} height={18} borderRadius={8} />
          </View>
          <Skeleton width={82} height={34} borderRadius={12} />
        </View>
        <Skeleton width="100%" height={36} borderRadius={12} />
      </View>

      {/* KPI Row Skeleton */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: '#e8f0ec',
            borderRadius: 20,
            padding: 15,
            gap: 10,
          }}
        >
          <Skeleton width="65%" height={12} borderRadius={6} />
          <Skeleton width="75%" height={28} borderRadius={8} />
          <Skeleton width="80%" height={11} borderRadius={6} />
        </View>
        <View
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 15,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <Skeleton width="70%" height={12} borderRadius={6} />
          <Skeleton width="65%" height={26} borderRadius={8} />
          <Skeleton width="85%" height={11} borderRadius={6} />
        </View>
      </View>

      {/* GPA Trend Card Skeleton */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 15,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Skeleton width={32} height={32} borderRadius={16} />
          <View style={{ gap: 6, flex: 1 }}>
            <Skeleton width={150} height={14} borderRadius={6} />
            <Skeleton width={180} height={11} borderRadius={6} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Skeleton style={{ flex: 1 }} height={52} borderRadius={12} />
          <Skeleton style={{ flex: 1 }} height={52} borderRadius={12} />
        </View>
      </View>

      {/* 8th Semester Simulator Skeleton */}
      <View
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#e2e8e4',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton width={190} height={16} borderRadius={6} />
          <Skeleton width={68} height={32} borderRadius={10} />
        </View>
        <Skeleton width="100%" height={22} borderRadius={11} />
      </View>

      {/* Semester Cards Skeleton */}
      {[0, 1, 2].map((i) => (
        <View
          key={i}
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 18,
            padding: 14,
            borderWidth: 1,
            borderColor: '#e2e8e4',
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Skeleton width={38} height={38} borderRadius={12} />
              <View style={{ gap: 6 }}>
                <Skeleton width={115} height={14} borderRadius={6} />
                <Skeleton width={140} height={11} borderRadius={6} />
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Skeleton width={56} height={18} borderRadius={8} />
              <Skeleton width={40} height={16} borderRadius={6} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
};
