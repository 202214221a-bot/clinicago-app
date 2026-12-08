import React from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme/tokens';
import { Appointment } from '../types';
import { printAppointmentTicket } from '../utils/printTicket';
import { AppIcon } from './AppIcon';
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
          <View style={styles.ticketChip}>
            <Text style={styles.ticketCode}>{appointment.ticketCode}</Text>
          </View>

          <View style={styles.timeRow}>
            <AppIcon name="clock" size={14} color={theme.colors.text} />
            <Text style={styles.timeText}>{appointment.startTime}</Text>
          </View>

          {appointment.isWalkIn ? (
            <View style={styles.walkInChip}>
              <AppIcon name="ticket" size={12} color="#0F766E" />
              <Text style={styles.walkInChipText}>Mostrador</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.rightTopActions}>
          <Pressable
            style={({ pressed }) => [
              styles.printButton,
              pressed && styles.pressed,
            ]}
            onPress={() => printAppointmentTicket(appointment)}
          >
            <AppIcon name="printer" size={14} color={theme.colors.primary} />
            <Text style={styles.printButtonText}>Ticket</Text>
          </Pressable>

          <StatusBadge status={appointment.status} />
        </View>
      </View>

      <Text style={styles.patientName}>{appointment.patientName}</Text>

      <View style={styles.metaRow}>
        <AppIcon name="stethoscope" size={14} color={theme.colors.primary} />
        <Text style={styles.subText}>
          {appointment.specialtyLabel} • {appointment.specialistName}
        </Text>
      </View>

      <View style={styles.metaRow}>
        <AppIcon name="map-pin" size={14} color={theme.colors.primary} />
        <Text style={styles.subText}>{appointment.clinicRoom}</Text>
      </View>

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
                <AppIcon name="check-circle" size={16} color={theme.colors.surface} />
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
                <AppIcon name="close-circle" size={16} color={theme.colors.error} />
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
                <AppIcon name="megaphone" size={16} color={theme.colors.surface} />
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
                <AppIcon name="close-circle" size={16} color={theme.colors.error} />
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
              <AppIcon name="check-circle" size={16} color={theme.colors.surface} />
              <Text style={styles.actionButtonText}>Finalizar</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

const interactiveCursor = Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {};

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.webBackdrop,
    marginBottom: theme.spacing.sm + 4,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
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
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
  },
  ticketGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  rightTopActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
  },
  printButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...interactiveCursor,
  },
  printButtonText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  ticketChip: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  ticketCode: {
    color: theme.colors.primary,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  walkInChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#CCFBF1',
    borderWidth: 1,
    borderColor: '#5EEAD4',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  walkInChipText: {
    color: '#0F766E',
    fontSize: 11,
    fontWeight: '800',
  },
  patientName: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  subText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.8,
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
    flexDirection: 'row',
    gap: 6,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    ...interactiveCursor,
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