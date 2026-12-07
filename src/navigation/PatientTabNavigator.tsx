import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MyAppointmentsScreen } from '../screens/patient/MyAppointmentsScreen';
import { PatientHomeScreen } from '../screens/patient/PatientHomeScreen';
import { PatientProfileScreen } from '../screens/patient/PatientProfileScreen';
import { theme } from '../theme/tokens';
import { PatientTabParamList } from '../types';

const Tab = createBottomTabNavigator<PatientTabParamList>();

/**
 * Navegación principal por pestañas para el rol Paciente (patient) con iconografía Ionicons.
 */
export function PatientTabNavigator(): React.JSX.Element {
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
        name="PatientHome"
        component={PatientHomeScreen}
        options={{
          title: 'ClínicaGo',
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="MyAppointments"
        component={MyAppointmentsScreen}
        options={{
          title: 'Mis Citas',
          tabBarLabel: 'Mis Citas',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              name={focused ? 'calendar' : 'calendar-outline'}
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="PatientProfile"
        component={PatientProfileScreen}
        options={{
          title: 'Mi Perfil',
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}
