import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { usePatientHistory } from '../../hooks/useVirtualQueue';
import { theme } from '../../theme/tokens';
import { Appointment } from '../../types';

/**
 * Pantalla de citas activas e historial del paciente.
 * Permite cancelar citas programadas liberando el bloque horario en tiempo real.
 */
export function MyAppointmentsScreen(): React.JSX.Element {
  const { isOffline } = useNetworkStatus();
  const {
    appointments,
    loading,
    cancellingAppointmentId,
    error,
    cancelAppointmentById,
    clearError,
  } = usePatientHistory();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const handleConfirmCancel = async (appointmentId: string): Promise<void> => {
    clearError();
    const ok = await cancelAppointmentById(appointmentId);
    if (ok) {
      setConfirmingId(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Cargando tus citas...</Text>
      </View>
    );
  }

  const renderItem = ({ item }: { item: Appointment }): React.JSX.Element => {
    const canCancel = item.status === 'programada' || item.status === 'en_sala';
    const isCancelling = cancellingAppointmentId === item.id;
    const isConfirming = confirmingId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.ticketCode}>{item.ticketCode}</Text>
            <Text style={styles.dateText}>
              {item.date} • {item.startTime} - {item.endTime}
            </Text>
          </View>
          <StatusBadge status={item.status} />
        </View>

        <Text style={styles.specialistName}>{item.specialistName}</Text>
        <Text style={styles.metaText}>
          {item.specialtyLabel} • {item.clinicRoom}
        </Text>

        {canCancel ? (
          isConfirming ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>
                ¿Seguro que deseas cancelar esta cita y liberar el horario?
              </Text>
              <View style={styles.confirmRow}>
                <Pressable
                  style={styles.keepButton}
                  onPress={() => setConfirmingId(null)}
                  disabled={isCancelling}
                >
                  <Text style={styles.keepText}>Volver</Text>
                </Pressable>
                <Pressable
                  style={styles.confirmCancelButton}
                  onPress={() => {
                    void handleConfirmCancel(item.id);
                  }}
                  disabled={isCancelling || isOffline}
                >
                  {isCancelling ? (
                    <ActivityIndicator size="small" color={theme.colors.surface} />
                  ) : (
                    <Text style={styles.confirmCancelText}>Sí, cancelar</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              style={({ pressed }) => [
                styles.cancelButton,
                (isOffline || isCancelling) && styles.disabled,
                pressed && !isOffline && !isCancelling && styles.pressed,
              ]}
              disabled={isOffline || isCancelling}
              onPress={() => setConfirmingId(item.id)}
            >
              <Text style={styles.cancelButtonText}>Cancelar Cita</Text>
            </Pressable>
          )
        ) : null}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={appointments}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={
          appointments.length === 0 ? styles.emptyContainer : styles.listContent
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Aún no tienes citas registradas</Text>
            <Text style={styles.emptySubtitle}>
              Cuando reserves un horario desde la pestaña Inicio, tus citas aparecerán aquí en tiempo real.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centered: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
  },
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  emptyContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    alignItems: 'center',
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.75,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm + 4,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  ticketCode: {
    color: theme.colors.primary,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
  },
  dateText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
    marginTop: 2,
  },
  specialistName: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize - 1,
    fontWeight: '700',
  },
  metaText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.8,
    marginTop: 2,
  },
  cancelButton: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.error,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: theme.colors.error,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
  },
  confirmBox: {
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
  },
  confirmText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  keepButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  keepText: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  confirmCancelButton: {
    flex: 1,
    backgroundColor: theme.colors.error,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  confirmCancelText: {
    color: theme.colors.surface,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
