import { Timestamp } from 'firebase/firestore';

export type SpecialtyCategory = 'medical' | 'dental';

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
  /** Ej. "Odontología General", "Medicina General" */
  specialtyLabel: string;
  /** Ej. "Consultorio 204" */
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
