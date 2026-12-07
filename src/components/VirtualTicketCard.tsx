import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/tokens';
import { VirtualTicketView } from '../types';
import { StatusBadge } from './StatusBadge';

export interface VirtualTicketCardProps {
  ticketView: VirtualTicketView;
  onCancel?: () => void;
  cancelling?: boolean;
  disabled?: boolean;
}

function formatTurnsMessage(turnsAhead: number): string {
  if (turnsAhead === 0) {
    return 'Eres el siguiente en ser llamado';
  }
  if (turnsAhead === 1) {
    return 'Falta 1 turno antes del tuyo';
  }
  return `Faltan ${turnsAhead} turnos antes del tuyo`;
}

/**
 * Tarjeta del Ticket Digital en Vivo que muestra el turno asignado,
 * el estado actual y el contador en tiempo real de turnos faltantes.
 */
export function VirtualTicketCard({
  ticketView,
  onCancel,
  cancelling = false,
  disabled = false,
}: VirtualTicketCardProps): React.JSX.Element {
  const { appointment, turnsAhead, currentServingTicketCode } = ticketView;
  const isBeingServed = appointment.status === 'en_atencion';
  const canCancel =
    Boolean(onCancel) &&
    (appointment.status === 'programada' || appointment.status === 'en_sala');

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>TICKET DIGITAL EN VIVO</Text>
          <Text style={styles.ticketCode}>{appointment.ticketCode}</Text>
        </View>
        <StatusBadge status={appointment.status} />
      </View>

      <View
        style={[
          styles.queueCounterBox,
          isBeingServed ? styles.queueCounterServing : styles.queueCounterWaiting,
        ]}
      >
        {isBeingServed ? (
          <>
            <Text style={styles.servingTitle}>¡Es tu turno — pasa a consulta!</Text>
            <Text style={styles.servingSubtitle}>
              Dirígete a {appointment.clinicRoom} con {appointment.specialistName}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.turnsNumber}>{turnsAhead}</Text>
            <Text style={styles.turnsLabel}>{formatTurnsMessage(turnsAhead)}</Text>
            {currentServingTicketCode ? (
              <Text style={styles.currentServingText}>
                Atendiendo ahora: {currentServingTicketCode}
              </Text>
            ) : (
              <Text style={styles.currentServingText}>
                Fila virtual activa para hoy ({appointment.date})
              </Text>
            )}
          </>
        )}
      </View>

      <View style={styles.detailsBox}>
        <Text style={styles.specialistName}>{appointment.specialistName}</Text>
        <Text style={styles.metaText}>
          {appointment.specialtyLabel} • {appointment.clinicRoom}
        </Text>
        <Text style={styles.metaText}>
          Horario reservado: {appointment.startTime} - {appointment.endTime}
        </Text>
      </View>

      {canCancel && onCancel ? (
        <Pressable
          style={({ pressed }) => [
            styles.cancelButton,
            (disabled || cancelling) && styles.cancelButtonDisabled,
            pressed && !disabled && !cancelling && styles.pressed,
          ]}
          onPress={onCancel}
          disabled={disabled || cancelling}
        >
          {cancelling ? (
            <ActivityIndicator size="small" color={theme.colors.error} />
          ) : (
            <Text style={styles.cancelButtonText}>Cancelar Cita</Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.md,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  ticketCode: {
    color: theme.colors.text,
    fontSize: theme.typography.ticketHighlightSize,
    fontWeight: '800',
    marginTop: 2,
  },
  queueCounterBox: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  queueCounterWaiting: {
    backgroundColor: theme.colors.accent,
  },
  queueCounterServing: {
    backgroundColor: theme.colors.secondary,
  },
  turnsNumber: {
    color: theme.colors.text,
    fontSize: theme.typography.ticketHighlightSize,
    fontWeight: '800',
  },
  turnsLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  currentServingText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    marginTop: theme.spacing.xs,
    fontWeight: '600',
  },
  servingTitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
    textAlign: 'center',
  },
  servingSubtitle: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    textAlign: 'center',
    marginTop: theme.spacing.xs,
  },
  detailsBox: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.background,
    paddingTop: theme.spacing.sm,
    gap: 4,
  },
  specialistName: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
  },
  metaText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.85,
  },
  cancelButton: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
  },
  cancelButtonDisabled: {
    opacity: 0.5,
  },
  cancelButtonText: {
    color: theme.colors.error,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
