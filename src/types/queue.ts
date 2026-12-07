import { Timestamp } from 'firebase/firestore';
import { Appointment, AppointmentStatus } from './appointment';

export interface QueueEntry {
  appointmentId: string;
  patientId: string;
  ticketNumber: number;
  ticketCode: string;
  /** Formato "HH:mm" */
  startTime: string;
  status: AppointmentStatus;
}

export interface ClinicQueue {
  /** ID determinístico: `${specialistId}_${date}` */
  id: string;
  specialistId: string;
  /** Formato "YYYY-MM-DD" */
  date: string;
  /** Mapa "HH:mm" -> appointmentId para evitar doble reserva atómicamente */
  bookedSlots: Record<string, string>;
  lastTicketNumber: number;
  currentServingAppointmentId: string | null;
  currentServingTicketCode: string | null;
  /** Entradas del día ordenadas por horario/ticket; sin datos personales sensibles */
  entries: QueueEntry[];
  updatedAt: Timestamp;
}

export interface VirtualTicketView {
  appointment: Appointment;
  turnsAhead: number;
  currentServingTicketCode: string | null;
  isFromCache: boolean;
}
