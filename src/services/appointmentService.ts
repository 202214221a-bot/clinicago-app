import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  query,
  runTransaction,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import {
  ACTIVE_APPOINTMENT_STATUSES,
  Appointment,
  ClinicQueue,
  CreateAppointmentInput,
  QueueEntry,
  UserRole,
} from '../types';
import { ClinicServiceError, mapFirestoreError } from './serviceErrors';

const APPOINTMENTS_COLLECTION = 'appointments';
const CLINIC_QUEUE_COLLECTION = 'clinic_queue';

export function buildQueueDocumentId(specialistId: string, date: string): string {
  return `${specialistId}_${date}`;
}

export function formatTicketCode(ticketNumber: number): string {
  return `CG-${String(ticketNumber).padStart(3, '0')}`;
}

function sortQueueEntries(entries: QueueEntry[]): QueueEntry[] {
  return [...entries].sort((a, b) => {
    const timeComparison = a.startTime.localeCompare(b.startTime);
    return timeComparison !== 0 ? timeComparison : a.ticketNumber - b.ticketNumber;
  });
}

/**
 * Reserva una cita médica u odontológica de forma atómica usando runTransaction.
 * Soporta tanto reservas de app ('programada') como turnos presenciales ('en_sala').
 */
export async function bookAppointment(input: CreateAppointmentInput): Promise<Appointment> {
  const queueId = buildQueueDocumentId(input.specialistId, input.date);
  const queueRef = doc(db, CLINIC_QUEUE_COLLECTION, queueId);
  const appointmentRef = doc(collection(db, APPOINTMENTS_COLLECTION));

  try {
    return await runTransaction(db, async (transaction) => {
      const queueSnap = await transaction.get(queueRef);
      const existingQueue = queueSnap.exists() ? (queueSnap.data() as ClinicQueue) : null;

      if (existingQueue && existingQueue.bookedSlots[input.startTime]) {
        throw new ClinicServiceError(
          'SLOT_ALREADY_BOOKED',
          'Este horario acaba de ser reservado. Por favor, elige otro bloque disponible.'
        );
      }

      const now = Timestamp.now();
      const nextTicketNumber = (existingQueue?.lastTicketNumber ?? 0) + 1;
      const ticketCode = formatTicketCode(nextTicketNumber);
      const slotKey = `${input.specialistId}_${input.date}_${input.startTime}`;
      const status = input.initialStatus ?? 'programada';

      const newAppointment: Appointment = {
        id: appointmentRef.id,
        patientId: input.patientId,
        patientName: input.patientName,
        specialistId: input.specialistId,
        specialistName: input.specialistName,
        specialtyLabel: input.specialtyLabel,
        clinicRoom: input.clinicRoom,
        date: input.date,
        startTime: input.startTime,
        endTime: input.endTime,
        slotKey,
        ticketNumber: nextTicketNumber,
        ticketCode,
        status,
        ...(input.isWalkIn ? { isWalkIn: true } : {}),
        createdAt: now,
        updatedAt: now,
      };

      const newEntry: QueueEntry = {
        appointmentId: appointmentRef.id,
        patientId: input.patientId,
        ticketNumber: nextTicketNumber,
        ticketCode,
        startTime: input.startTime,
        status,
      };

      const nextBookedSlots: Record<string, string> = {
        ...(existingQueue?.bookedSlots ?? {}),
        [input.startTime]: appointmentRef.id,
      };

      const nextEntries = sortQueueEntries([...(existingQueue?.entries ?? []), newEntry]);

      const nextQueue: ClinicQueue = {
        id: queueId,
        specialistId: input.specialistId,
        date: input.date,
        bookedSlots: nextBookedSlots,
        lastTicketNumber: nextTicketNumber,
        currentServingAppointmentId: existingQueue?.currentServingAppointmentId ?? null,
        currentServingTicketCode: existingQueue?.currentServingTicketCode ?? null,
        entries: nextEntries,
        updatedAt: now,
      };

      transaction.set(appointmentRef, newAppointment);
      transaction.set(queueRef, nextQueue);

      return newAppointment;
    });
  } catch (error) {
    throw mapFirestoreError(
      error,
      'No fue posible confirmar la reserva en este momento. Inténtalo nuevamente.'
    );
  }
}

export interface CreateWalkInInput {
  patientName: string;
  specialistId: string;
  specialistName: string;
  specialtyLabel: string;
  clinicRoom: string;
  date: string;
  startTime: string;
  endTime: string;
  arrivedInRoom?: boolean;
}

/**
 * Emite un turno presencial desde mostrador (Walk-in) para pacientes sin cuenta ni teléfono.
 */
