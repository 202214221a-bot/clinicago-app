import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/tokens';
import { Appointment } from '../types';
import { StatusBadge } from './StatusBadge';

export interface StaffQueueCardProps {
  appointment: Appointment;
  updating: boolean;
  disabled?: boolean;
  onCheckIn: (appointmentId: string) => void;
  onCallToConsultation: (appointmentId: string) => void;
  onFinishAttention: (appointmentId: string) => void;
  onMarkAbsent: (appointmentId: string) => void;
}

/**
 * Tarjeta operativa de paciente para el panel clínico (staff).
 * Renderiza únicamente las transiciones permitidas para el estado actual de la cita.
 */
export function StaffQueueCard({
  appointment,
  updating,
  disabled = false,
  onCheckIn,
  onCallToConsultation,
  onFinishAttention,
  onMarkAbsent,
}: StaffQueueCardProps): React.JSX.Element {
  const isBusy = updating || disabled;

  return (
    <View
      style={[
        styles.card,
        appointment.status === 'en_atencion' && styles.cardActive,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.ticketGroup}>
          <Text style={styles.ticketCode}>{appointment.ticketCode}</Text>
          <Text style={styles.timeText}>{appointment.startTime}</Text>
        </View>
        <StatusBadge status={appointment.status} />
      </View>

      <Text style={styles.patientName}>{appointment.patientName}</Text>
      <Text style={styles.subText}>
        {appointment.specialtyLabel} • {appointment.clinicRoom}
      </Text>

      {updating ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Actualizando turno...</Text>
        </View>
      ) : (
        <View style={styles.actionsRow}>
          {appointment.status === 'programada' ? (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.primaryButton,
                  isBusy && styles.disabledButton,
                  pressed && !isBusy && styles.pressed,
                ]}
                onPress={() => onCheckIn(appointment.id)}
                disabled={isBusy}
              >
                <Text style={styles.actionButtonText}>Marcar En Sala</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.dangerOutlineButton,
                  isBusy && styles.disabledButton,
                  pressed && !isBusy && styles.pressed,
                ]}
                onPress={() => onMarkAbsent(appointment.id)}
                disabled={isBusy}
              >
                <Text style={styles.dangerOutlineText}>Ausente</Text>
              </Pressable>
            </>
          ) : null}

          {appointment.status === 'en_sala' ? (
            <>
              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.secondaryButton,
                  isBusy && styles.disabledButton,
                  pressed && !isBusy && styles.pressed,
                ]}
                onPress={() => onCallToConsultation(appointment.id)}
                disabled={isBusy}
              >
                <Text style={styles.actionButtonText}>Llamar a Atención</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.dangerOutlineButton,
                  isBusy && styles.disabledButton,
                  pressed && !isBusy && styles.pressed,
                ]}
                onPress={() => onMarkAbsent(appointment.id)}
                disabled={isBusy}
              >
                <Text style={styles.dangerOutlineText}>Ausente</Text>
              </Pressable>
            </>
          ) : null}

          {appointment.status === 'en_atencion' ? (
            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.primaryButton,
                isBusy && styles.disabledButton,
                pressed && !isBusy && styles.pressed,
              ]}
              onPress={() => onFinishAttention(appointment.id)}
              disabled={isBusy}
            >
              <Text style={styles.actionButtonText}>Finalizar</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.background,
    marginBottom: theme.spacing.sm + 4,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardActive: {
    borderColor: theme.colors.accent,
    borderWidth: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  ticketGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  ticketCode: {
    color: theme.colors.primary,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
  },
  timeText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '600',
  },
  patientName: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize - 1,
    fontWeight: '700',
  },
  subText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    opacity: 0.75,
    marginTop: 2,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
  },
  secondaryButton: {
    backgroundColor: theme.colors.secondary,
  },
  dangerOutlineButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
  },
  actionButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  dangerOutlineText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
