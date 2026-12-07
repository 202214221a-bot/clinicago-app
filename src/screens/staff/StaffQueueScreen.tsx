import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ClinicaGoLogo } from '../../components/ClinicaGoLogo';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StaffQueueCard } from '../../components/StaffQueueCard';
import { useSpecialists } from '../../hooks/useSpecialists';
import { useStaffAgenda } from '../../hooks/useStaffAgenda';
import { getTodayDateString } from '../../hooks/useVirtualQueue';
import { theme } from '../../theme/tokens';

/**
 * Panel clínico ejecutivo para recepción y personal médico (staff):
 * logotipo corporativo, filtro horizontal ("Todos los Consultorios" + 6 especialidades),
 * tarjetas KPI superiores, turno(s) En Atención destacados en ámbar y cola en tiempo real.
 */
export function StaffQueueScreen(): React.JSX.Element {
  const today = useMemo(() => getTodayDateString(), []);
  const {
    specialists,
    loading: loadingSpecialists,
    error: specialistsError,
    syncSpecialists,
  } = useSpecialists();

  // null representa "Todos los Consultorios" para vista general de recepción
  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string | null>(null);
  const [seedMessage, setSeedMessage] = useState<string | null>(null);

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
    const activeServingList = appointments.filter((item) => item.status === 'en_atencion');

    return {
      total,
      inRoom,
      inAttention: activeServingList.length,
      activeServingList,
    };
  }, [appointments]);

  const handleSyncDemo = async (): Promise<void> => {
    setSeedMessage(null);
    const result = await syncSpecialists();
    if (result) {
      setSeedMessage(
        `Catálogo multiespecialidad sincronizado (${result.totalDemoCount} especialidades activas: ${result.createdCount} nuevas, ${result.updatedCount} actualizadas).`
      );
    }
  };

  const displayError = specialistsError ?? agendaError;

  return (
    <ScreenContainer maxWidth={960}>
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <ClinicaGoLogo size="sm" showSubtitle />

          <Pressable
            style={({ pressed }) => [
              styles.seedButton,
              (loadingSpecialists || isOffline) && styles.disabled,
              pressed && !loadingSpecialists && !isOffline && styles.pressed,
            ]}
            disabled={loadingSpecialists || isOffline}
            onPress={() => {
              void handleSyncDemo();
            }}
          >
            <Ionicons name="medkit" size={14} color={theme.colors.primary} />
            <Text style={styles.seedButtonText}>Cargar especialistas demo</Text>
          </Pressable>
        </View>

        <View style={styles.headerDateRow}>
          <Ionicons name="calendar" size={15} color={theme.colors.primary} />
          <Text style={styles.subtitle}>Panel de Control Clínico • Jornada: {today}</Text>
        </View>
      </View>

      {seedMessage ? (
        <View style={styles.infoBanner}>
          <Ionicons name="checkmark-circle" size={18} color={theme.colors.surface} />
          <Text style={styles.infoBannerText}>{seedMessage}</Text>
        </View>
      ) : null}

      {displayError ? (
        <View style={styles.errorBox}>
          <Ionicons name="close-circle" size={18} color={theme.colors.error} />
          <Text style={styles.errorText}>{displayError}</Text>
          {agendaError ? (
            <Pressable onPress={clearError}>
              <Text style={styles.dismissText}>Ocultar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Selector horizontal de filtros arriba de la cola */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.specialistChips}
      >
        <Pressable
          style={[styles.specChip, selectedSpecialistId === null && styles.specChipActive]}
          onPress={() => setSelectedSpecialistId(null)}
        >
          <Ionicons
            name="people"
            size={15}
            color={selectedSpecialistId === null ? theme.colors.surface : theme.colors.primary}
          />
          <Text
            style={[
              styles.specChipText,
              selectedSpecialistId === null && styles.specChipTextActive,
            ]}
          >
            Todos los Consultorios
          </Text>
        </Pressable>

        {specialists.map((spec) => {
          const active = spec.id === selectedSpecialistId;
          return (
            <Pressable
              key={spec.id}
              style={[styles.specChip, active && styles.specChipActive]}
              onPress={() => setSelectedSpecialistId(spec.id)}
            >
              <Ionicons
                name="medical"
                size={14}
                color={active ? theme.colors.surface : theme.colors.primary}
              />
              <Text style={[styles.specChipText, active && styles.specChipTextActive]}>
                {spec.specialtyLabel} • {spec.fullName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Tarjetas KPI superiores */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, styles.summaryPrimary]}>
          <Ionicons name="people" size={20} color={theme.colors.surface} />
          <Text style={styles.summaryNumber}>{summary.total}</Text>
          <Text style={styles.summaryLabel}>Total Hoy</Text>
        </View>

        <View style={[styles.summaryCard, styles.summaryAccent]}>
          <Ionicons name="time-outline" size={20} color={theme.colors.text} />
          <Text style={styles.summaryNumberDark}>{summary.inRoom}</Text>
          <Text style={styles.summaryLabelDark}>En Sala</Text>
        </View>

        <View style={[styles.summaryCard, styles.summarySecondary]}>
          <Ionicons name="medkit" size={20} color={theme.colors.surface} />
          <Text style={styles.summaryNumber}>{summary.inAttention}</Text>
          <Text style={styles.summaryLabel}>En Atención</Text>
        </View>
      </View>

      {/* Tarjeta(s) destacadas en ámbar para turnos actualmente En Atención */}
      {summary.activeServingList.map((serving) => (
        <View key={serving.id} style={styles.servingHighlightCard}>
          <View style={styles.servingTopBadgeRow}>
            <Ionicons name="megaphone" size={16} color={theme.colors.text} />
            <Text style={styles.servingEyebrow}>TURNO EN ATENCIÓN ACTUAL</Text>
          </View>
          <View style={styles.servingMainRow}>
            <View style={styles.servingTextGroup}>
              <Text style={styles.servingCode}>{serving.ticketCode}</Text>
              <Text style={styles.servingPatient}>{serving.patientName}</Text>
              <Text style={styles.servingMeta}>
                {serving.specialtyLabel} • {serving.specialistName} ({serving.clinicRoom})
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.finishQuickButton,
                (updatingAppointmentId === serving.id || isOffline) && styles.disabled,
                pressed && !isOffline && styles.pressed,
              ]}
              disabled={updatingAppointmentId === serving.id || isOffline}
              onPress={() => {
                void finishAttention(serving.id);
              }}
            >
              <Ionicons name="checkmark-circle" size={16} color={theme.colors.surface} />
              <Text style={styles.finishQuickText}>Finalizar</Text>
            </Pressable>
          </View>
        </View>
      ))}

      <Text style={styles.sectionTitle}>
        {selectedSpecialistId ? 'Cola del consultorio seleccionado' : 'Cola general de hoy'}
      </Text>

      {loadingAgenda || loadingSpecialists ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Sincronizando fila virtual...</Text>
        </View>
      ) : appointments.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="calendar-outline" size={36} color={theme.colors.primary} />
          <Text style={styles.emptyTitle}>Sin citas registradas en esta vista</Text>
          <Text style={styles.emptySubtitle}>
            {specialists.length === 0
              ? 'Usa "Cargar especialistas demo" arriba para poblar las 6 especialidades clínicas.'
              : 'Las reservas de pacientes aparecerán aquí automáticamente en tiempo real.'}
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  headerDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: theme.spacing.sm,
  },
  subtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.78,
    fontWeight: '600',
  },
  seedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.pill,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 3,
    backgroundColor: theme.colors.surface,
  },
  seedButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm + 4,
    marginBottom: theme.spacing.md,
  },
  infoBannerText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
    flex: 1,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.pill,
    borderWidth: 1.5,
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
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    alignItems: 'center',
    gap: 2,
  },
  summaryPrimary: {
    backgroundColor: theme.colors.primary,
  },
  summaryAccent: {
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
  },
  summarySecondary: {
    backgroundColor: theme.colors.secondary,
  },
  summaryNumber: {
    color: theme.colors.surface,
    fontSize: theme.typography.titleSize + 2,
    fontWeight: '800',
  },
  summaryLabel: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  summaryNumberDark: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize + 2,
    fontWeight: '800',
  },
  summaryLabelDark: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  servingHighlightCard: {
    backgroundColor: theme.colors.accentSoft,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  servingTopBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: theme.spacing.xs,
  },
  servingEyebrow: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '800',
    letterSpacing: 0.6,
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
    fontWeight: '900',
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
    opacity: 0.85,
  },
  finishQuickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
  },
  finishQuickText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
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
    gap: theme.spacing.xs + 2,
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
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
