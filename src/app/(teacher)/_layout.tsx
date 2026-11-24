import { Tabs } from 'expo-router';
import { Colors } from '../../constants/brand';
import { LayoutDashboard, CheckSquare, BookOpen, Award, User } from 'lucide-react-native';

export default function TeacherLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary.deepForest,
        tabBarInactiveTintColor: Colors.text.muted,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: Colors.border.soft,
          height: 60,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="attendance/index"
        options={{
          title: 'Roll Call',
          tabBarIcon: ({ color, size }) => <CheckSquare size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="diary/index"
        options={{
          title: 'Diary',
          tabBarIcon: ({ color, size }) => <BookOpen size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="results"
        options={{
          title: 'Grading',
          tabBarIcon: ({ color, size }) => <Award size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Faculty ID',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
      {/* Hidden subroutes from tab bar */}
      <Tabs.Screen
        name="attendance/session"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="diary/create"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="diary/edit/[id]"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}
