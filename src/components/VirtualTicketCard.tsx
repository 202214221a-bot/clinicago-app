import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme/tokens';
import { VirtualTicketView } from '../types';
import { StatusBadge } from './StatusBadge';

export interface VirtualTicketCardProps {
  ticketView: VirtualTicketView;
  onCancel?: () => void;
  cancelling?: boolean;
  disabled?: boolean;
}

function formatTurnsMessage(turnsAhead: number, specialistName: string): string {
  if (turnsAhead === 0) {
    return `Eres el siguiente en la fila de ${specialistName}`;
  }
  if (turnsAhead === 1) {
    return `Falta 1 turno antes del tuyo en la fila de ${specialistName}`;
  }
  return `Faltan ${turnsAhead} turnos antes del tuyo en la fila de ${specialistName}`;
}

/**
 * Pase Clínico Digital en Vivo:
 * cabecera azul clínico, código CG-XXX, divisor punteado con muescas laterales,
 * detalles del especialista y bloque destacado en ámbar con turnos restantes en su fila.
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
      {/* Cabecera estilo Pase Clínico */}
      <View style={styles.passHeader}>
        <View style={styles.liveTagRow}>
          <View style={styles.liveDot} />
          <Text style={styles.liveTagText}>TICKET DIGITAL EN VIVO</Text>
        </View>
        <StatusBadge status={appointment.status} />
      </View>

      <View style={styles.codeSection}>
        <Text style={styles.codeCaption}>TURNO ASIGNADO</Text>
        <Text style={styles.ticketCode}>{appointment.ticketCode}</Text>
      </View>

      {/* Divisor punteado con muescas laterales */}
      <View style={styles.perforationWrapper}>
        <View style={[styles.notch, styles.notchLeft]} />
        <View style={styles.dashedDivider} />
        <View style={[styles.notch, styles.notchRight]} />
      </View>

      <View style={styles.body}>
        {/* Bloque destacado de turnos restantes */}
        <View
          style={[
            styles.queueHighlightBox,
            isBeingServed ? styles.queueHighlightServing : styles.queueHighlightWaiting,
          ]}
        >
          {isBeingServed ? (
            <>
              <View style={styles.servingTitleRow}>
                <Ionicons name="checkmark-circle" size={22} color={theme.colors.surface} />
                <Text style={styles.servingTitle}>¡Es tu turno — pasa a consulta!</Text>
              </View>
              <Text style={styles.servingSubtitle}>
                Dirígete a {appointment.clinicRoom} con {appointment.specialistName}
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.turnsNumber}>{turnsAhead}</Text>
              <Text style={styles.turnsLabel}>
                {formatTurnsMessage(turnsAhead, appointment.specialistName)}
              </Text>
              <Text style={styles.currentServingText}>
                {currentServingTicketCode
                  ? `Atendiendo ahora en este consultorio: ${currentServingTicketCode}`
                  : `Fila independiente activa (${appointment.date})`}
              </Text>
            </>
          )}
        </View>

        {/* Detalles clínicos con iconografía Ionicons */}
        <View style={styles.detailsList}>
          <View style={styles.detailRow}>
            <Ionicons name="medical" size={16} color={theme.colors.primary} />
            <Text style={styles.detailPrimary}>
              {appointment.specialtyLabel} — {appointment.specialistName}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.detailSecondary}>{appointment.clinicRoom}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={16} color={theme.colors.primary} />
            <Text style={styles.detailSecondary}>
              {appointment.date} • {appointment.startTime} - {appointment.endTime}
            </Text>
          </View>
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
              <View style={styles.cancelRow}>
                <Ionicons name="close-circle-outline" size={18} color={theme.colors.error} />
                <Text style={styles.cancelButtonText}>Cancelar Cita</Text>
              </View>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  passHeader: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  liveTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.secondary,
  },
  liveTagText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  codeSection: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    alignItems: 'center',
  },
  codeCaption: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize - 1,
    fontWeight: '700',
    opacity: 0.65,
    letterSpacing: 1,
  },
  ticketCode: {
    color: theme.colors.text,
    fontSize: theme.typography.ticketHighlightSize + 4,
    fontWeight: '900',
    letterSpacing: 1,
    marginTop: 2,
  },
  perforationWrapper: {
    height: 22,
    justifyContent: 'center',
    position: 'relative',
  },
  dashedDivider: {
    borderStyle: 'dashed',
    borderTopWidth: 1.5,
    borderColor: theme.colors.primary,
    marginHorizontal: theme.spacing.md,
    opacity: 0.45,
  },
  notch: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  notchLeft: {
    left: -11,
  },
  notchRight: {
    right: -11,
  },
  body: {
    padding: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  queueHighlightBox: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  queueHighlightWaiting: {
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
  },
  queueHighlightServing: {
    backgroundColor: theme.colors.secondary,
  },
  turnsNumber: {
    color: theme.colors.text,
    fontSize: theme.typography.ticketHighlightSize,
    fontWeight: '900',
  },
  turnsLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  currentServingText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '600',
    opacity: 0.85,
    marginTop: theme.spacing.xs,
    textAlign: 'center',
  },
  servingTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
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
  detailsList: {
    gap: theme.spacing.xs + 3,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  detailPrimary: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
    flexShrink: 1,
  },
  detailSecondary: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize - 1,
    opacity: 0.85,
    flexShrink: 1,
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
  cancelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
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
