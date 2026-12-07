import React, { useEffect, useMemo, useState } from 'react';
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
import { TimeSlotButton } from '../../components/TimeSlotButton';
import { VirtualTicketCard } from '../../components/VirtualTicketCard';
import { useAuth } from '../../hooks/useAuth';
import { useAvailableSlots } from '../../hooks/useAvailableSlots';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useSpecialists } from '../../hooks/useSpecialists';
import { getTodayDateString, useVirtualQueue } from '../../hooks/useVirtualQueue';
import { theme } from '../../theme/tokens';
import { CLINIC_SPECIALTIES, Specialist, TimeSlot } from '../../types';

interface DateOption {
  value: string;
  label: string;
}

const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;

function buildUpcomingDates(daysCount: number): DateOption[] {
  const options: DateOption[] = [];
  const base = new Date();

  for (let offset = 0; offset < daysCount; offset += 1) {
    const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    const year = target.getFullYear();
    const month = String(target.getMonth() + 1).padStart(2, '0');
    const day = String(target.getDate()).padStart(2, '0');
    const value = `${year}-${month}-${day}`;

    const label =
      offset === 0
        ? 'Hoy'
        : offset === 1
          ? 'Mañana'
          : `${WEEKDAY_SHORT[target.getDay()]} ${day}/${month}`;

    options.push({ value, label });
  }

  return options;
}

function extractDoctorInitials(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Dr\.|Dra\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (cleaned.length === 0) {
    return 'CG';
  }
  if (cleaned.length === 1) {
    return cleaned[0].slice(0, 2).toUpperCase();
  }
  return `${cleaned[0][0]}${cleaned[1][0]}`.toUpperCase();
}

/**
 * Pantalla principal del paciente: Ticket Digital en Vivo independiente por especialista,
 * filtros para las 6 especialidades médicas y reserva atómica de horarios.
 */
