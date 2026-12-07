import React from 'react';
import { SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { theme } from './src/theme/tokens';

/**
 * Punto de entrada base de ClínicaGo (Fase 1).
 * La navegación completa por roles se conectará en la Fase 3.
 */
export default function App(): React.JSX.Element {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.card}>
        <Text style={styles.title}>ClínicaGo</Text>
        <Text style={styles.subtitle}>
          Plataforma de reservas médicas y fila virtual en tiempo real
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    borderTopWidth: 4,
    borderTopColor: theme.colors.primary,
  },
  title: {
    fontSize: theme.typography.titleSize,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.typography.bodySize,
    color: theme.colors.text,
  },
});
