import {
  bookAppointment,
  cancelAppointment,
} from '../appointmentService';
import {
  calculateTurnsAhead,
  transitionAppointmentStatus,
} from '../queueService';
import { ClinicServiceError } from '../serviceErrors';
import { Appointment, ClinicQueue, CreateAppointmentInput } from '../../types';

// --- Mock transaccional en memoria de Cloud Firestore (sin usar `any`) ---

interface MockDocRef {
  path: string;
  id: string;
}

interface MockCollectionRef {
  path: string;
}

interface MockDocumentSnapshot<T> {
  exists: () => boolean;
  data: () => T | undefined;
  id: string;
}

interface MockTransaction {
  get: <T extends Record<string, unknown>>(
    ref: MockDocRef
  ) => Promise<MockDocumentSnapshot<T>>;
  set: <T extends Record<string, unknown>>(ref: MockDocRef, data: T) => void;
  update: (ref: MockDocRef, data: Record<string, unknown>) => void;
}

interface StoredRecord {
  version: number;
  data: Record<string, unknown>;
}

const mockStore = new Map<string, StoredRecord>();
let autoIdCounter = 0;

function resetMockFirestore(): void {
  mockStore.clear();
  autoIdCounter = 0;
}

function cloneRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeMockTimestamp(ms: number) {
  return {
    seconds: Math.floor(ms / 1000),
    nanoseconds: (ms % 1000) * 1_000_000,
    toDate: () => new Date(ms),
    toMillis: () => ms,
    isEqual: (other: { toMillis?: () => number }) => other.toMillis?.() === ms,
    valueOf: () => String(ms),
    toJSON: () => ({ seconds: Math.floor(ms / 1000), nanoseconds: 0 }),
  };
}

jest.mock('../../config/firebase', () => ({
  db: { __mockDb: true },
  auth: { __mockAuth: true },
}));

jest.mock('firebase/firestore', () => {
  return {
    Timestamp: {
      now: () => makeMockTimestamp(Date.now()),
    },
    collection: (_db: unknown, path: string): MockCollectionRef => ({
      path,
    }),
    doc: (
      target: MockCollectionRef | Record<string, unknown>,
      ...segments: string[]
    ): MockDocRef => {
      if ('path' in target && typeof target.path === 'string' && segments.length === 0) {
        autoIdCounter += 1;
        const generatedId = `appt_mock_${autoIdCounter}`;
        return {
          path: `${target.path}/${generatedId}`,
          id: generatedId,
        };
      }
      const fullPath = segments.join('/');
      const id = segments[segments.length - 1] ?? '';
      return { path: fullPath, id };
    },
    runTransaction: async <T>(
      _db: unknown,
      updateFunction: (transaction: MockTransaction) => Promise<T>
    ): Promise<T> => {
      const maxAttempts = 5;

      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        const readVersions = new Map<string, number>();
        const stagedWrites = new Map<string, Record<string, unknown>>();

        const transaction: MockTransaction = {
          get: async <D extends Record<string, unknown>>(
            ref: MockDocRef
          ): Promise<MockDocumentSnapshot<D>> => {
            // Ceder un microtúnel para permitir intercalado real entre promesas concurrentes
            await Promise.resolve();
            const entry = mockStore.get(ref.path);
            if (!readVersions.has(ref.path)) {
              readVersions.set(ref.path, entry?.version ?? 0);
            }
            return {
              id: ref.id,
              exists: () => Boolean(entry),
              data: () => (entry ? cloneRecord(entry.data as D) : undefined),
            };
          },
          set: <D extends Record<string, unknown>>(ref: MockDocRef, data: D): void => {
            stagedWrites.set(ref.path, cloneRecord(data));
          },
          update: (ref: MockDocRef, partialData: Record<string, unknown>): void => {
            const base =
              stagedWrites.get(ref.path) ?? mockStore.get(ref.path)?.data ?? {};
            stagedWrites.set(ref.path, {
              ...cloneRecord(base),
              ...cloneRecord(partialData),
            });
          },
        };

        const result = await updateFunction(transaction);

        // Validar control de concurrencia optimista: si algún doc leído cambió, reintentar
        let hasConflict = false;
        for (const [path, expectedVersion] of readVersions.entries()) {
          const currentVersion = mockStore.get(path)?.version ?? 0;
          if (currentVersion !== expectedVersion) {
            hasConflict = true;
            break;
          }
        }

        if (hasConflict) {
          continue;
        }

        // Confirmar escrituras de manera atómica
        for (const [path, data] of stagedWrites.entries()) {
          const previousVersion = mockStore.get(path)?.version ?? 0;
          mockStore.set(path, {
            version: previousVersion + 1,
            data,
          });
        }

        return result;
      }

      throw new Error('Transacción abortada por contención máxima en el mock.');
    },
    onSnapshot: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
  };
});

