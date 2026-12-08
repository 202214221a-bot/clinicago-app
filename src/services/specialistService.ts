import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Specialist, SpecialtyCategory, TimeSlot } from '../types';
import { mapFirestoreError } from './serviceErrors';

const SPECIALISTS_COLLECTION = 'specialists';

interface DemoSpecialistSeed {
  id: string;
  fullName: string;
  category: SpecialtyCategory;
  specialtyLabel: string;
  clinicRoom: string;
  slotDurationMinutes: number;
  startTime: string;
  endTime: string;
}

const DEMO_SPECIALISTS: readonly DemoSpecialistSeed[] = [
  {
    id: 'spec_med_01',
    fullName: 'Dra. Valeria Mendoza',
    category: 'medicina_general',
    specialtyLabel: 'Medicina General',
    clinicRoom: 'Consultorio 101',
    slotDurationMinutes: 30,
    startTime: '08:00',
    endTime: '17:00',
  },
  {
    id: 'spec_den_01',
    fullName: 'Dr. Mateo Ríos',
    category: 'odontologia',
    specialtyLabel: 'Odontología',
    clinicRoom: 'Consultorio 202',
    slotDurationMinutes: 30,
    startTime: '09:00',
    endTime: '18:00',
  },
  {
    id: 'spec_car_01',
    fullName: 'Dr. Sebastián Paredes',
    category: 'cardiologia',
    specialtyLabel: 'Cardiología',
    clinicRoom: 'Consultorio 301',
    slotDurationMinutes: 30,
    startTime: '08:30',
    endTime: '16:30',
  },
  {
    id: 'spec_ped_01',
    fullName: 'Dra. Camila Torres',
    category: 'pediatria',
    specialtyLabel: 'Pediatría',
    clinicRoom: 'Consultorio 104',
    slotDurationMinutes: 30,
    startTime: '08:00',
    endTime: '16:00',
  },
  {
    id: 'spec_der_01',
    fullName: 'Dra. Lucía Navarro',
    category: 'dermatologia',
    specialtyLabel: 'Dermatología',
    clinicRoom: 'Consultorio 205',
    slotDurationMinutes: 30,
    startTime: '10:00',
    endTime: '18:00',
  },
  {
    id: 'spec_tra_01',
    fullName: 'Dr. Andrés Salazar',
    category: 'traumatologia',
    specialtyLabel: 'Traumatología',
    clinicRoom: 'Consultorio 108',
    slotDurationMinutes: 30,
    startTime: '09:00',
    endTime: '17:00',
  },
] as const;

export interface SyncSpecialistsResult {
  createdCount: number;
  updatedCount: number;
  totalDemoCount: number;
}

export interface CreateSpecialistInput {
  fullName: string;
  specialtyLabel: string;
  clinicRoom: string;
  slotDurationMinutes: number;
  startTime: string;
  endTime: string;
  activeDays?: number[];
}

function normalizeCategoryFromLabel(label: string): SpecialtyCategory {
  const clean = label
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (clean.includes('odont')) return 'odontologia';
  if (clean.includes('cardio')) return 'cardiologia';
  if (clean.includes('pediat')) return 'pediatria';
  if (clean.includes('dermat')) return 'dermatologia';
  if (clean.includes('trauma')) return 'traumatologia';
  return 'medicina_general';
}

function parseTimeToMinutes(time: string): number {
  const [hoursStr, minutesStr] = time.split(':');
  const hours = Number(hoursStr);
  const minutes = Number(minutesStr);
  return hours * 60 + minutes;
}

function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function getDayOfWeekFromDateString(date: string): number {
  const [yearStr, monthStr, dayStr] = date.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const localDate = new Date(year, month - 1, day);
  return localDate.getDay();
}

export function generateTimeSlots(
  specialist: Specialist,
  date: string,
  bookedSlots: Record<string, string>
): TimeSlot[] {
  const dayOfWeek = getDayOfWeekFromDateString(date);
  if (!specialist.workingHours.activeDays.includes(dayOfWeek)) {
    return [];
  }

  const startMinutes = parseTimeToMinutes(specialist.workingHours.startTime);
  const endMinutes = parseTimeToMinutes(specialist.workingHours.endTime);
  const duration = specialist.slotDurationMinutes;

  if (duration <= 0 || endMinutes <= startMinutes) {
    return [];
  }

  const slots: TimeSlot[] = [];
  for (let current = startMinutes; current + duration <= endMinutes; current += duration) {
    const startTime = formatMinutesToTime(current);
    const endTime = formatMinutesToTime(current + duration);
    slots.push({
      startTime,
      endTime,
      isAvailable: !bookedSlots[startTime],
    });
  }

  return slots;
}