export function PatientHomeScreen(): React.JSX.Element {
  const { profile } = useAuth();
  const { isOffline } = useNetworkStatus();
  const today = useMemo(() => getTodayDateString(), []);
  const dateOptions = useMemo(() => buildUpcomingDates(7), []);

  const {
    ticketView,
    loading: loadingTicket,
    cancelling,
    error: ticketError,
    cancelActiveAppointment,
    clearError: clearTicketError,
  } = useVirtualQueue(today);

  const [selectedSpecialty, setSelectedSpecialty] = useState<string | undefined>(undefined);
  const {
    specialists,
    loading: loadingSpecialists,
    error: specialistsError,
    reload: reloadSpecialists,
  } = useSpecialists(selectedSpecialty);

  const [selectedSpecialist, setSelectedSpecialist] = useState<Specialist | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [bookingSuccessMessage, setBookingSuccessMessage] = useState<string | null>(null);
  const [confirmingCancelTicket, setConfirmingCancelTicket] = useState<boolean>(false);

  const {
    slots,
    loading: loadingSlots,
    booking,
    error: bookingError,
    reserveSlot,
    clearError: clearBookingError,
  } = useAvailableSlots(selectedSpecialist, selectedDate);

  // Seleccionar automáticamente el primer especialista disponible al cambiar el filtro
  useEffect(() => {
    if (specialists.length === 0) {
      setSelectedSpecialist(null);
      setSelectedSlot(null);
      return;
    }

    const stillExists = selectedSpecialist
      ? specialists.some((item) => item.id === selectedSpecialist.id)
      : false;

    if (!stillExists) {
      setSelectedSpecialist(specialists[0]);
      setSelectedSlot(null);
    }
  }, [specialists, selectedSpecialist]);

  // Limpiar bloque elegido si deja de estar disponible en tiempo real
  useEffect(() => {
    if (!selectedSlot) {
      return;
    }
    const updatedSlot = slots.find((item) => item.startTime === selectedSlot.startTime);
    if (!updatedSlot || !updatedSlot.isAvailable) {
      setSelectedSlot(null);
    }
  }, [slots, selectedSlot]);

  const handleReserve = async (): Promise<void> => {
    if (!profile || !selectedSpecialist || !selectedSlot) {
      return;
    }

    setBookingSuccessMessage(null);
    clearBookingError();

    const created = await reserveSlot({
      patientId: profile.uid,
      patientName: profile.fullName,
      specialistId: selectedSpecialist.id,
      specialistName: selectedSpecialist.fullName,
      specialtyLabel: selectedSpecialist.specialtyLabel,
      clinicRoom: selectedSpecialist.clinicRoom,
      date: selectedDate,
      startTime: selectedSlot.startTime,
      endTime: selectedSlot.endTime,
    });

    if (created) {
      setSelectedSlot(null);
      setBookingSuccessMessage(
        `Cita confirmada (${created.ticketCode}) en ${created.specialtyLabel} con ${created.specialistName} el ${created.date} a las ${created.startTime}.`
      );
    } else {
      setSelectedSlot(null);
    }
  };

  const handleConfirmCancelTicket = async (): Promise<void> => {
    clearTicketError();
    const cancelled = await cancelActiveAppointment();
    if (cancelled) {
      setConfirmingCancelTicket(false);
    }
  };

  return (
    <ScreenContainer maxWidth={500}>
      <View style={styles.topHeaderCard}>
        <ClinicaGoLogo size="sm" />
        <View style={styles.greetingBlock}>
          <Text style={styles.greeting}>Hola, {profile?.fullName ?? 'Paciente'}</Text>
          <Text style={styles.subGreeting}>
            Reserva por especialidad y sigue tu turno en tiempo real
          </Text>
        </View>
      </View>

      {loadingTicket ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Sincronizando tu ticket digital...</Text>
        </View>
      ) : ticketView ? (
        <View style={styles.section}>
          <VirtualTicketCard
            ticketView={ticketView}
            onCancel={() => setConfirmingCancelTicket(true)}
            cancelling={cancelling}
            disabled={isOffline}
          />
          {confirmingCancelTicket ? (
            <View style={styles.confirmBox}>
              <Text style={styles.confirmText}>
                ¿Confirmas cancelar tu cita {ticketView.appointment.ticketCode} y liberar el horario?
              </Text>
              <View style={styles.confirmActions}>
                <Pressable
                  style={styles.confirmKeepButton}
                  onPress={() => setConfirmingCancelTicket(false)}
                  disabled={cancelling}
                >
                  <Text style={styles.confirmKeepText}>Mantener cita</Text>
                </Pressable>
                <Pressable
                  style={styles.confirmDangerButton}
                  onPress={() => {
                    void handleConfirmCancelTicket();
                  }}
                  disabled={cancelling}
                >
                  <Text style={styles.confirmDangerText}>Sí, cancelar</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
          {ticketError ? (
            <View style={styles.errorBox}>
              <Ionicons name="close-circle" size={18} color={theme.colors.error} />
              <Text style={styles.errorText}>{ticketError}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.quickActionCard}>
          <View style={styles.quickActionHeader}>
            <Ionicons name="medkit" size={20} color={theme.colors.primary} />
            <Text style={styles.quickActionTitle}>Sin cita activa para hoy</Text>
          </View>
          <Text style={styles.quickActionSubtitle}>
            Selecciona una especialidad médica y bloque disponible para obtener tu pase digital al instante.
          </Text>
        </View>
      )}

      {/* Filtros horizontales tipo píldora para las 6 especialidades */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Especialidad médica</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          <Pressable
            style={[
              styles.filterChip,
              selectedSpecialty === undefined && styles.filterChipActive,
            ]}
            onPress={() => {
              setSelectedSpecialty(undefined);
              setBookingSuccessMessage(null);
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedSpecialty === undefined && styles.filterChipTextActive,
              ]}
            >
              Todas
            </Text>
          </Pressable>

          {CLINIC_SPECIALTIES.map((specialty) => {
            const active = selectedSpecialty === specialty;
            return (
              <Pressable
                key={specialty}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => {
                  setSelectedSpecialty(specialty);
                  setBookingSuccessMessage(null);
                }}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {specialty}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Tarjetas ejecutivas de especialistas */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Especialista disponible</Text>
        {loadingSpecialists ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Cargando especialistas...</Text>
          </View>
        ) : specialistsError ? (
          <View style={styles.errorBox}>
            <Ionicons name="close-circle" size={18} color={theme.colors.error} />
            <View style={styles.flex}>
              <Text style={styles.errorText}>{specialistsError}</Text>
              <Pressable
                style={styles.retryButton}
                onPress={() => {
                  void reloadSpecialists();
                }}
              >
                <Text style={styles.retryButtonText}>Reintentar</Text>
              </Pressable>
            </View>
          </View>
        ) : specialists.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No hay especialistas activos en esta especialidad. Un usuario de recepción puede cargar el catálogo demo desde el Panel Clínico.
            </Text>
          </View>
        ) : (
          specialists.map((specialist) => {
            const isSelected = selectedSpecialist?.id === specialist.id;
            return (
              <Pressable
                key={specialist.id}
                style={[styles.specialistCard, isSelected && styles.specialistCardSelected]}
                onPress={() => {
                  setSelectedSpecialist(specialist);
                  setSelectedSlot(null);
                  setBookingSuccessMessage(null);
                  clearBookingError();
                }}
              >
                <View style={styles.specialistRow}>
                  <View
                    style={[
                      styles.avatarCircle,
                      isSelected && styles.avatarCircleSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarInitials,
                        isSelected && styles.avatarInitialsSelected,
                      ]}
                    >
                      {extractDoctorInitials(specialist.fullName)}
                    </Text>
                  </View>

                  <View style={styles.specialistContent}>
                    <View style={styles.specialistHeader}>
                      <Text style={styles.specialistName}>{specialist.fullName}</Text>
                      <View style={styles.categoryBadge}>
                        <Ionicons name="medical" size={11} color={theme.colors.surface} />
                        <Text style={styles.categoryBadgeText}>{specialist.specialtyLabel}</Text>
                      </View>
                    </View>

                    <View style={styles.metaLine}>
                      <Ionicons name="location-outline" size={14} color={theme.colors.primary} />
                      <Text style={styles.specialistMeta}>{specialist.clinicRoom}</Text>
                    </View>

                    <View style={styles.metaLine}>
                      <Ionicons name="time-outline" size={14} color={theme.colors.primary} />
                      <Text style={styles.specialistSchedule}>
                        {specialist.workingHours.startTime} - {specialist.workingHours.endTime} •{' '}
                        {specialist.slotDurationMinutes} min
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </View>

      {/* Fecha y cuadrícula de horarios */}
      {selectedSpecialist ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Fecha y horario de consulta</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dateScroll}
          >
            {dateOptions.map((option) => {
              const active = selectedDate === option.value;
              return (
                <Pressable
                  key={option.value}
                  style={[styles.dateChip, active && styles.dateChipActive]}
                  onPress={() => {
                    setSelectedDate(option.value);
                    setSelectedSlot(null);
                    setBookingSuccessMessage(null);
                    clearBookingError();
                  }}
                >
                  <Text style={[styles.dateChipText, active && styles.dateChipTextActive]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {loadingSlots ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Consultando bloques disponibles...</Text>
            </View>
          ) : slots.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Este especialista no tiene jornada programada para la fecha elegida.
              </Text>
            </View>
          ) : (
            <View style={styles.slotsGrid}>
              {slots.map((slot) => (
                <TimeSlotButton
                  key={slot.startTime}
                  slot={slot}
                  selected={selectedSlot?.startTime === slot.startTime}
                  disabled={isOffline || booking}
                  onPress={(picked) => {
                    setSelectedSlot(picked);
                    setBookingSuccessMessage(null);
                    clearBookingError();
                  }}
                />
              ))}
            </View>
          )}

          {bookingError ? (
            <View style={styles.errorBox}>
              <Ionicons name="close-circle" size={18} color={theme.colors.error} />
              <Text style={styles.errorText}>{bookingError}</Text>
            </View>
          ) : null}

          {bookingSuccessMessage ? (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={20} color={theme.colors.surface} />
              <Text style={styles.successText}>{bookingSuccessMessage}</Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [
              styles.reserveButton,
              (isOffline || !selectedSlot || booking) && styles.reserveButtonDisabled,
              pressed && !isOffline && Boolean(selectedSlot) && !booking && styles.pressed,
            ]}
            disabled={isOffline || !selectedSlot || booking}
            onPress={() => {
              void handleReserve();
            }}
          >
            {booking ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <Text style={styles.reserveButtonText}>
                {selectedSlot
                  ? `Reservar Cita (${selectedSlot.startTime})`
                  : 'Selecciona un horario disponible'}
              </Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topHeaderCard: {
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
  greetingBlock: {
    marginTop: theme.spacing.sm + 2,
  },
  greeting: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize + 2,
    fontWeight: '800',
  },
  subGreeting: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.72,
    marginTop: 2,
  },
  section: {
    marginBottom: theme.spacing.lg,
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
    marginBottom: theme.spacing.md,
  },
  loadingText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
  },
  quickActionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    marginBottom: theme.spacing.lg,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  quickActionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  quickActionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize - 1,
    fontWeight: '700',
  },
  quickActionSubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize - 1,
    opacity: 0.78,
    marginTop: theme.spacing.xs + 2,
  },
  confirmBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  confirmText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '600',
    marginBottom: theme.spacing.sm,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  confirmKeepButton: {
    flex: 1,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  confirmKeepText: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  confirmDangerButton: {
    flex: 1,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.error,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
  },
  confirmDangerText: {
    color: theme.colors.surface,
    fontWeight: '700',
  },
  chipScroll: {
    gap: theme.spacing.sm,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.pill,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
  },
  filterChipText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: theme.colors.surface,
  },
  specialistCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm + 2,
    borderWidth: 1.5,
    borderColor: theme.colors.webBackdrop,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  specialistCardSelected: {
    borderColor: theme.colors.primary,
    borderWidth: 2,
  },
  specialistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.webBackdrop,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircleSelected: {
    backgroundColor: theme.colors.primary,
  },
  avatarInitials: {
    color: theme.colors.primary,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '800',
  },
  avatarInitialsSelected: {
    color: theme.colors.surface,
  },
  specialistContent: {
    flex: 1,
  },
  specialistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.xs,
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  specialistName: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '800',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 3,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.secondary,
  },
  categoryBadgeText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize - 2,
    fontWeight: '700',
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  specialistMeta: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
  },
  specialistSchedule: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    opacity: 0.72,
  },
  dateScroll: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm + 4,
  },
  dateChip: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  dateChipActive: {
    backgroundColor: theme.colors.primary,
  },
  dateChipText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  dateChipTextActive: {
    color: theme.colors.surface,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  emptyText: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.8,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.error,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  errorText: {
    color: theme.colors.error,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '600',
    flex: 1,
  },
  retryButton: {
    marginTop: theme.spacing.xs,
    alignSelf: 'flex-start',
  },
  retryButtonText: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  successText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
    flex: 1,
  },
  reserveButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  reserveButtonDisabled: {
    opacity: 0.5,
  },
  reserveButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
