import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StaffProfileScreen } from '../screens/staff/StaffProfileScreen';
import { StaffQueueScreen } from '../screens/staff/StaffQueueScreen';
import { theme } from '../theme/tokens';
import { StaffTabParamList } from '../types';

const Tab = createBottomTabNavigator<StaffTabParamList>();

/**
 * Navegación principal por pestañas para el rol Personal Médico / Recepción (staff) con Ionicons.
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
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'medkit' : 'medkit-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="StaffProfile"
        component={StaffProfileScreen}
        options={{
          title: 'Perfil Clínico',
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'people' : 'people-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
