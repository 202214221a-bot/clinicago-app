import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  cancelAppointment,
  subscribeToActivePatientAppointment,
  subscribeToPatientHistory,
} from '../services/appointmentService';
import { calculateTurnsAhead, subscribeToClinicQueue } from '../services/queueService';
import { ClinicServiceError, OFFLINE_MUTATION_MESSAGE } from '../services/serviceErrors';
import { Appointment, ClinicQueue, VirtualTicketView } from '../types';
import { useAuth } from './useAuth';
import { useNetworkStatus } from './useNetworkStatus';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface UseVirtualQueueResult {
  ticketView: VirtualTicketView | null;
  loading: boolean;
  cancelling: boolean;
  isOffline: boolean;
  error: string | null;
  cancelActiveAppointment: () => Promise<boolean>;
  clearError: () => void;
}

/**
 * Suscribe en tiempo real al ticket digital activo del paciente y a la fila virtual diaria
 * para reflejar los turnos faltantes en vivo sin recargar la aplicación.
 */
export function useVirtualQueue(targetDate: string = getTodayDateString()): UseVirtualQueueResult {
  const { userId, role } = useAuth();
  const { isOffline } = useNetworkStatus();

  const [activeAppointment, setActiveAppointment] = useState<Appointment | null>(null);
  const [appointmentFromCache, setAppointmentFromCache] = useState<boolean>(false);
  const [queue, setQueue] = useState<ClinicQueue | null>(null);
  const [queueFromCache, setQueueFromCache] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setActiveAppointment(null);
      setQueue(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToActivePatientAppointment(
      userId,
      targetDate,
      (appointment, isFromCache) => {
        setActiveAppointment(appointment);
        setAppointmentFromCache(isFromCache);
        if (!appointment) {
          setQueue(null);
          setLoading(false);
        }
      },
      (serviceError) => {
        setError(serviceError.message);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [userId, targetDate]);

  useEffect(() => {
    if (!activeAppointment) {
      setQueue(null);
      return;
    }

    // Limpiar cola previa al cambiar de especialista o fecha para evitar lecturas cruzadas
    setQueue(null);

    const unsubscribe = subscribeToClinicQueue(
      activeAppointment.specialistId,
      activeAppointment.date,
      (update) => {
        setQueue(update.queue);
        setQueueFromCache(update.isFromCache);
        setLoading(false);
      },
      (serviceError) => {
        setError(serviceError.message);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [activeAppointment?.specialistId, activeAppointment?.date, activeAppointment?.id]);

  const ticketView = useMemo<VirtualTicketView | null>(() => {
    if (!activeAppointment) {
      return null;
    }

    const matchesActiveSpecialistQueue =
      queue !== null &&
      queue.specialistId === activeAppointment.specialistId &&
      queue.date === activeAppointment.date;

    const turnsAhead = matchesActiveSpecialistQueue
      ? calculateTurnsAhead(queue.entries, activeAppointment, {
          specialistId: queue.specialistId,
          date: queue.date,
        })
      : 0;

    return {
      appointment: activeAppointment,
      turnsAhead,
      currentServingTicketCode: matchesActiveSpecialistQueue
        ? queue.currentServingTicketCode
        : null,
      isFromCache: isOffline || appointmentFromCache || queueFromCache,
    };
  }, [activeAppointment, queue, isOffline, appointmentFromCache, queueFromCache]);

  const cancelActiveAppointment = useCallback(async (): Promise<boolean> => {
    if (!activeAppointment || !userId || !role) {
      return false;
    }

    if (isOffline) {
      setError(OFFLINE_MUTATION_MESSAGE);
      return false;
    }

    setCancelling(true);
    setError(null);
    try {
      await cancelAppointment(activeAppointment.id, userId, role);
      return true;
    } catch (err: unknown) {
      const message =
        err instanceof ClinicServiceError
          ? err.message
          : 'No fue posible cancelar la cita en este momento.';
      setError(message);
      return false;
    } finally {
      setCancelling(false);
    }
  }, [activeAppointment, userId, role, isOffline]);

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    ticketView,
    loading,
    cancelling,
    isOffline,
    error,
    cancelActiveAppointment,
    clearError,
  };
}

export interface UsePatientHistoryResult {
  appointments: Appointment[];
  loading: boolean;
  cancellingAppointmentId: string | null;
  error: string | null;
  cancelAppointmentById: (appointmentId: string) => Promise<boolean>;
  clearError: () => void;
}

/**
 * Suscribe en tiempo real al historial cronológico de citas del paciente
 * y expone la cancelación atómica para citas activas.
 */
export function usePatientHistory(): UsePatientHistoryResult {
  const { userId, role } = useAuth();
  const { isOffline } = useNetworkStatus();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [cancellingAppointmentId, setCancellingAppointmentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setAppointments([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToPatientHistory(
      userId,
      (items) => {
        setAppointments(items);
        setLoading(false);
      },
      (serviceError) => {
        setError(serviceError.message);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [userId]);

  const cancelAppointmentById = useCallback(
    async (appointmentId: string): Promise<boolean> => {
      if (!userId || !role) {
        return false;
      }

      if (isOffline) {
        setError(OFFLINE_MUTATION_MESSAGE);
        return false;
      }

      setCancellingAppointmentId(appointmentId);
      setError(null);
      try {
        await cancelAppointment(appointmentId, userId, role);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : 'No fue posible cancelar la cita en este momento.';
        setError(message);
        return false;
      } finally {
        setCancellingAppointmentId(null);
      }
    },
    [userId, role, isOffline]
  );

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    appointments,
    loading,
    cancellingAppointmentId,
    error,
    cancelAppointmentById,
    clearError,
  };
}
