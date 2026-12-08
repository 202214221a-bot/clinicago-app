import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppIcon } from '../../components/AppIcon';
import { ClinicaGoLogo } from '../../components/ClinicaGoLogo';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StaffQueueCard } from '../../components/StaffQueueCard';
import { WaitingRoomTVModal } from '../../components/WaitingRoomTVModal';
import { exportDailyAppointmentsCsv } from '../../utils/exportDailyReport';
import { useAuth } from '../../hooks/useAuth';
import { useSpecialists } from '../../hooks/useSpecialists';
import { useStaffAgenda } from '../../hooks/useStaffAgenda';
import { getTodayDateString } from '../../hooks/useVirtualQueue';
import { bookWalkInAppointment } from '../../services/appointmentService';
import { getAllUsers, updateUserRole } from '../../services/authService';
import { theme } from '../../theme/tokens';
import {
  ACTIVE_APPOINTMENT_STATUSES,
  CLINIC_SPECIALTIES,
  Specialist,
  UserProfile,
  UserRole,
} from '../../types';

const WEEK_DAYS = [
  { value: 1, label: 'Lun' },
  { value: 2, label: 'Mar' },
  { value: 3, label: 'Mié' },
  { value: 4, label: 'Jue' },
  { value: 5, label: 'Vie' },
  { value: 6, label: 'Sáb' },
  { value: 0, label: 'Dom' },
] as const;

const DURATION_OPTIONS = [15, 20, 30, 45, 60] as const;

type StatusFilter = 'all' | 'en_sala' | 'en_atencion';
type AdminTab = 'doctors' | 'users';

interface TimeSlotOption {
  startTime: string;
  endTime: string;
}

function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function formatMinutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function generateAvailableSlotsForToday(
  specialist: Specialist,
  bookedStartTimes: Set<string>
): TimeSlotOption[] {
  const startMins = parseTimeToMinutes(specialist.workingHours.startTime);
  const endMins = parseTimeToMinutes(specialist.workingHours.endTime);
  const step = specialist.slotDurationMinutes > 0 ? specialist.slotDurationMinutes : 30;
  const slots: TimeSlotOption[] = [];

  for (let current = startMins; current + step <= endMins; current += step) {
    const startTime = formatMinutesToTime(current);
    if (!bookedStartTimes.has(startTime)) {
      slots.push({
        startTime,
        endTime: formatMinutesToTime(current + step),
      });
    }
  }
  return slots;
}

