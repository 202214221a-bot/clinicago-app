import { Timestamp, collection, doc, getDoc, getDocs, query, setDoc, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Specialist, SpecialtyCategory, TimeSlot } from '../types';
import { mapFirestoreError } from './serviceErrors';

const SPECIALISTS_COLLECTION = 'specialists';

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

/**
 * Genera los bloques horarios de un especialista para una fecha dada,
 * marcando disponibilidad respecto a los horarios ya reservados en clinic_queue.
 */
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

/**
 * Obtiene los especialistas activos, opcionalmente filtrados por categoría médica u odontológica.
 */
export async function getActiveSpecialists(
  category?: SpecialtyCategory
): Promise<Specialist[]> {
  try {
    const specialistsRef = collection(db, SPECIALISTS_COLLECTION);
    const constraints = category
      ? [where('isActive', '==', true), where('category', '==', category)]
      : [where('isActive', '==', true)];

    const snapshot = await getDocs(query(specialistsRef, ...constraints));
    const specialists = snapshot.docs.map((item) => ({
      ...(item.data() as Omit<Specialist, 'id'>),
      id: item.id,
    }));

    return specialists.sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible consultar el listado de especialistas.');
  }
}

/**
 * Obtiene un especialista específico por su identificador.
 */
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

/**
 * Carga inicial de especialistas de demostración cuando el catálogo está vacío (solo uso de staff).
 */
export async function seedDefaultSpecialistsIfEmpty(): Promise<void> {
  try {
    const existing = await getDocs(collection(db, SPECIALISTS_COLLECTION));
    if (!existing.empty) {
      return;
    }

    const now = Timestamp.now();
    const defaults: Specialist[] = [
      {
        id: 'spec_med_01',
        fullName: 'Dra. Sofía Mendoza',
        category: 'medical',
        specialtyLabel: 'Medicina General',
        clinicRoom: 'Consultorio 102',
        slotDurationMinutes: 30,
        workingHours: {
          startTime: '08:00',
          endTime: '17:00',
          activeDays: [1, 2, 3, 4, 5, 6],
        },
        isActive: true,
        createdAt: now,
      },
      {
        id: 'spec_den_01',
        fullName: 'Dr. Andrés Paredes',
        category: 'dental',
        specialtyLabel: 'Odontología General',
        clinicRoom: 'Consultorio 204',
        slotDurationMinutes: 30,
        workingHours: {
          startTime: '09:00',
          endTime: '18:00',
          activeDays: [1, 2, 3, 4, 5, 6],
        },
        isActive: true,
        createdAt: now,
      },
    ];

    await Promise.all(
      defaults.map((specialist) =>
        setDoc(doc(db, SPECIALISTS_COLLECTION, specialist.id), specialist)
      )
    );
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible inicializar el catálogo de especialistas.');
  }
}
