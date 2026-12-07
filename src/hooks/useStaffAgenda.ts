import { useCallback, useEffect, useState } from 'react';
import { subscribeToDailyAppointments } from '../services/appointmentService';
import { subscribeToClinicQueue, transitionAppointmentStatus } from '../services/queueService';
import { ClinicServiceError, OFFLINE_MUTATION_MESSAGE } from '../services/serviceErrors';
import { Appointment, AppointmentStatus, ClinicQueue } from '../types';
import { useAuth } from './useAuth';
import { useNetworkStatus } from './useNetworkStatus';

export interface UseStaffAgendaResult {
  appointments: Appointment[];
  queue: ClinicQueue | null;
  loading: boolean;
  updatingAppointmentId: string | null;
  isFromCache: boolean;
  isOffline: boolean;
  error: string | null;
  checkIn: (appointmentId: string) => Promise<boolean>;
  callToConsultation: (appointmentId: string) => Promise<boolean>;
  finishAttention: (appointmentId: string) => Promise<boolean>;
  markAbsent: (appointmentId: string) => Promise<boolean>;
  cancelByStaff: (appointmentId: string) => Promise<boolean>;
  clearError: () => void;
}

/**
 * Coordina la agenda diaria en tiempo real y las transiciones válidas de estado para staff.
 */
export function useStaffAgenda(specialistId: string | null, date: string): UseStaffAgendaResult {
  const { role } = useAuth();
  const { isOffline } = useNetworkStatus();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [queue, setQueue] = useState<ClinicQueue | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState<string | null>(null);
  const [appointmentsFromCache, setAppointmentsFromCache] = useState<boolean>(false);
  const [queueFromCache, setQueueFromCache] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!date) {
      setAppointments([]);
      setQueue(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribeAgenda = subscribeToDailyAppointments(
      specialistId,
      date,
      (items, fromCache) => {
        setAppointments(items);
        setAppointmentsFromCache(fromCache);
        setLoading(false);
      },
      (serviceError) => {
        setError(serviceError.message);
        setLoading(false);
      }
    );

    if (!specialistId) {
      setQueue(null);
      setQueueFromCache(false);
      return () => {
        unsubscribeAgenda();
      };
    }

    const unsubscribeQueue = subscribeToClinicQueue(
      specialistId,
      date,
      (update) => {
        setQueue(update.queue);
        setQueueFromCache(update.isFromCache);
      },
      (serviceError) => {
        setError(serviceError.message);
      }
    );

    return () => {
      unsubscribeAgenda();
      unsubscribeQueue();
    };
  }, [specialistId, date]);

  const executeTransition = useCallback(
    async (appointmentId: string, nextStatus: AppointmentStatus): Promise<boolean> => {
      if (!role) {
        return false;
      }

      if (isOffline) {
        setError(OFFLINE_MUTATION_MESSAGE);
        return false;
      }

      setUpdatingAppointmentId(appointmentId);
      setError(null);
      try {
        await transitionAppointmentStatus(appointmentId, nextStatus, role);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : 'No fue posible actualizar el estado de la cita.';
        setError(message);
        return false;
      } finally {
        setUpdatingAppointmentId(null);
      }
    },
    [role, isOffline]
  );

  const checkIn = useCallback(
    (appointmentId: string) => executeTransition(appointmentId, 'en_sala'),
    [executeTransition]
  );

  const callToConsultation = useCallback(
    (appointmentId: string) => executeTransition(appointmentId, 'en_atencion'),
    [executeTransition]
  );

  const finishAttention = useCallback(
    (appointmentId: string) => executeTransition(appointmentId, 'finalizada'),
    [executeTransition]
  );

  const markAbsent = useCallback(
    (appointmentId: string) => executeTransition(appointmentId, 'ausente'),
    [executeTransition]
  );

  const cancelByStaff = useCallback(
    (appointmentId: string) => executeTransition(appointmentId, 'cancelada'),
    [executeTransition]
  );

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    appointments,
    queue,
    loading,
    updatingAppointmentId,
    isFromCache: isOffline || appointmentsFromCache || queueFromCache,
    isOffline,
    error,
    checkIn,
    callToConsultation,
    finishAttention,
    markAbsent,
    cancelByStaff,
    clearError,
  };
}
