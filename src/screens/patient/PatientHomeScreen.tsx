import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBadge } from '../../components/StatusBadge';
import { TimeSlotButton } from '../../components/TimeSlotButton';
import { VirtualTicketCard } from '../../components/VirtualTicketCard';
import { useAuth } from '../../hooks/useAuth';
import { useAvailableSlots } from '../../hooks/useAvailableSlots';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import { useSpecialists } from '../../hooks/useSpecialists';
import { getTodayDateString, useVirtualQueue } from '../../hooks/useVirtualQueue';
import { theme } from '../../theme/tokens';
import { Specialist, SpecialtyCategory, TimeSlot } from '../../types';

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

/**
 * Pantalla principal del paciente: muestra su Ticket Digital en Vivo (si tiene cita hoy)
 * y permite filtrar especialistas y reservar un horario de forma atómica.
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

  const [selectedCategory, setSelectedCategory] = useState<SpecialtyCategory | undefined>(
    undefined
  );
  const {
    specialists,
    loading: loadingSpecialists,
    error: specialistsError,
    reload: reloadSpecialists,
  } = useSpecialists(selectedCategory);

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

  // Limpiar bloque elegido si cambia la fecha o deja de estar disponible en tiempo real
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
        `Cita confirmada (${created.ticketCode}) con ${created.specialistName} el ${created.date} a las ${created.startTime}.`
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
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.greetingRow}>
        <View>
          <Text style={styles.greeting}>Hola, {profile?.fullName ?? 'Paciente'}</Text>
          <Text style={styles.subGreeting}>Tu turno médico sin esperas en sala</Text>
        </View>
        <StatusBadge status={ticketView?.appointment.status ?? 'programada'} />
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
              <Text style={styles.errorText}>{ticketError}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <View style={styles.quickActionCard}>
          <Text style={styles.quickActionTitle}>Sin cita activa para hoy</Text>
          <Text style={styles.quickActionSubtitle}>
            Elige una especialidad y bloque horario disponible para obtener tu ticket digital al instante.
          </Text>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>1. Especialidad</Text>
        <View style={styles.chipRow}>
          <Pressable
            style={[
              styles.filterChip,
              selectedCategory === undefined && styles.filterChipActive,
            ]}
            onPress={() => {
              setSelectedCategory(undefined);
              setBookingSuccessMessage(null);
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategory === undefined && styles.filterChipTextActive,
              ]}
            >
              Todas
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.filterChip,
              selectedCategory === 'dental' && styles.filterChipActive,
            ]}
            onPress={() => {
              setSelectedCategory('dental');
              setBookingSuccessMessage(null);
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategory === 'dental' && styles.filterChipTextActive,
              ]}
            >
              Odontología
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.filterChip,
              selectedCategory === 'medical' && styles.filterChipActive,
            ]}
            onPress={() => {
              setSelectedCategory('medical');
              setBookingSuccessMessage(null);
            }}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedCategory === 'medical' && styles.filterChipTextActive,
              ]}
            >
              Medicina General
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Especialista disponible</Text>
        {loadingSpecialists ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.loadingText}>Cargando especialistas...</Text>
          </View>
        ) : specialistsError ? (
          <View style={styles.errorBox}>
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
        ) : specialists.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No hay especialistas activos en esta categoría por el momento.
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
                <View style={styles.specialistHeader}>
                  <Text style={styles.specialistName}>{specialist.fullName}</Text>
                  <View
                    style={[
                      styles.categoryBadge,
                      specialist.category === 'dental'
                        ? styles.dentalBadge
                        : styles.medicalBadge,
                    ]}
                  >
                    <Text style={styles.categoryBadgeText}>
                      {specialist.category === 'dental' ? 'Odontología' : 'Medicina'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.specialistMeta}>
                  {specialist.specialtyLabel} • {specialist.clinicRoom}
                </Text>
                <Text style={styles.specialistSchedule}>
                  Horario: {specialist.workingHours.startTime} - {specialist.workingHours.endTime} (
                  {specialist.slotDurationMinutes} min)
                </Text>
              </Pressable>
            );
          })
        )}
      </View>

      {selectedSpecialist ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>3. Fecha y bloque horario</Text>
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
              <Text style={styles.errorText}>{bookingError}</Text>
            </View>
          ) : null}

          {bookingSuccessMessage ? (
            <View style={styles.successBox}>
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
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  greeting: {
    color: theme.colors.text,
    fontSize: theme.typography.titleSize - 2,
    fontWeight: '800',
  },
  subGreeting: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.75,
    marginTop: 2,
  },
  section: {
    marginBottom: theme.spacing.lg,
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
  },
  quickActionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '700',
  },
  quickActionSubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    opacity: 0.8,
    marginTop: theme.spacing.xs,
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
  chipRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.pill,
    borderWidth: 1,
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
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.surface,
  },
  specialistCardSelected: {
    borderColor: theme.colors.primary,
  },
  specialistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  specialistName: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize - 1,
    fontWeight: '700',
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
  },
  dentalBadge: {
    backgroundColor: theme.colors.secondary,
  },
  medicalBadge: {
    backgroundColor: theme.colors.primary,
  },
  categoryBadgeText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize - 1,
    fontWeight: '700',
  },
  specialistMeta: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    marginTop: theme.spacing.xs,
  },
  specialistSchedule: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    opacity: 0.7,
    marginTop: 2,
  },
  dateScroll: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm + 4,
  },
  dateChip: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.md,
    borderWidth: 1,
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
  },
  retryButton: {
    marginTop: theme.spacing.sm,
    alignSelf: 'flex-start',
  },
  retryButtonText: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  successBox: {
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  successText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    fontWeight: '700',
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