export function StaffQueueScreen(): React.JSX.Element {
  const today = useMemo(() => getTodayDateString(), []);
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const {
    specialists,
    loading: loadingSpecialists,
    error: specialistsError,
    syncSpecialists,
    addSpecialist,
    setSpecialistStatus,
    removeSpecialist,
  } = useSpecialists(undefined, { includeInactive: true });

  const [selectedSpecialistId, setSelectedSpecialistId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [showManager, setShowManager] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('doctors');

  // Formulario Turno Presencial (Walk-in) para Staff y Admin
  const [showWalkInForm, setShowWalkInForm] = useState<boolean>(false);
  const [showTVDisplay, setShowTVDisplay] = useState<boolean>(false);
  const [walkInPatientName, setWalkInPatientName] = useState<string>('');
  const [walkInSpecialistId, setWalkInSpecialistId] = useState<string>('');
  const [walkInStartTime, setWalkInStartTime] = useState<string>('');
  const [walkInArrivedInRoom, setWalkInArrivedInRoom] = useState<boolean>(true);
  const [submittingWalkIn, setSubmittingWalkIn] = useState<boolean>(false);
  const [walkInError, setWalkInError] = useState<string | null>(null);

  // Formulario nuevo médico (solo admin)
  const [doctorName, setDoctorName] = useState<string>('');
  const [specialtyLabel, setSpecialtyLabel] = useState<string>('Medicina General');
  const [clinicRoom, setClinicRoom] = useState<string>('Consultorio 101');
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('17:00');
  const [slotDuration, setSlotDuration] = useState<number>(30);
  const [activeDays, setActiveDays] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Gestión de usuarios y roles (solo admin)
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState<string>('');
  const [loadingUsers, setLoadingUsers] = useState<boolean>(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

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

  // Agenda completa del día para calcular horarios disponibles reales en Walk-ins
  const { appointments: allTodayAppointments } = useStaffAgenda(null, today);

  const loadRegisteredUsers = useCallback(async (): Promise<void> => {
    if (!isAdmin) return;
    setLoadingUsers(true);
    try {
      const list = await getAllUsers();
      setUsersList(list);
    } catch {
      setBannerMessage('No fue posible cargar la lista de usuarios registrados.');
    } finally {
      setLoadingUsers(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && showManager && adminTab === 'users') {
      void loadRegisteredUsers();
    }
  }, [isAdmin, showManager, adminTab, loadRegisteredUsers]);

  const activeSpecialists = useMemo(
    () => specialists.filter((item) => item.isActive),
    [specialists]
  );

  // Sincroniza especialista por defecto en el formulario Walk-in
  useEffect(() => {
    if (activeSpecialists.length === 0) return;
    if (selectedSpecialistId && activeSpecialists.some((s) => s.id === selectedSpecialistId)) {
      setWalkInSpecialistId(selectedSpecialistId);
      return;
    }
    if (!walkInSpecialistId || !activeSpecialists.some((s) => s.id === walkInSpecialistId)) {
      setWalkInSpecialistId(activeSpecialists[0].id);
    }
  }, [activeSpecialists, selectedSpecialistId, walkInSpecialistId]);

  const selectedWalkInSpecialist = useMemo(
    () => activeSpecialists.find((s) => s.id === walkInSpecialistId) ?? null,
    [activeSpecialists, walkInSpecialistId]
  );

  const walkInAvailableSlots = useMemo(() => {
    if (!selectedWalkInSpecialist) return [];
    const bookedSet = new Set(
      allTodayAppointments
        .filter(
          (app) =>
            app.specialistId === selectedWalkInSpecialist.id &&
            ACTIVE_APPOINTMENT_STATUSES.includes(app.status)
        )
        .map((app) => app.startTime)
    );
    return generateAvailableSlotsForToday(selectedWalkInSpecialist, bookedSet);
  }, [selectedWalkInSpecialist, allTodayAppointments]);

  // Selecciona automáticamente el primer bloque disponible cuando cambia el médico o se ocupa un turno
  useEffect(() => {
    if (walkInAvailableSlots.length === 0) {
      setWalkInStartTime('');
      return;
    }
    if (!walkInAvailableSlots.some((slot) => slot.startTime === walkInStartTime)) {
      setWalkInStartTime(walkInAvailableSlots[0].startTime);
    }
  }, [walkInAvailableSlots, walkInStartTime]);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return usersList;
    return usersList.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [usersList, userSearchQuery]);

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

  const filteredAppointments = useMemo(() => {
    return appointments.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (searchQuery.trim().length > 0) {
        const q = searchQuery.trim().toLowerCase();
        const matchesName = item.patientName.toLowerCase().includes(q);
        const matchesTicket = item.ticketCode.toLowerCase().includes(q);
        const matchesDoctor = item.specialistName.toLowerCase().includes(q);
        return matchesName || matchesTicket || matchesDoctor;
      }
      return true;
    });
  }, [appointments, statusFilter, searchQuery]);

  const toggleDay = (dayValue: number): void => {
    setActiveDays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b)
    );
  };

  const handleCreateWalkIn = async (): Promise<void> => {
    setWalkInError(null);
    setBannerMessage(null);

    if (!selectedWalkInSpecialist) {
      setWalkInError('Selecciona un especialista activo.');
      return;
    }
    if (!walkInPatientName.trim()) {
      setWalkInError('Ingresa el nombre completo del paciente presencial.');
      return;
    }
    const chosenSlot = walkInAvailableSlots.find((s) => s.startTime === walkInStartTime);
    if (!chosenSlot) {
      setWalkInError('Selecciona un horario disponible para el turno presencial.');
      return;
    }

    setSubmittingWalkIn(true);
    try {
      const created = await bookWalkInAppointment({
        patientName: walkInPatientName.trim(),
        specialistId: selectedWalkInSpecialist.id,
        specialistName: selectedWalkInSpecialist.fullName,
        specialtyLabel: selectedWalkInSpecialist.specialtyLabel,
        clinicRoom: selectedWalkInSpecialist.clinicRoom,
        date: today,
        startTime: chosenSlot.startTime,
        endTime: chosenSlot.endTime,
        arrivedInRoom: walkInArrivedInRoom,
      });

      setBannerMessage(
        `Turno presencial ${created.ticketCode} emitido para ${created.patientName} (${created.startTime} • ${created.specialistName}).`
      );
      setWalkInPatientName('');
      setShowWalkInForm(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'No fue posible registrar el turno presencial.';
      setWalkInError(message);
    } finally {
      setSubmittingWalkIn(false);
    }
  };

  const handleCreateDoctor = async (): Promise<void> => {
    if (!isAdmin) return;
    setBannerMessage(null);
    const created = await addSpecialist({
      fullName: doctorName,
      specialtyLabel,
      clinicRoom,
      slotDurationMinutes: slotDuration,
      startTime,
      endTime,
      activeDays,
    });

    if (created) {
      setBannerMessage(`Especialista "${doctorName.trim()}" registrado correctamente.`);
      setDoctorName('');
    }
  };

  const handleSyncDemo = async (): Promise<void> => {
    if (!isAdmin) return;
    setBannerMessage(null);
    const result = await syncSpecialists();
    if (result) {
      setBannerMessage(
        `Catálogo demo cargado (${result.totalDemoCount} especialidades: ${result.createdCount} nuevas, ${result.updatedCount} actualizadas).`
      );
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean): Promise<void> => {
    if (!isAdmin) return;
    setBannerMessage(null);
    const ok = await setSpecialistStatus(id, !currentActive);
    if (ok) {
      setBannerMessage(
        !currentActive
          ? 'Especialista activado y visible para reservas.'
          : 'Especialista pausado temporalmente.'
      );
    }
  };

  const handleDeleteDoctor = async (id: string, name: string): Promise<void> => {
    if (!isAdmin) return;
    setBannerMessage(null);
    const ok = await removeSpecialist(id);
    if (ok) {
      if (selectedSpecialistId === id) {
        setSelectedSpecialistId(null);
      }
      setConfirmDeleteId(null);
      setBannerMessage(`Especialista "${name}" eliminado del catálogo.`);
    }
  };

  const handleRoleChange = async (targetUser: UserProfile, nextRole: UserRole): Promise<void> => {
    if (!isAdmin || targetUser.role === nextRole) return;
    setUpdatingUserId(targetUser.uid);
    setBannerMessage(null);
    try {
      await updateUserRole(targetUser.uid, nextRole);
      setUsersList((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, role: nextRole } : u))
      );
      const roleLabel =
        nextRole === 'patient' ? 'Paciente' : nextRole === 'staff' ? 'Recepción / Médico' : 'Admin';
      setBannerMessage(`Rol de ${targetUser.fullName} actualizado a "${roleLabel}".`);
    } catch {
      setBannerMessage('No fue posible actualizar el rol del usuario.');
    } finally {
      setUpdatingUserId(null);
    }
  };

  const displayError = specialistsError ?? agendaError;

  return (
    <ScreenContainer maxWidth={1020}>
      {/* Cabecera Ejecutiva */}
      <View style={styles.headerCard}>
        <View style={styles.headerTopRow}>
          <ClinicaGoLogo size="sm" showSubtitle />

          <View style={styles.headerActions}>
            <View style={styles.liveBadge}>
              <View style={[styles.liveDot, isOffline && styles.offlineDot]} />
              <Text style={styles.liveBadgeText}>
                {isOffline ? 'Sin conexión' : isAdmin ? 'Admin en vivo' : 'Recepción en vivo'}
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.walkInButton,
                showWalkInForm && styles.walkInButtonActive,
                (activeSpecialists.length === 0 || isOffline) && styles.disabled,
                pressed && !isOffline && styles.pressed,
              ]}
              disabled={activeSpecialists.length === 0 || isOffline}
              onPress={() => {
                setWalkInError(null);
                setShowWalkInForm((prev) => !prev);
              }}
            >
              <AppIcon
                name={showWalkInForm ? 'close' : 'add-circle'}
                size={16}
                color={theme.colors.surface}
              />
              <Text style={styles.walkInButtonText}>
                {showWalkInForm ? 'Cerrar Mostrador' : 'Turno Presencial'}
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.tvLaunchButton,
                pressed && styles.pressed,
              ]}
              onPress={() => setShowTVDisplay(true)}
            >
              <AppIcon name="tv" size={16} color={theme.colors.surface} />
              <Text style={styles.tvLaunchButtonText}>Pantalla TV</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.exportCsvButton,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                const { exportedCount } = exportDailyAppointmentsCsv(
                  allTodayAppointments,
                  today
                );
                Alert.alert(
                  'Cierre de Jornada',
                  `Reporte descargado (${exportedCount} registros del ${today}).`
                );
              }}
            >
              <AppIcon name="download" size={16} color={theme.colors.primary} />
              <Text style={styles.exportCsvButtonText}>Cierre CSV</Text>
            </Pressable>

            {isAdmin ? (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.manageButton,
                    showManager && styles.manageButtonActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setShowManager((prev) => !prev)}
                >
                  <AppIcon
                    name={showManager ? 'close' : 'doctor-plus'}
                    size={16}
                    color={showManager ? theme.colors.surface : theme.colors.primary}
                  />
                  <Text
                    style={[
                      styles.manageButtonText,
                      showManager && styles.manageButtonTextActive,
                    ]}
                  >
                    {showManager ? 'Cerrar Admin' : `Administrar (${specialists.length})`}
                  </Text>
                </Pressable>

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
                  <AppIcon name="sparkles" size={15} color={theme.colors.primary} />
                  <Text style={styles.seedButtonText}>Cargar demo</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.headerDateRow}>
          <AppIcon name="calendar" size={15} color={theme.colors.primary} />
          <Text style={styles.subtitle}>
            Panel de Control Clínico • Jornada: {today} • Perfil:{' '}
            {isAdmin ? 'Administrador' : 'Personal Clínico'}
          </Text>
        </View>
      </View>

      {/* Panel Rápido de Registro Presencial en Mostrador (Walk-ins) */}
      {showWalkInForm ? (
        <View style={styles.walkInCard}>
          <View style={styles.managerHeader}>
            <View style={styles.walkInIconCircle}>
              <AppIcon name="ticket" size={20} color={theme.colors.surface} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.managerTitle}>Registro Presencial en Mostrador (Walk-in)</Text>
              <Text style={styles.managerSubtitle}>
                Emite un ticket inmediato para pacientes que acuden sin teléfono ni cuenta.
              </Text>
            </View>
          </View>

          {walkInError ? (
            <View style={styles.errorBox}>
              <AppIcon name="close-circle" size={18} color={theme.colors.error} />
              <Text style={styles.errorText}>{walkInError}</Text>
            </View>
          ) : null}

          <Text style={styles.inputLabel}>1. Selecciona el especialista / consultorio</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.specialistChips}
          >
            {activeSpecialists.map((spec) => {
              const selected = spec.id === walkInSpecialistId;
              return (
                <Pressable
                  key={spec.id}
                  style={[styles.presetPill, selected && styles.presetPillActive]}
                  onPress={() => setWalkInSpecialistId(spec.id)}
                >
                  <Text style={[styles.presetPillText, selected && styles.presetPillTextActive]}>
                    {spec.specialtyLabel} • {spec.fullName} ({spec.clinicRoom})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.inputLabel}>2. Datos del paciente presencial</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre completo y referencia (ej. María López • DNI 45123456)"
            placeholderTextColor="#94A3B8"
            value={walkInPatientName}
            onChangeText={setWalkInPatientName}
          />

          <Text style={styles.inputLabel}>
            3. Bloque horario disponible hoy ({walkInAvailableSlots.length} libres)
          </Text>
          {walkInAvailableSlots.length === 0 ? (
            <Text style={styles.emptyStaffText}>
              No quedan bloques libres hoy para este especialista. Prueba con otro médico.
            </Text>
          ) : (
            <View style={styles.presetRow}>
              {walkInAvailableSlots.map((slot) => {
                const selected = slot.startTime === walkInStartTime;
                return (
                  <Pressable
                    key={slot.startTime}
                    style={[styles.slotPill, selected && styles.slotPillActive]}
                    onPress={() => setWalkInStartTime(slot.startTime)}
                  >
                    <Text style={[styles.slotPillText, selected && styles.slotPillTextActive]}>
                      {slot.startTime}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={styles.inputLabel}>4. Estado inicial del paciente</Text>
          <View style={styles.presetRow}>
            <Pressable
              style={[styles.presetPill, walkInArrivedInRoom && styles.presetPillActive]}
              onPress={() => setWalkInArrivedInRoom(true)}
            >
              <Text
                style={[styles.presetPillText, walkInArrivedInRoom && styles.presetPillTextActive]}
              >
                Ya está en Sala de Espera (Directo)
              </Text>
            </Pressable>

            <Pressable
              style={[styles.presetPill, !walkInArrivedInRoom && styles.presetPillActive]}
              onPress={() => setWalkInArrivedInRoom(false)}
            >
              <Text
                style={[styles.presetPillText, !walkInArrivedInRoom && styles.presetPillTextActive]}
              >
                Programada (Volverá más tarde)
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.emitWalkInButton,
              (submittingWalkIn || walkInAvailableSlots.length === 0 || isOffline) &&
              styles.disabled,
              pressed && !submittingWalkIn && !isOffline && styles.pressed,
            ]}
            disabled={submittingWalkIn || walkInAvailableSlots.length === 0 || isOffline}
            onPress={() => {
              void handleCreateWalkIn();
            }}
          >
            {submittingWalkIn ? (
              <ActivityIndicator size="small" color={theme.colors.surface} />
            ) : (
              <>
                <AppIcon name="ticket" size={18} color={theme.colors.surface} />
                <Text style={styles.saveDoctorButtonText}>Emitir Ticket Presencial</Text>
              </>
            )}
          </Pressable>
        </View>
      ) : null}

      {bannerMessage ? (
        <View style={styles.infoBanner}>
          <AppIcon name="check-circle" size={18} color={theme.colors.surface} />
          <Text style={styles.infoBannerText}>{bannerMessage}</Text>
          <Pressable onPress={() => setBannerMessage(null)}>
            <AppIcon name="close" size={18} color={theme.colors.surface} />
          </Pressable>
        </View>
      ) : null}

      {displayError ? (
        <View style={styles.errorBox}>
          <AppIcon name="close-circle" size={18} color={theme.colors.error} />
          <Text style={styles.errorText}>{displayError}</Text>
          {agendaError ? (
            <Pressable onPress={clearError}>
              <Text style={styles.dismissText}>Ocultar</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      {/* Panel Exclusivo de Administrador: Médicos y Roles */}
      {isAdmin && showManager ? (
        <View style={styles.managerCard}>
          <View style={styles.managerHeader}>
            <View style={styles.managerIconCircle}>
              <AppIcon name="shield-check" size={20} color={theme.colors.surface} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.managerTitle}>Administración Clínica</Text>
              <Text style={styles.managerSubtitle}>
                Gestiona la plantilla médica y autoriza cuentas de personal clínico.
              </Text>
            </View>
          </View>

          <View style={styles.adminTabsRow}>
            <Pressable
              style={[styles.adminTab, adminTab === 'doctors' && styles.adminTabActive]}
              onPress={() => setAdminTab('doctors')}
            >
              <AppIcon
                name="stethoscope"
                size={15}
                color={adminTab === 'doctors' ? theme.colors.surface : theme.colors.primary}
              />
              <Text
                style={[styles.adminTabText, adminTab === 'doctors' && styles.adminTabTextActive]}
              >
                Médicos y Consultorios ({specialists.length})
              </Text>
            </Pressable>

            <Pressable
              style={[styles.adminTab, adminTab === 'users' && styles.adminTabActive]}
              onPress={() => setAdminTab('users')}
            >
              <AppIcon
                name="users"
                size={15}
                color={adminTab === 'users' ? theme.colors.surface : theme.colors.primary}
              />
              <Text
                style={[styles.adminTabText, adminTab === 'users' && styles.adminTabTextActive]}
              >
                Permisos y Roles de Usuarios
              </Text>
            </Pressable>
          </View>

          {adminTab === 'doctors' ? (
            <>
              <View style={styles.formGrid}>
                <View style={styles.formField}>
                  <Text style={styles.inputLabel}>Nombre completo del médico</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Dr. Carlos Huamán Quispe"
                    placeholderTextColor="#94A3B8"
                    value={doctorName}
                    onChangeText={setDoctorName}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.inputLabel}>Consultorio / Ambiente</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Ej. Consultorio 204"
                    placeholderTextColor="#94A3B8"
                    value={clinicRoom}
                    onChangeText={setClinicRoom}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Especialidad médica (elige o escribe una nueva)</Text>
              <View style={styles.presetRow}>
                {CLINIC_SPECIALTIES.map((spec) => {
                  const selected = specialtyLabel.trim().toLowerCase() === spec.toLowerCase();
                  return (
                    <Pressable
                      key={spec}
                      style={[styles.presetPill, selected && styles.presetPillActive]}
                      onPress={() => setSpecialtyLabel(spec)}
                    >
                      <Text
                        style={[styles.presetPillText, selected && styles.presetPillTextActive]}
                      >
                        {spec}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                style={[styles.input, { marginTop: theme.spacing.xs }]}
                placeholder="Especialidad personalizada (ej. Ginecología, Oftalmología)"
                placeholderTextColor="#94A3B8"
                value={specialtyLabel}
                onChangeText={setSpecialtyLabel}
              />

              <View style={styles.formGrid}>
                <View style={styles.formField}>
                  <Text style={styles.inputLabel}>Hora inicio (HH:mm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="08:00"
                    placeholderTextColor="#94A3B8"
                    value={startTime}
                    onChangeText={setStartTime}
                  />
                </View>

                <View style={styles.formField}>
                  <Text style={styles.inputLabel}>Hora fin (HH:mm)</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="17:00"
                    placeholderTextColor="#94A3B8"
                    value={endTime}
                    onChangeText={setEndTime}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Duración por cita (minutos)</Text>
              <View style={styles.presetRow}>
                {DURATION_OPTIONS.map((mins) => {
                  const active = slotDuration === mins;
                  return (
                    <Pressable
                      key={mins}
                      style={[styles.presetPill, active && styles.presetPillActive]}
                      onPress={() => setSlotDuration(mins)}
                    >
                      <Text style={[styles.presetPillText, active && styles.presetPillTextActive]}>
                        {mins} min
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Días de atención</Text>
              <View style={styles.presetRow}>
                {WEEK_DAYS.map((day) => {
                  const active = activeDays.includes(day.value);
                  return (
                    <Pressable
                      key={day.value}
                      style={[styles.dayPill, active && styles.dayPillActive]}
                      onPress={() => toggleDay(day.value)}
                    >
                      <Text style={[styles.dayPillText, active && styles.dayPillTextActive]}>
                        {day.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.saveDoctorButton,
                  (loadingSpecialists || isOffline) && styles.disabled,
                  pressed && !loadingSpecialists && !isOffline && styles.pressed,
                ]}
                disabled={loadingSpecialists || isOffline}
                onPress={() => {
                  void handleCreateDoctor();
                }}
              >
                <AppIcon name="add-circle" size={18} color={theme.colors.surface} />
                <Text style={styles.saveDoctorButtonText}>Guardar Especialista</Text>
              </Pressable>

              <View style={styles.doctorListSection}>
                <Text style={styles.doctorListTitle}>
                  Plantilla Médica Registrada ({specialists.length})
                </Text>

                {specialists.length === 0 ? (
                  <Text style={styles.emptyStaffText}>
                    Aún no hay médicos registrados. Completa el formulario arriba o usa "Cargar demo".
                  </Text>
                ) : (
                  specialists.map((docItem) => (
                    <View key={docItem.id} style={styles.doctorRow}>
                      <View style={styles.doctorAvatar}>
                        <Text style={styles.doctorAvatarText}>
                          {docItem.fullName
                            .replace(/^(Dr\.|Dra\.)\s*/i, '')
                            .slice(0, 2)
                            .toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.doctorInfo}>
                        <View style={styles.doctorNameRow}>
                          <Text style={styles.doctorRowName}>{docItem.fullName}</Text>
                          <View
                            style={[
                              styles.statusBadge,
                              docItem.isActive
                                ? styles.statusBadgeActive
                                : styles.statusBadgeInactive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                docItem.isActive
                                  ? styles.statusBadgeTextActive
                                  : styles.statusBadgeTextInactive,
                              ]}
                            >
                              {docItem.isActive ? 'Activo' : 'Pausado'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.doctorRowMeta}>
                          {docItem.specialtyLabel} • {docItem.clinicRoom} •{' '}
                          {docItem.workingHours.startTime} - {docItem.workingHours.endTime} (
                          {docItem.slotDurationMinutes} min)
                        </Text>
                      </View>

                      <View style={styles.doctorActions}>
                        <Pressable
                          style={styles.toggleStatusButton}
                          onPress={() => {
                            void handleToggleActive(docItem.id, docItem.isActive);
                          }}
                        >
                          <AppIcon
                            name={docItem.isActive ? 'pause' : 'play'}
                            size={15}
                            color={theme.colors.primary}
                          />
                          <Text style={styles.toggleStatusText}>
                            {docItem.isActive ? 'Pausar' : 'Activar'}
                          </Text>
                        </Pressable>

                        {confirmDeleteId === docItem.id ? (
                          <View style={styles.confirmRow}>
                            <Pressable
                              style={styles.confirmDeleteButton}
                              onPress={() => {
                                void handleDeleteDoctor(docItem.id, docItem.fullName);
                              }}
                            >
                              <Text style={styles.confirmDeleteText}>Eliminar</Text>
                            </Pressable>
                            <Pressable
                              style={styles.cancelDeleteButton}
                              onPress={() => setConfirmDeleteId(null)}
                            >
                              <Text style={styles.cancelDeleteText}>No</Text>
                            </Pressable>
                          </View>
                        ) : (
                          <Pressable
                            style={styles.deleteButton}
                            onPress={() => setConfirmDeleteId(docItem.id)}
                          >
                            <AppIcon name="trash" size={16} color={theme.colors.error} />
                          </Pressable>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            </>
          ) : (
            <View style={styles.doctorListSection}>
              <View style={styles.usersHeaderRow}>
                <Text style={styles.doctorListTitle}>
                  Usuarios Registrados ({usersList.length})
                </Text>

                <Pressable
                  style={styles.refreshUsersButton}
                  disabled={loadingUsers}
                  onPress={() => {
                    void loadRegisteredUsers();
                  }}
                >
                  <Text style={styles.refreshUsersText}>Actualizar lista</Text>
                </Pressable>
              </View>

              <Text style={styles.emptyStaffText}>
                Todo registro público nace como Paciente. Asigna aquí el rol Recepción/Médico (staff)
                o Administrador (admin) únicamente al personal autorizado.
              </Text>

              <View style={styles.userSearchBox}>
                <AppIcon name="search" size={16} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Buscar usuario por nombre o correo..."
                  placeholderTextColor="#94A3B8"
                  value={userSearchQuery}
                  onChangeText={setUserSearchQuery}
                />
                {userSearchQuery.length > 0 ? (
                  <Pressable onPress={() => setUserSearchQuery('')}>
                    <AppIcon name="close" size={15} color="#64748B" />
                  </Pressable>
                ) : null}
              </View>

              {loadingUsers ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : filteredUsers.length === 0 ? (
                <Text style={styles.emptyStaffText}>
                  No se encontraron usuarios con ese criterio.
                </Text>
              ) : (
                filteredUsers.map((u) => {
                  const isSelf = u.uid === profile?.uid;
                  return (
                    <View key={u.uid} style={styles.doctorRow}>
                      <View style={styles.doctorAvatar}>
                        <Text style={styles.doctorAvatarText}>
                          {u.fullName.trim().slice(0, 2).toUpperCase() || 'US'}
                        </Text>
                      </View>

                      <View style={styles.doctorInfo}>
                        <Text style={styles.doctorRowName}>
                          {u.fullName} {isSelf ? '(Tú)' : ''}
                        </Text>
                        <Text style={styles.doctorRowMeta}>{u.email}</Text>
                      </View>

                      <View style={styles.roleSwitchGroup}>
                        {(['patient', 'staff', 'admin'] as const).map((r) => {
                          const selected = u.role === r;
                          const label =
                            r === 'patient' ? 'Paciente' : r === 'staff' ? 'Recepción' : 'Admin';
                          return (
                            <Pressable
                              key={r}
                              disabled={isSelf || updatingUserId === u.uid || isOffline}
                              style={[
                                styles.roleChipSmall,
                                selected && styles.roleChipSmallActive,
                                (isSelf || updatingUserId === u.uid || isOffline) &&
                                styles.disabled,
                              ]}
                              onPress={() => {
                                void handleRoleChange(u, r);
                              }}
                            >
                              <Text
                                style={[
                                  styles.roleChipSmallText,
                                  selected && styles.roleChipSmallTextActive,
                                ]}
                              >
                                {label}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}
        </View>
      ) : null}

      {/* Selector horizontal de consultorios */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipsScroll}
        contentContainerStyle={styles.specialistChips}
      >
        <Pressable
          style={[styles.specChip, selectedSpecialistId === null && styles.specChipActive]}
          onPress={() => setSelectedSpecialistId(null)}
        >
          <AppIcon
            name="users"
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

        {activeSpecialists.map((spec) => {
          const active = spec.id === selectedSpecialistId;
          return (
            <Pressable
              key={spec.id}
              style={[styles.specChip, active && styles.specChipActive]}
              onPress={() => setSelectedSpecialistId(spec.id)}
            >
              <AppIcon
                name="stethoscope"
                size={15}
                color={active ? theme.colors.surface : theme.colors.primary}
              />
              <Text style={[styles.specChipText, active && styles.specChipTextActive]}>
                {spec.specialtyLabel} • {spec.fullName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Tarjetas KPI Interactivas */}
      <View style={styles.summaryRow}>
        <Pressable
          style={({ pressed }) => [
            styles.summaryCard,
            styles.summaryPrimary,
            statusFilter === 'all' && styles.summarySelectedRing,
            pressed && styles.pressed,
          ]}
          onPress={() => setStatusFilter('all')}
        >
          <AppIcon name="users" size={20} color={theme.colors.surface} />
          <Text style={styles.summaryNumber}>{summary.total}</Text>
          <Text style={styles.summaryLabel}>Total Hoy</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.summaryCard,
            styles.summaryAccent,
            statusFilter === 'en_sala' && styles.summarySelectedRingDark,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            setStatusFilter((prev) => (prev === 'en_sala' ? 'all' : 'en_sala'))
          }
        >
          <AppIcon name="clock" size={20} color={theme.colors.text} />
          <Text style={styles.summaryNumberDark}>{summary.inRoom}</Text>
          <Text style={styles.summaryLabelDark}>En Sala</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.summaryCard,
            styles.summarySecondary,
            statusFilter === 'en_atencion' && styles.summarySelectedRing,
            pressed && styles.pressed,
          ]}
          onPress={() =>
            setStatusFilter((prev) => (prev === 'en_atencion' ? 'all' : 'en_atencion'))
          }
        >
          <AppIcon name="stethoscope" size={20} color={theme.colors.surface} />
          <Text style={styles.summaryNumber}>{summary.inAttention}</Text>
          <Text style={styles.summaryLabel}>En Atención</Text>
        </Pressable>
      </View>

      {/* Tarjeta(s) destacadas en ámbar para turnos actualmente En Atención */}
      {summary.activeServingList.map((serving) => (
        <View key={serving.id} style={styles.servingHighlightCard}>
          <View style={styles.servingTopBadgeRow}>
            <AppIcon name="megaphone" size={16} color={theme.colors.text} />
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
              <AppIcon name="check-circle" size={16} color={theme.colors.surface} />
              <Text style={styles.finishQuickText}>Finalizar</Text>
            </Pressable>
          </View>
        </View>
      ))}

      {/* Barra de título + buscador interactivo */}
      <View style={styles.queueToolbar}>
        <Text style={styles.sectionTitle}>
          {selectedSpecialistId ? 'Cola del consultorio' : 'Cola general de hoy'}
          {statusFilter !== 'all'
            ? ` • Filtro: ${statusFilter === 'en_sala' ? 'En Sala' : 'En Atención'}`
            : ''}
        </Text>

        <View style={styles.searchBox}>
          <AppIcon name="search" size={16} color="#64748B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar paciente o ticket..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <AppIcon name="close" size={15} color="#64748B" />
            </Pressable>
          ) : null}
        </View>
      </View>

      {loadingAgenda || loadingSpecialists ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Sincronizando fila virtual...</Text>
        </View>
      ) : filteredAppointments.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIconCircle}>
            <AppIcon name="calendar" size={28} color={theme.colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>
            {appointments.length === 0
              ? 'Sin citas registradas en esta vista'
              : 'Ningún turno coincide con el filtro actual'}
          </Text>
          <Text style={styles.emptySubtitle}>
            {activeSpecialists.length === 0
              ? isAdmin
                ? 'Usa "Administrar" arriba para registrar tus especialistas activos.'
                : 'Aún no hay especialistas activos configurados por administración.'
              : appointments.length === 0
                ? 'Las reservas de pacientes o turnos presenciales aparecerán aquí en tiempo real.'
                : 'Prueba limpiando la búsqueda o tocando "Total Hoy" para ver todos los turnos.'}
          </Text>
        </View>
      ) : (
        filteredAppointments.map((appointment) => (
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
      <WaitingRoomTVModal
        visible={showTVDisplay}
        onClose={() => setShowTVDisplay(false)}
        appointments={allTodayAppointments}
        specialists={specialists}
        date={today}
      />
    </ScreenContainer>
  );
}

const interactiveCursor = Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : {};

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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.xs + 2,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  offlineDot: {
    backgroundColor: theme.colors.error,
  },
  liveBadgeText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '700',
  },
  walkInButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 4,
    backgroundColor: theme.colors.secondary,
    ...interactiveCursor,
  },
  walkInButtonActive: {
    backgroundColor: '#0F766E',
  },
  walkInButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '800',
  },
  tvLaunchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 4,
    backgroundColor: '#0F172A',
    ...interactiveCursor,
  },
  tvLaunchButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '800',
  },
  exportCsvButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 4,
    backgroundColor: '#F0F9FF',
    borderWidth: 1,
    borderColor: '#BAE6FD',
    ...interactiveCursor,
  },
  exportCsvButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '800',
  },
  walkInCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md + 4,
    marginBottom: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    gap: theme.spacing.xs + 2,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  walkInIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotPill: {
    borderWidth: 1.5,
    borderColor: theme.colors.secondary,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  slotPillActive: {
    backgroundColor: theme.colors.secondary,
  },
  slotPillText: {
    color: theme.colors.secondary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '800',
  },
  slotPillTextActive: {
    color: theme.colors.surface,
  },
  emitWalkInButton: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.secondary,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    ...interactiveCursor,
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
  manageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 4,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  manageButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  manageButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  manageButtonTextActive: {
    color: theme.colors.surface,
  },
  seedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: theme.spacing.xs + 4,
    backgroundColor: '#F8FAFC',
    ...interactiveCursor,
  },
  seedButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  managerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.md + 4,
    marginBottom: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    gap: theme.spacing.xs + 2,
    shadowColor: theme.colors.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  managerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm + 2,
    marginBottom: theme.spacing.xs,
  },
  managerIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  managerTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
  },
  managerSubtitle: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.75,
  },
  adminTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs + 2,
    marginVertical: theme.spacing.xs,
  },
  adminTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 7,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  adminTabActive: {
    backgroundColor: theme.colors.primary,
  },
  adminTabText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
  },
  adminTabTextActive: {
    color: theme.colors.surface,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  formField: {
    flex: 1,
    minWidth: 210,
  },
  inputLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    fontWeight: '700',
    marginTop: theme.spacing.xs,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm + 2,
    fontSize: theme.typography.bodySize,
    color: theme.colors.text,
    backgroundColor: '#F8FAFC',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs + 2,
  },
  presetPill: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.sm + 4,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  presetPillActive: {
    backgroundColor: theme.colors.primary,
  },
  presetPillText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  presetPillTextActive: {
    color: theme.colors.surface,
  },
  dayPill: {
    borderWidth: 1,
    borderColor: '#94A3B8',
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 3,
    paddingVertical: 6,
    backgroundColor: '#F8FAFC',
    ...interactiveCursor,
  },
  dayPillActive: {
    borderColor: theme.colors.secondary,
    backgroundColor: theme.colors.secondary,
  },
  dayPillText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  dayPillTextActive: {
    color: theme.colors.surface,
  },
  saveDoctorButton: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingVertical: theme.spacing.sm + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs + 2,
    ...interactiveCursor,
  },
  saveDoctorButtonText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  doctorListSection: {
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: theme.spacing.sm,
  },
  usersHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  refreshUsersButton: {
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  refreshUsersText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  userSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
  },
  doctorListTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize + 1,
    fontWeight: '800',
  },
  emptyStaffText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize + 1,
    opacity: 0.72,
  },
  doctorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    backgroundColor: '#F8FAFC',
    borderRadius: theme.radii.md,
    padding: theme.spacing.sm + 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  doctorAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorAvatarText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
  doctorInfo: {
    flex: 1,
    minWidth: 200,
    gap: 3,
  },
  doctorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
    flexWrap: 'wrap',
  },
  doctorRowName: {
    color: theme.colors.text,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  statusBadgeActive: {
    backgroundColor: '#DCFCE7',
  },
  statusBadgeInactive: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  statusBadgeTextActive: {
    color: '#166534',
  },
  statusBadgeTextInactive: {
    color: '#991B1B',
  },
  doctorRowMeta: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    opacity: 0.78,
    fontWeight: '600',
  },
  doctorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs + 2,
  },
  toggleStatusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.sm + 2,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  toggleStatusText: {
    color: theme.colors.primary,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
    borderRadius: theme.radii.md,
    padding: 7,
    ...interactiveCursor,
  },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  confirmDeleteButton: {
    backgroundColor: theme.colors.error,
    borderRadius: theme.radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    ...interactiveCursor,
  },
  confirmDeleteText: {
    color: theme.colors.surface,
    fontSize: theme.typography.captionSize,
    fontWeight: '800',
  },
  cancelDeleteButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: theme.radii.md,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  cancelDeleteText: {
    color: theme.colors.text,
    fontSize: theme.typography.captionSize,
    fontWeight: '700',
  },
  roleSwitchGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  roleChipSmall: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: theme.colors.surface,
    ...interactiveCursor,
  },
  roleChipSmallActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  roleChipSmallText: {
    color: theme.colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  roleChipSmallTextActive: {
    color: theme.colors.surface,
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
  chipsScroll: {
    flexGrow: 0,
    marginBottom: theme.spacing.md,
  },
  specialistChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: 2,
  },
  specChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    ...interactiveCursor,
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
    gap: 3,
    ...interactiveCursor,
  },
  summarySelectedRing: {
    borderWidth: 2.5,
    borderColor: '#0F172A',
  },
  summarySelectedRingDark: {
    borderWidth: 2.5,
    borderColor: theme.colors.primary,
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
    ...interactiveCursor,
  },
  finishQuickText: {
    color: theme.colors.surface,
    fontSize: theme.typography.bodySize,
    fontWeight: '800',
  },
  queueToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm + 2,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subtitleSize,
    fontWeight: '800',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
    minWidth: 260,
    flex: 1,
    maxWidth: 360,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.typography.captionSize + 1,
    color: theme.colors.text,
    paddingVertical: 2,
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
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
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