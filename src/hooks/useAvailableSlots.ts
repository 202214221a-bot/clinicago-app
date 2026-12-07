import { useCallback, useEffect, useMemo, useState } from 'react';
import { bookAppointment } from '../services/appointmentService';
import { subscribeToClinicQueue } from '../services/queueService';
import { ClinicServiceError, OFFLINE_MUTATION_MESSAGE } from '../services/serviceErrors';
import { generateTimeSlots } from '../services/specialistService';
import { Appointment, ClinicQueue, CreateAppointmentInput, Specialist, TimeSlot } from '../types';
import { useNetworkStatus } from './useNetworkStatus';

export interface UseAvailableSlotsResult {
  slots: TimeSlot[];
  loading: boolean;
  booking: boolean;
  isFromCache: boolean;
  error: string | null;
  reserveSlot: (input: CreateAppointmentInput) => Promise<Appointment | null>;
  clearError: () => void;
}

/**
 * Suscribe en tiempo real a los bloques disponibles de un especialista en una fecha
 * y expone la reserva atómica protegida contra doble reserva y desconexión.
 */
export function useAvailableSlots(
  specialist: Specialist | null,
  date: string
): UseAvailableSlotsResult {
  const { isOffline } = useNetworkStatus();
  const [queue, setQueue] = useState<ClinicQueue | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [booking, setBooking] = useState<boolean>(false);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!specialist || !date) {
      setQueue(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = subscribeToClinicQueue(
      specialist.id,
      date,
      (update) => {
        setQueue(update.queue);
        setIsFromCache(update.isFromCache);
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
  }, [specialist, date]);

  const slots = useMemo<TimeSlot[]>(() => {
    if (!specialist || !date) {
      return [];
    }
    return generateTimeSlots(specialist, date, queue?.bookedSlots ?? {});
  }, [specialist, date, queue]);

  const reserveSlot = useCallback(
    async (input: CreateAppointmentInput): Promise<Appointment | null> => {
      if (isOffline) {
        setError(OFFLINE_MUTATION_MESSAGE);
        return null;
      }

      setBooking(true);
      setError(null);
      try {
        return await bookAppointment(input);
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : 'No fue posible confirmar la reserva en este momento.';
        setError(message);
        return null;
      } finally {
        setBooking(false);
      }
    },
    [isOffline]
  );

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    slots,
    loading,
    booking,
    isFromCache,
    error,
    reserveSlot,
    clearError,
  };
}
