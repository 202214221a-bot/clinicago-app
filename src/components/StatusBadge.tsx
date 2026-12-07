import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/tokens';
import { AppointmentStatus } from '../types';

interface StatusVisualConfig {
  label: string;
  backgroundColor: string;
  textColor: string;
}

const STATUS_CONFIG: Record<AppointmentStatus, StatusVisualConfig> = {
  programada: {
    label: 'Programada',
    backgroundColor: theme.colors.primary,
    textColor: theme.colors.surface,
  },
  en_sala: {
    label: 'En Sala',
    backgroundColor: theme.colors.accent,
    textColor: theme.colors.text,
  },
  en_atencion: {
    label: 'En Atención',
    backgroundColor: theme.colors.secondary,
    textColor: theme.colors.surface,
  },
  finalizada: {
    label: 'Finalizada',
    backgroundColor: theme.colors.text,
    textColor: theme.colors.surface,
  },
  ausente: {
    label: 'Ausente',
    backgroundColor: theme.colors.error,
    textColor: theme.colors.surface,
  },
  cancelada: {
    label: 'Cancelada',
    backgroundColor: theme.colors.error,
    textColor: theme.colors.surface,
  },
};

export interface StatusBadgeProps {
  status: AppointmentStatus;
}

/**
 * Insignia visual semántica para representar el estado clínico de una cita.
 */
export function StatusBadge({ status }: StatusBadgeProps): React.JSX.Element {
  const config = STATUS_CONFIG[status];

  return (
    <View style={[styles.badge, { backgroundColor: config.backgroundColor }]}>
      <Text style={[styles.label, { color: config.textColor }]}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.pill,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
});
