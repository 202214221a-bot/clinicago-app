import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { AppIcon } from '../components/AppIcon';
import { StaffProfileScreen } from '../screens/staff/StaffProfileScreen';
import { StaffQueueScreen } from '../screens/staff/StaffQueueScreen';
import { theme } from '../theme/tokens';
import { StaffTabParamList } from '../types';

const Tab = createBottomTabNavigator<StaffTabParamList>();

export function StaffTabNavigator(): React.JSX.Element {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: '#64748B',
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: '#E2E8F0',
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '700',
        },
      }}
    >
      <Tab.Screen
        name="StaffQueue"
        component={StaffQueueScreen}
        options={{
          title: 'Panel Clínico',
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="clipboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="StaffProfile"
        component={StaffProfileScreen}
        options={{
          title: 'Mi Cuenta',
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="user" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}