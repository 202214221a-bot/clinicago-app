import { Timestamp, doc, onSnapshot, runTransaction } from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  Appointment,
  AppointmentStatus,
  ClinicQueue,
  QueueEntry,
  STAFF_ALLOWED_TRANSITIONS,
  UserRole,
} from '../types';
import { buildQueueDocumentId } from './appointmentService';
import { ClinicServiceError, mapFirestoreError } from './serviceErrors';

const APPOINTMENTS_COLLECTION = 'appointments';
const CLINIC_QUEUE_COLLECTION = 'clinic_queue';

export interface QueueSnapshotUpdate {
  queue: ClinicQueue | null;
  isFromCache: boolean;
}

/**
 * Calcula en memoria la cantidad exacta de turnos activos antes de la cita del paciente
 * dentro de la fila exclusiva del mismo especialista y fecha.
 * Si la cita ya está en atención o en estado terminal, retorna 0.
 */
export function calculateTurnsAhead(
  entries: QueueEntry[],
  appointment: Pick<
    Appointment,
    'id' | 'specialistId' | 'date' | 'startTime' | 'ticketNumber' | 'status'
  >,
  queueContext?: Pick<ClinicQueue, 'specialistId' | 'date'>
): number {
  if (
    queueContext &&
    (queueContext.specialistId !== appointment.specialistId ||
      queueContext.date !== appointment.date)
  ) {
    return 0;
  }

  if (
    appointment.status === 'en_atencion' ||
    appointment.status === 'finalizada' ||
    appointment.status === 'ausente' ||
    appointment.status === 'cancelada'
  ) {
    return 0;
  }

  return entries.filter((entry) => {
    if (entry.appointmentId === appointment.id) {
      return false;
    }
    if (entry.status !== 'programada' && entry.status !== 'en_sala') {
      return false;
    }
    return (
      entry.startTime < appointment.startTime ||
      (entry.startTime === appointment.startTime && entry.ticketNumber < appointment.ticketNumber)
    );
  }).length;
}

/**
 * Suscripción en tiempo real al documento diario de fila virtual (clinic_queue).
 * Incluye metadatos para detectar visualización desde caché local ante desconexión.
 */
export function subscribeToClinicQueue(
  specialistId: string,
  date: string,
  onUpdate: (update: QueueSnapshotUpdate) => void,
  onError: (error: ClinicServiceError) => void
): () => void {
  const queueId = buildQueueDocumentId(specialistId, date);
  const queueRef = doc(db, CLINIC_QUEUE_COLLECTION, queueId);

  return onSnapshot(
    queueRef,
    { includeMetadataChanges: true },
    (snapshot) => {
      onUpdate({
        queue: snapshot.exists() ? (snapshot.data() as ClinicQueue) : null,
        isFromCache: snapshot.metadata.fromCache,
      });
    },
    (error) => {
      onError(mapFirestoreError(error, 'Error al sincronizar la fila virtual en tiempo real.'));
    }
  );
}

/**
 * Ejecuta una transición de estado válida sobre una cita desde el panel de staff
 * usando runTransaction para mantener consistencia entre appointments y clinic_queue.
 */
export async function transitionAppointmentStatus(
  appointmentId: string,
  nextStatus: AppointmentStatus,
  actorRole: UserRole
): Promise<void> {
  if (actorRole !== 'staff') {
    throw new ClinicServiceError(
      'UNAUTHORIZED',
      'Solo el personal médico o de recepción puede modificar el estado de la fila.'
    );
  }

  const appointmentRef = doc(db, APPOINTMENTS_COLLECTION, appointmentId);

  try {
    await runTransaction(db, async (transaction) => {
      const appointmentSnap = await transaction.get(appointmentRef);
      if (!appointmentSnap.exists()) {
        throw new ClinicServiceError('NOT_FOUND', 'La cita seleccionada no existe.');
      }

      const appointment = appointmentSnap.data() as Appointment;
      const allowedNext = STAFF_ALLOWED_TRANSITIONS[appointment.status];

      if (!allowedNext.includes(nextStatus)) {
        throw new ClinicServiceError(
          'INVALID_STATUS_TRANSITION',
          `No es posible cambiar una cita de "${appointment.status}" a "${nextStatus}".`
        );
      }

      const queueId = buildQueueDocumentId(appointment.specialistId, appointment.date);
      const queueRef = doc(db, CLINIC_QUEUE_COLLECTION, queueId);
      const queueSnap = await transaction.get(queueRef);
      const now = Timestamp.now();

      transaction.update(appointmentRef, {
        status: nextStatus,
        updatedAt: now,
      });

      if (queueSnap.exists()) {
        const queueData = queueSnap.data() as ClinicQueue;

        const nextEntries = queueData.entries.map((entry) =>
          entry.appointmentId === appointment.id ? { ...entry, status: nextStatus } : entry
        );

        const nextBookedSlots = { ...queueData.bookedSlots };
        if (nextStatus === 'cancelada') {
          delete nextBookedSlots[appointment.startTime];
        }

        let currentServingAppointmentId = queueData.currentServingAppointmentId;
        let currentServingTicketCode = queueData.currentServingTicketCode;

        if (nextStatus === 'en_atencion') {
          currentServingAppointmentId = appointment.id;
          currentServingTicketCode = appointment.ticketCode;
        } else if (
          (nextStatus === 'finalizada' || nextStatus === 'ausente') &&
          queueData.currentServingAppointmentId === appointment.id
        ) {
          currentServingAppointmentId = null;
          currentServingTicketCode = null;
        }

        transaction.update(queueRef, {
          bookedSlots: nextBookedSlots,
          entries: nextEntries,
          currentServingAppointmentId,
          currentServingTicketCode,
          updatedAt: now,
        });
      }
    });
  } catch (error) {
    throw mapFirestoreError(
      error,
      'No fue posible actualizar el estado de la cita en este momento.'
    );
  }
}
