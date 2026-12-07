import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StaffQueueCard } from '../../components/StaffQueueCard';
import { useSpecialists } from '../../hooks/useSpecialists';
import { useStaffAgenda } from '../../hooks/useStaffAgenda';
import { getTodayDateString } from '../../hooks/useVirtualQueue';
import { theme } from '../../theme/tokens';

/**
 * Panel operativo para recepción y personal médico (staff):
 * resumen diario, turno En Atención destacado en ámbar y control de fila en tiempo real.
 */
export function StaffQueueScreen(): React.JSX.Element {
  const today = useMemo(() => getTodayDateString(), []);
  const {
    specialists,
    loading: loadingSpecialists,
    error: specialistsError,
    seedDefaults,
  } = useSpecialists();

  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string | null>(null);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (specialists.length === 0) {
      setSelectedSpecialistId(null);
      return;
    }

    const exists = selectedSpecialistId
      ? specialists.some((item) => item.id === selectedSpecialistId)
      : false;

    if (!exists) {
      setSelectedSpecialistId(specialists[0].id);
    }
  }, [specialists, selectedSpecialistId]);

  const {
    appointments,
    loading: loadingAgenda,
    updatingAppointmentId,
    isOffline,
    error: agendaError,
    checkIn,
    callToConsultation,
    finishAttention,
    markAbsent,
    clearError,
  } = useStaffAgenda(selectedSpecialistId, today);

  const summary = useMemo(() => {
    const total = appointments.length;
    const inRoom = appointments.filter((item) => item.status === 'en_sala').length;
    const inAttention = appointments.filter((item) => item.status === 'en_atencion').length;
    const currentServing = appointments.find((item) => item.status === 'en_atencion') ?? null;

    return { total, inRoom, inAttention, currentServing };
  }, [appointments]);

  const handleSeedDemo = async (): Promise<void> => {
    setSeedMessage(null);
    await seedDefaults();
    setSeedMessage('Catálogo de especialistas verificado.');
  };

  const displayError = specialistsError ?? agendaError;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>Agenda y Fila Virtual</Text>
          <Text style={styles.subtitle}>Jornada de hoy: {today}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.seedButton,
            (loadingSpecialists || isOffline) && styles.disabled,
            pressed && !loadingSpecialists && !isOffline && styles.pressed,
          ]}
          disabled={loadingSpecialists || isOffline}
          onPress={() => {
            void handleSeedDemo();
          }}
        >
          <Text style={styles.seedButtonText}>Cargar especialistas demo</Text>
        </Pressable>
      </View>

      {seedMessage ? (
        <View style={styles.infoBanner}>
          <Text style={styles.infoBannerText}>{seedMessage}</Text>
        </View>
      ) : null}

      {displayError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{displayError}</Text>
          {agendaError ? (
            <Pressable onPress={clearError}>
              <Text style={styles.dismissText}>Ocultar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {loadingSpecialists ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Cargando especialistas...</Text>
        </View>
      ) : specialists.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No hay especialistas registrados</Text>
          <Text style={styles.emptySubtitle}>
            Usa el botón "Cargar especialistas demo" en el encabezado para inicializar especialistas de prueba.
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.specialistChips}
          >
            {specialists.map((spec) => {
              const active = spec.id === selectedSpecialistId;
              return (
                <Pressable
                  key={spec.id}
                  style={[styles.specChip, active && styles.specChipActive]}
                  onPress={() => setSelectedSpecialistId(spec.id)}
                >
                  <Text style={[styles.specChipText, active && styles.specChipTextActive]}>
                    {spec.fullName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.summaryRow}>
            <View style={[styles.summaryCard, styles.summaryPrimary]}>
              <Text style={styles.summaryNumber}>{summary.total}</Text>
              <Text style={styles.summaryLabel}>Total citas</Text>
            </View>
            <View style={[styles.summaryCard, styles.summaryAccent]}>
              <Text style={styles.summaryNumberDark}>{summary.inRoom}</Text>
              <Text style={styles.summaryLabelDark}>En sala</Text>
            </View>
            <View style={[styles.summaryCard, styles.summarySecondary]}>
              <Text style={styles.summaryNumber}>{summary.inAttention}</Text>
              <Text style={styles.summaryLabel}>En atención</Text>
            </View>
          </View>

          {summary.currentServing ? (
            <View style={styles.servingHighlightCard}>
              <Text style={styles.servingEyebrow}>TURNO EN ATENCIÓN ACTUAL</Text>
              <View style={styles.servingMainRow}>
                <View style={styles.servingTextGroup}>
                  <Text style={styles.servingCode}>{summary.currentServing.ticketCode}</Text>
                  <Text style={styles.servingPatient}>
                    {summary.currentServing.patientName}
                  </Text>
                  <Text style={styles.servingMeta}>
                    {summary.currentServing.startTime} • {summary.currentServing.clinicRoom}
                  </Text>
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.finishQuickButton,
                    (updatingAppointmentId === summary.currentServing?.id || isOffline) &&
                      styles.disabled,
                    pressed && !isOffline && styles.pressed,
                  ]}
                  disabled={updatingAppointmentId === summary.currentServing.id || isOffline}
                  onPress={() => {
                    if (summary.currentServing) {
                      void finishAttention(summary.currentServing.id);
                    }
                  }}
                >
                  <Text style={styles.finishQuickText}>Finalizar</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Pacientes del día</Text>

          {loadingAgenda ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Sincronizando fila virtual...</Text>
            </View>
          ) : appointments.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Agenda libre para hoy</Text>
              <Text style={styles.emptySubtitle}>
                Las reservas de pacientes aparecerán aquí automáticamente en tiempo real.
              </Text>
            </View>
          ) : (
            appointments.map((appointment) => (
              <StaffQueueCard
                key={appointment.id}
                appointment={appointment}
                updating={updatingAppointmentId === appointment.id}
                disabled={isOffline}
                onCheckIn={(id) => {
                  void checkIn(id);
                }}
                onCallToConsultation={(id) => {
                  void callToConsultation(id);
                }}
                onFinishAttention={(id) => {
                  void finishAttention(id);
                }}
                onMarkAbsent={(id) => {
                  void markAbsent(id);
                }}
              />
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize - 2,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.75,
    marginTop: 2,
  },
  seedButton: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: theme.colors.surface,
  },
  seedButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  infoBanner: {
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    marginBottom: theme.spacing.md,
  },
  infoBannerText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
    flex: 1,
  },
  dismissText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  specialistChips: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  specChip: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  specChipActive: {
    backgroundColor: theme.colors.primary,
  },
  specChipText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  specChipTextActive: {
    color: theme.colors.surface,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  summaryCard: {
    flex: 1,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm + 4,
    alignItems: 'center',
  },
  summaryPrimary: {
    backgroundColor: theme.colors.primary,
  },
  summaryAccent: {
    backgroundColor: theme.colors.accent,
  },
  summarySecondary: {
    backgroundColor: theme.colors.secondary,
  },
  summaryNumber: {
    color: theme.colors.surface,
    fontSize: theme.typography.titleSize,
    fontWeight: '800',
  },
  summaryLabel: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize,
    fontWeight: '600',
  },
  summaryNumberDark: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize,
    fontWeight: '800',
  },
  summaryLabelDark: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '600',
  },
  servingHighlightCard: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  servingEyebrow: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: theme.spacing.xs,
  },
  servingMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  servingTextGroup: {
    flex: 1,
  },
  servingCode: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize + 2,
    fontWeight: '800',
  },
  servingPatient: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
  },
  servingMeta: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
  },
  finishQuickButton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
  },
  finishQuickText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
    marginBottom: theme.spacing.sm + 2,
  },
  loadingCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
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
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
