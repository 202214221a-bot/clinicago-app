import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../hooks/useAuth';
import { theme } from '../theme/tokens';
import { AuthNavigator } from './AuthNavigator';
import { PatientTabNavigator } from './PatientTabNavigator';
import { StaffTabNavigator } from './StaffTabNavigator';

export function RootNavigator(): React.JSX.Element {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Verificando sesión en ClínicaGo...</Text>
      </View>
    );
  }

  const isClinicalUser = role === 'staff' || role === 'admin';

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <AuthNavigator />
      ) : isClinicalUser ? (
        <StaffTabNavigator />
      ) : (
        <PatientTabNavigator />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '600',
  },
});