function buildAppointmentInput(
  overrides: Partial<CreateAppointmentInput> = {}
): CreateAppointmentInput {
  return {
    patientId: 'patient_01',
    patientName: 'Lucía Ramírez',
    specialistId: 'spec_car_01',
    specialistName: 'Dr. Sebastián Paredes',
    specialtyLabel: 'Cardiología',
    clinicRoom: 'Consultorio 301',
    date: '2026-12-08',
    startTime: '09:00',
    endTime: '09:30',
    ...overrides,
  };
}

function getStoredAppointment(appointmentId: string): Appointment {
  const stored = mockStore.get(`appointments/${appointmentId}`);
  if (!stored) {
    throw new Error(`Cita no encontrada en mockStore: ${appointmentId}`);
  }
  return stored.data as unknown as Appointment;
}

function getStoredQueue(specialistId: string, date: string): ClinicQueue {
  const stored = mockStore.get(`clinic_queue/${specialistId}_${date}`);
  if (!stored) {
    throw new Error(`Cola no encontrada en mockStore: ${specialistId}_${date}`);
  }
  return stored.data as unknown as ClinicQueue;
}

describe('appointmentService & queueService — Reglas críticas de ClínicaGo', () => {
  beforeEach(() => {
    resetMockFirestore();
  });

  test('1. Reserva exitosa: crea cita programada con código CG-001 cuando el horario está libre', async () => {
    const created = await bookAppointment(buildAppointmentInput());

    expect(created.status).toBe('programada');
    expect(created.ticketCode).toBe('CG-001');
    expect(created.ticketNumber).toBe(1);
    expect(created.slotKey).toBe('spec_car_01_2026-12-08_09:00');

    const queue = getStoredQueue('spec_car_01', '2026-12-08');
    expect(queue.lastTicketNumber).toBe(1);
    expect(queue.bookedSlots['09:00']).toBe(created.id);
    expect(queue.entries).toHaveLength(1);
    expect(queue.entries[0]?.ticketCode).toBe('CG-001');
  });

  test('2. Prevención de doble reserva (concurrencia): rechaza la segunda reserva simultánea sobre el mismo bloque 09:00', async () => {
    const requestA = bookAppointment(
      buildAppointmentInput({ patientId: 'patient_A', patientName: 'Paciente A' })
    );
    const requestB = bookAppointment(
      buildAppointmentInput({ patientId: 'patient_B', patientName: 'Paciente B' })
    );

    const results = await Promise.allSettled([requestA, requestB]);
    const fulfilled = results.filter(
      (item): item is PromiseFulfilledResult<Appointment> => item.status === 'fulfilled'
    );
    const rejected = results.filter(
      (item): item is PromiseRejectedResult => item.status === 'rejected'
    );

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const winner = fulfilled[0].value;
    const error = rejected[0].reason;

    expect(error).toBeInstanceOf(ClinicServiceError);
    expect((error as ClinicServiceError).code).toBe('SLOT_ALREADY_BOOKED');

    // Confirmar que la reserva ganadora no fue sobrescrita
    const queue = getStoredQueue('spec_car_01', '2026-12-08');
    expect(queue.bookedSlots['09:00']).toBe(winner.id);
    expect(queue.lastTicketNumber).toBe(1);
    expect(queue.entries).toHaveLength(1);
  });

  test('3. Independencia multiespecialidad: permite reservar 09:00 el mismo día para especialistas distintos', async () => {
    const cardiologyAppt = await bookAppointment(
      buildAppointmentInput({
        patientId: 'patient_01',
        patientName: 'Carlos Vega',
        specialistId: 'spec_car_01',
        specialistName: 'Dr. Sebastián Paredes',
        specialtyLabel: 'Cardiología',
        clinicRoom: 'Consultorio 301',
      })
    );

    const pediatricsAppt = await bookAppointment(
      buildAppointmentInput({
        patientId: 'patient_02',
        patientName: 'Ana Sofía Morales',
        specialistId: 'spec_ped_01',
        specialistName: 'Dra. Camila Torres',
        specialtyLabel: 'Pediatría',
        clinicRoom: 'Consultorio 104',
      })
    );

    expect(cardiologyAppt.ticketCode).toBe('CG-001');
    expect(pediatricsAppt.ticketCode).toBe('CG-001');

    const cardiologyQueue = getStoredQueue('spec_car_01', '2026-12-08');
    const pediatricsQueue = getStoredQueue('spec_ped_01', '2026-12-08');

    expect(cardiologyQueue.bookedSlots['09:00']).toBe(cardiologyAppt.id);
    expect(pediatricsQueue.bookedSlots['09:00']).toBe(pediatricsAppt.id);

    // El cálculo de turnos faltantes está estrictamente aislado por especialista
    expect(
      calculateTurnsAhead(cardiologyQueue.entries, pediatricsAppt, {
        specialistId: cardiologyQueue.specialistId,
        date: cardiologyQueue.date,
      })
    ).toBe(0);
  });

  test('4. Cancelación y liberación de cupo: cancelar cita programada libera el bloque 09:00 para otro paciente', async () => {
    const firstAppt = await bookAppointment(
      buildAppointmentInput({ patientId: 'patient_01', patientName: 'Paciente Uno' })
    );

    await cancelAppointment(firstAppt.id, 'patient_01', 'patient');

    const cancelledStored = getStoredAppointment(firstAppt.id);
    expect(cancelledStored.status).toBe('cancelada');

    const queueAfterCancel = getStoredQueue('spec_car_01', '2026-12-08');
    expect(queueAfterCancel.bookedSlots['09:00']).toBeUndefined();

    // Otro paciente puede tomar el mismo bloque horario 09:00 liberado
    const secondAppt = await bookAppointment(
      buildAppointmentInput({ patientId: 'patient_02', patientName: 'Paciente Dos' })
    );

    expect(secondAppt.status).toBe('programada');
    expect(secondAppt.ticketCode).toBe('CG-002');
    expect(getStoredQueue('spec_car_01', '2026-12-08').bookedSlots['09:00']).toBe(
      secondAppt.id
    );
  });

  test('5. Máquina de estados clínicos: valida progresión programada -> en_sala -> en_atencion -> finalizada y bloquea retrocesos', async () => {
    const appointment = await bookAppointment(buildAppointmentInput());

    await transitionAppointmentStatus(appointment.id, 'en_sala', 'staff');
    expect(getStoredAppointment(appointment.id).status).toBe('en_sala');

    await transitionAppointmentStatus(appointment.id, 'en_atencion', 'staff');
    expect(getStoredAppointment(appointment.id).status).toBe('en_atencion');
    expect(getStoredQueue('spec_car_01', '2026-12-08').currentServingTicketCode).toBe(
      'CG-001'
    );

    // Retroceso inválido desde en_atencion -> en_sala debe ser rechazado
    await expect(
      transitionAppointmentStatus(appointment.id, 'en_sala', 'staff')
    ).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
    });

    await transitionAppointmentStatus(appointment.id, 'finalizada', 'staff');
    expect(getStoredAppointment(appointment.id).status).toBe('finalizada');
    expect(getStoredQueue('spec_car_01', '2026-12-08').currentServingTicketCode).toBeNull();

    // Intentar modificar una cita ya finalizada debe lanzar error
    await expect(
      transitionAppointmentStatus(appointment.id, 'en_atencion', 'staff')
    ).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
    });

    await expect(
      cancelAppointment(appointment.id, 'patient_01', 'patient')
    ).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
    });
  });
});
