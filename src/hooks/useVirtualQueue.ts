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
      return;
    }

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

    const turnsAhead = queue
      ? calculateTurnsAhead(queue.entries, activeAppointment)
      : 0;

    return {
      appointment: activeAppointment,
      turnsAhead,
      currentServingTicketCode: queue?.currentServingTicketCode ?? null,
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
  error: string | null;
}

/**
 * Suscribe en tiempo real al historial cronológico de citas del paciente.
 */
export function usePatientHistory(): UsePatientHistoryResult {
  const { userId } = useAuth();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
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

  return {
    appointments,
    loading,
    error,
  };
}
