import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
      <Text style={styles.title}>
        {isOffline
          ? 'Sin conexión — mostrando última actualización'
          : 'Modo sin sincronización en vivo — datos desde caché'}
      </Text>
      {isOffline ? (
        <Text style={styles.subtitle}>
          Las nuevas reservas y cambios de estado están deshabilitados hasta recuperar internet.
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
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
    textAlign: 'center',
  },
  subtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    textAlign: 'center',
    marginTop: 2,
  },
});
