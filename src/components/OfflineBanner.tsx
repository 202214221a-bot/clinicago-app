import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { theme } from '../theme/tokens';

export interface OfflineBannerProps {
  /** Permite mostrar el aviso también cuando un listener indica datos desde caché */
  isFromCache?: boolean;
}

/**
 * Banner superior persistente que alerta ante pérdida temporal de conectividad
 * y advierte que las reservas o cambios de estado están deshabilitados.
 */
export function OfflineBanner({ isFromCache = false }: OfflineBannerProps): React.JSX.Element | null {
  const { isOffline } = useNetworkStatus();

  if (!isOffline && !isFromCache) {
    return null;
  }

  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.row}>
        <Ionicons name="cloud-offline-outline" size={18} color={theme.colors.text} />
        <Text style={styles.title}>
          {isOffline
            ? 'Sin conexión — mostrando última actualización'
            : 'Modo sin sincronización en vivo — datos desde caché'}
        </Text>
      </View>
      {isOffline ? (
        <Text style={styles.subtitle}>
          Las reservas y cambios clínicos están deshabilitados hasta recuperar internet.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colors.accent,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize - 1,
    textAlign: 'center',
    marginTop: 2,
  },
});
