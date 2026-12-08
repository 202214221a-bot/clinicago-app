import { Timestamp } from 'firebase/firestore';

export type AppointmentStatus =
  | 'programada'
  | 'en_sala'
  | 'en_atencion'
  | 'finalizada'
  | 'ausente'
  | 'cancelada';

/** Mapa estricto de transiciones válidas ejecutables por el personal (staff) */
export const STAFF_ALLOWED_TRANSITIONS: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  programada: ['en_sala', 'ausente', 'cancelada'],
  en_sala: ['en_atencion', 'ausente', 'cancelada'],
  en_atencion: ['finalizada'],
  finalizada: [],
  ausente: [],
  cancelada: [],
} as const;

export const ACTIVE_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'programada',
  'en_sala',
  'en_atencion',
] as const;

export const TERMINAL_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  'finalizada',
  'ausente',
  'cancelada',
] as const;

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  specialistId: string;
  specialistName: string;
  specialtyLabel: string;
  clinicRoom: string;
  /** Formato "YYYY-MM-DD" */
  date: string;
  /** Formato "HH:mm" */
  startTime: string;
  /** Formato "HH:mm" */
  endTime: string;
  /** Clave determinística: `${specialistId}_${date}_${startTime}` */
  slotKey: string;
  /** Correlativo diario (1, 2, 3...) */
  ticketNumber: number;
  /** Representación visible (ej. "CG-001") */
  ticketCode: string;
  status: AppointmentStatus;
  /** Indica si el turno fue emitido presencialmente en recepción */
  isWalkIn?: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CreateAppointmentInput {
  patientId: string;
  patientName: string;
  specialistId: string;
  specialistName: string;
  specialtyLabel: string;
  clinicRoom: string;
  date: string;
  startTime: string;
  endTime: string;
  isWalkIn?: boolean;
  initialStatus?: 'programada' | 'en_sala';
}