export async function bookWalkInAppointment(input: CreateWalkInInput): Promise<Appointment> {
  const cleanName = input.patientName.trim();
  if (!cleanName) {
    throw new ClinicServiceError('VALIDATION_ERROR', 'Ingresa el nombre del paciente presencial.');
  }

  const walkInPatientId = `walkin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return bookAppointment({
    patientId: walkInPatientId,
    patientName: cleanName,
    specialistId: input.specialistId,
    specialistName: input.specialistName,
    specialtyLabel: input.specialtyLabel,
    clinicRoom: input.clinicRoom,
    date: input.date,
    startTime: input.startTime,
    endTime: input.endTime,
    isWalkIn: true,
    initialStatus: input.arrivedInRoom === false ? 'programada' : 'en_sala',
  });
}

/**
 * Cancela una cita activa ('programada' o 'en_sala') en transacción atómica,
 * liberando el bloque horario en clinic_queue para que otro paciente pueda tomarlo.
 */
export async function cancelAppointment(
  appointmentId: string,
  requesterId: string,
  requesterRole: UserRole
): Promise<void> {
  const appointmentRef = doc(db, APPOINTMENTS_COLLECTION, appointmentId);

  try {
    await runTransaction(db, async (transaction) => {
      const appointmentSnap = await transaction.get(appointmentRef);
      if (!appointmentSnap.exists()) {
        throw new ClinicServiceError('NOT_FOUND', 'La cita no existe.');
      }

      const appointment = appointmentSnap.data() as Appointment;
      const isStaffOrAdminRole = requesterRole === 'staff' || requesterRole === 'admin';

      if (!isStaffOrAdminRole && appointment.patientId !== requesterId) {
        throw new ClinicServiceError(
          'UNAUTHORIZED',
          'No estás autorizado para cancelar esta cita.'
        );
      }

      if (appointment.status !== 'programada' && appointment.status !== 'en_sala') {
        throw new ClinicServiceError(
          'INVALID_STATUS_TRANSITION',
          'No es posible cancelar una cita cuya atención ya inició o concluyó.'
        );
      }

      const queueId = buildQueueDocumentId(appointment.specialistId, appointment.date);
      const queueRef = doc(db, CLINIC_QUEUE_COLLECTION, queueId);
      const queueSnap = await transaction.get(queueRef);
      const now = Timestamp.now();

      transaction.update(appointmentRef, {
        status: 'cancelada',
        updatedAt: now,
      });

      if (queueSnap.exists()) {
        const queueData = queueSnap.data() as ClinicQueue;
        const nextBookedSlots = { ...queueData.bookedSlots };
        delete nextBookedSlots[appointment.startTime];

        const nextEntries = queueData.entries.map((entry) =>
          entry.appointmentId === appointment.id
            ? { ...entry, status: 'cancelada' as const }
            : entry
        );

        transaction.update(queueRef, {
          bookedSlots: nextBookedSlots,
          entries: nextEntries,
          updatedAt: now,
        });
      }
    });
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible cancelar la cita en este momento.');
  }
}

export function subscribeToPatientHistory(
  patientId: string,
  onUpdate: (appointments: Appointment[]) => void,
  onError: (error: ClinicServiceError) => void
): () => void {
  const historyQuery = query(
    collection(db, APPOINTMENTS_COLLECTION),
    where('patientId', '==', patientId)
  );

  return onSnapshot(
    historyQuery,
    (snapshot) => {
      const items = snapshot.docs.map((item) => item.data() as Appointment);
      items.sort((a, b) => {
        const dateDiff = b.date.localeCompare(a.date);
        return dateDiff !== 0 ? dateDiff : b.startTime.localeCompare(a.startTime);
      });
      onUpdate(items);
    },
    (error) => {
      onError(mapFirestoreError(error, 'Error al sincronizar el historial de citas.'));
    }
  );
}

export function subscribeToActivePatientAppointment(
  patientId: string,
  date: string,
  onUpdate: (appointment: Appointment | null, isFromCache: boolean) => void,
  onError: (error: ClinicServiceError) => void
): () => void {
  const activeQuery = query(
    collection(db, APPOINTMENTS_COLLECTION),
    where('patientId', '==', patientId),
    where('date', '==', date)
  );

  return onSnapshot(
    activeQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const activeAppointments = snapshot.docs
        .map((item) => item.data() as Appointment)
        .filter((item) => ACTIVE_APPOINTMENT_STATUSES.includes(item.status))
        .sort((a, b) => a.startTime.localeCompare(b.startTime));

      onUpdate(activeAppointments[0] ?? null, snapshot.metadata.fromCache);
    },
    (error) => {
      onError(mapFirestoreError(error, 'Error al sincronizar tu cita activa en tiempo real.'));
    }
  );
}

export function subscribeToDailyAppointments(
  specialistId: string | null,
  date: string,
  onUpdate: (appointments: Appointment[], isFromCache: boolean) => void,
  onError: (error: ClinicServiceError) => void
): () => void {
  const agendaQuery = query(
    collection(db, APPOINTMENTS_COLLECTION),
    where('date', '==', date)
  );

  return onSnapshot(
    agendaQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      const appointments = snapshot.docs
        .map((item) => item.data() as Appointment)
        .filter((item) => (specialistId ? item.specialistId === specialistId : true))
        .sort((a, b) => {
          const timeDiff = a.startTime.localeCompare(b.startTime);
          return timeDiff !== 0 ? timeDiff : a.ticketNumber - b.ticketNumber;
        });

      onUpdate(appointments, snapshot.metadata.fromCache);
    },
    (error) => {
      onError(mapFirestoreError(error, 'Error al sincronizar la agenda diaria.'));
    }
  );
}