export async function getActiveSpecialists(specialtyFilter?: string): Promise<Specialist[]> {
  try {
    const specialistsRef = collection(db, SPECIALISTS_COLLECTION);
    const snapshot = await getDocs(query(specialistsRef, where('isActive', '==', true)));

    let specialists = snapshot.docs.map((item) => ({
      ...(item.data() as Omit<Specialist, 'id'>),
      id: item.id,
    }));

    if (specialtyFilter) {
      const normalizedFilter = specialtyFilter.trim().toLowerCase();
      specialists = specialists.filter(
        (item) =>
          item.specialtyLabel.toLowerCase() === normalizedFilter ||
          item.category.toLowerCase() === normalizedFilter
      );
    }

    return specialists.sort((a, b) => a.specialtyLabel.localeCompare(b.specialtyLabel));
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible consultar el listado de especialistas.');
  }
}

export async function getAllSpecialists(): Promise<Specialist[]> {
  try {
    const snapshot = await getDocs(collection(db, SPECIALISTS_COLLECTION));
    const specialists = snapshot.docs.map((item) => ({
      ...(item.data() as Omit<Specialist, 'id'>),
      id: item.id,
    }));
    return specialists.sort((a, b) => a.specialtyLabel.localeCompare(b.specialtyLabel));
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible consultar el catálogo médico completo.');
  }
}

export async function createSpecialist(input: CreateSpecialistInput): Promise<Specialist> {
  try {
    const fullName = input.fullName.trim();
    const specialtyLabel = input.specialtyLabel.trim();
    const clinicRoom = input.clinicRoom.trim();

    if (!fullName || !specialtyLabel || !clinicRoom) {
      throw new Error('Completa el nombre del médico, especialidad y consultorio.');
    }

    const startMin = parseTimeToMinutes(input.startTime);
    const endMin = parseTimeToMinutes(input.endTime);
    if (Number.isNaN(startMin) || Number.isNaN(endMin) || endMin <= startMin) {
      throw new Error('El horario de fin debe ser mayor al horario de inicio (formato HH:mm).');
    }

    const activeDays =
      input.activeDays && input.activeDays.length > 0
        ? input.activeDays
        : [1, 2, 3, 4, 5, 6];

    const newPayload: Omit<Specialist, 'id'> = {
      fullName,
      category: normalizeCategoryFromLabel(specialtyLabel),
      specialtyLabel,
      clinicRoom,
      slotDurationMinutes: input.slotDurationMinutes > 0 ? input.slotDurationMinutes : 30,
      workingHours: {
        startTime: input.startTime.trim(),
        endTime: input.endTime.trim(),
        activeDays,
      },
      isActive: true,
      createdAt: Timestamp.now(),
    };

    const createdRef = await addDoc(collection(db, SPECIALISTS_COLLECTION), newPayload);
    return {
      ...newPayload,
      id: createdRef.id,
    };
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible registrar al especialista.');
  }
}

export async function toggleSpecialistActive(
  specialistId: string,
  isActive: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, SPECIALISTS_COLLECTION, specialistId), { isActive });
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible actualizar el estado del médico.');
  }
}

export async function deleteSpecialist(specialistId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, SPECIALISTS_COLLECTION, specialistId));
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible eliminar el registro del médico.');
  }
}

export async function getSpecialistById(specialistId: string): Promise<Specialist | null> {
  try {
    const snapshot = await getDoc(doc(db, SPECIALISTS_COLLECTION, specialistId));
    if (!snapshot.exists()) {
      return null;
    }
    return {
      ...(snapshot.data() as Omit<Specialist, 'id'>),
      id: snapshot.id,
    };
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible consultar los datos del especialista.');
  }
}

export async function syncDemoSpecialists(): Promise<SyncSpecialistsResult> {
  try {
    const existingSnap = await getDocs(collection(db, SPECIALISTS_COLLECTION));
    const existingIds = new Set(existingSnap.docs.map((item) => item.id));
    const now = Timestamp.now();

    let createdCount = 0;
    let updatedCount = 0;

    await Promise.all(
      DEMO_SPECIALISTS.map((seed) => {
        const alreadyExists = existingIds.has(seed.id);
        if (alreadyExists) {
          updatedCount += 1;
        } else {
          createdCount += 1;
        }

        const payload: Specialist = {
          id: seed.id,
          fullName: seed.fullName,
          category: seed.category,
          specialtyLabel: seed.specialtyLabel,
          clinicRoom: seed.clinicRoom,
          slotDurationMinutes: seed.slotDurationMinutes,
          workingHours: {
            startTime: seed.startTime,
            endTime: seed.endTime,
            activeDays: [0, 1, 2, 3, 4, 5, 6],
          },
          isActive: true,
          createdAt: now,
        };

        return setDoc(doc(db, SPECIALISTS_COLLECTION, seed.id), payload, { merge: true });
      })
    );

    return {
      createdCount,
      updatedCount,
      totalDemoCount: DEMO_SPECIALISTS.length,
    };
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible sincronizar el catálogo de especialistas.');
  }
}

export async function seedDefaultSpecialistsIfEmpty(): Promise<void> {
  try {
    const existing = await getDocs(collection(db, SPECIALISTS_COLLECTION));
    if (!existing.empty) {
      return;
    }
    await syncDemoSpecialists();
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible inicializar el catálogo de especialistas.');
  }
}