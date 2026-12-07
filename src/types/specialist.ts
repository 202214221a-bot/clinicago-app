import { Timestamp } from 'firebase/firestore';

export type SpecialtyCategory =
  | 'medicina_general'
  | 'odontologia'
  | 'cardiologia'
  | 'pediatria'
  | 'dermatologia'
  | 'traumatologia'
  | 'medical'
  | 'dental';

export const CLINIC_SPECIALTIES = [
  'Medicina General',
  'Odontología',
  'Cardiología',
  'Pediatría',
  'Dermatología',
  'Traumatología',
] as const;

export type ClinicSpecialtyLabel = (typeof CLINIC_SPECIALTIES)[number];

export interface WorkingHours {
  /** Formato "HH:mm", ej. "08:00" */
  startTime: string;
  /** Formato "HH:mm", ej. "17:00" */
  endTime: string;
  /** Días activos de 0 (Domingo) a 6 (Sábado) */
  activeDays: number[];
}

export interface Specialist {
  id: string;
  fullName: string;
  category: SpecialtyCategory;
  /** Ej. "Medicina General", "Odontología", "Cardiología" */
  specialtyLabel: string;
  /** Ej. "Consultorio 101" */
  clinicRoom: string;
  slotDurationMinutes: number;
  workingHours: WorkingHours;
  isActive: boolean;
  createdAt: Timestamp;
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
}
