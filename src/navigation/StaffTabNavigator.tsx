import React from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StaffProfileScreen } from '../screens/staff/StaffProfileScreen';
import { StaffQueueScreen } from '../screens/staff/StaffQueueScreen';
import { theme } from '../theme/tokens';
import { StaffTabParamList } from '../types';

const Tab = createBottomTabNavigator<StaffTabParamList>();

/**
 * Navegación principal por pestañas para el rol Personal Médico / Recepción (staff).
 */
export function StaffTabNavigator(): React.JSX.Element {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTitleStyle: { color: theme.colors.text, fontWeight: '700' },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.text,
        tabBarStyle: { backgroundColor: theme.colors.surface },
      }}
    >
      <Tab.Screen
        name="StaffQueue"
        component={StaffQueueScreen}
        options={{
          title: 'Panel Clínico',
          tabBarLabel: 'Fila Virtual',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>📋</Text>,
        }}
      />
      <Tab.Screen
        name="StaffProfile"
        component={StaffProfileScreen}
        options={{
          title: 'Perfil Clínico',
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>🩺</Text>,
        }}
      />
    </Tab.Navigator>
  );
}
