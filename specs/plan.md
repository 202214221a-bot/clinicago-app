# Plan Técnico y Arquitectura (`plan.md`) — ClínicaGo

Este documento define la arquitectura técnica, estructura de carpetas, modelos de datos en Cloud Firestore, estrategia de concurrencia y tiempo real, reglas de seguridad base y variables de entorno para **ClínicaGo**, siguiendo estrictamente [`docs/project-rules.md`](../docs/project-rules.md) y [`specs/spec.md`](../specs/spec.md).

---

## 1. Estructura Exacta de Carpetas en `/src`

Todo el código fuente de la aplicación React Native + Expo (TypeScript) residirá bajo `/src` con separación estricta de capas:

```text
src/
├── config/
│   ├── env.ts                  # Lectura y validación tipada de variables EXPO_PUBLIC_*
│   ├── firebase.ts             # Inicialización única de Firebase App, Auth y Firestore
│   └── theme.ts                # Design Tokens HEX oficiales e inmutables (ClínicaGo)
├── types/
│   ├── user.ts                 # UserRole, UserProfile
│   ├── specialist.ts           # SpecialtyType, WorkingHours, Specialist
│   ├── appointment.ts          # AppointmentStatus, Appointment, CreateAppointmentInput
│   ├── queue.ts                # QueueEntry, ClinicQueue, VirtualTicketView
│   └── navigation.ts           # Parámetros tipados de rutas (Auth, Patient, Staff)
├── services/
│   ├── authService.ts          # Registro, login, logout y perfil en users/
│   ├── specialistService.ts    # Consulta de especialistas activos y cálculo de bloques
│   ├── appointmentService.ts   # Transacciones atómicas (reservar, cancelar, historial)
│   └── queueService.ts         # Listeners onSnapshot y transiciones de estado del staff
├── hooks/
│   ├── useAuth.ts              # Estado de sesión, rol activo y acciones de auth
│   ├── useSpecialists.ts       # Listado y filtrado de especialistas médicos/odontológicos
│   ├── useAvailableSlots.ts    # Suscripción en vivo de bloques libres/ocupados por fecha
│   ├── useVirtualQueue.ts      # Ticket digital del paciente y cálculo de turnos faltantes
│   ├── useStaffAgenda.ts       # Agenda diaria y acciones de avance de estado para staff
│   └── useNetworkStatus.ts     # Detección de conectividad y estado de sincronización
├── components/
│   ├── common/
│   │   ├── AppButton.tsx       # Botón primario/secundario/peligro con Design Tokens
│   │   ├── StatusBadge.tsx     # Etiqueta visual de AppointmentStatus en español
│   │   ├── OfflineBanner.tsx   # Banner Ámbar (#F59E0B) ante pérdida temporal de red
│   │   └── ScreenContainer.tsx # Contenedor base con fondo #F8FAFC y safe areas
│   ├── patient/
│   │   ├── SpecialistCard.tsx  # Tarjeta de especialista médico/odontológico
│   │   ├── TimeSlotGrid.tsx    # Selector de bloques horarios disponibles vs ocupados
│   │   └── DigitalTicketCard.tsx # Tarjeta #FFFFFF con ticket y turnos faltantes
│   └── staff/
│       └── QueueAppointmentRow.tsx # Fila de agenda diaria con acciones de transición válidas
└── screens/
    ├── auth/
    │   ├── LoginScreen.tsx     # Inicio de sesión
    │   └── RegisterScreen.tsx  # Registro con selección de rol (patient / staff)
    ├── patient/
    │   ├── BookAppointmentScreen.tsx # Selección de especialidad, especialista y bloque
    │   ├── LiveTicketScreen.tsx      # Ticket digital y fila virtual en tiempo real
    │   └── HistoryScreen.tsx         # Historial de citas del paciente
    └── staff/
        └── StaffDashboardScreen.tsx  # Agenda diaria y control de fila virtual
```

> **Regla arquitectónica clave:** Ningún archivo dentro de `src/screens/` ni `src/components/` importará `firebase/*`. Toda comunicación con Firebase Auth y Cloud Firestore pasará exclusivamente por `src/services/` y se consumirá mediante `src/hooks/`.

---

## 2. Esquema de Colecciones en Cloud Firestore y Tipos TypeScript

Se definen exactamente cuatro colecciones raíz en Cloud Firestore: `users`, `specialists`, `appointments` y `clinic_queue`.

### 2.1 Colección `users/{uid}`
Almacena el perfil autenticado y el rol del usuario.

```typescript
// src/types/user.ts
import { Timestamp } from 'firebase/firestore';

export type UserRole = 'patient' | 'staff';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  specialistId?: string; // Opcional cuando el staff está vinculado a un especialista
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 2.2 Colección `specialists/{specialistId}`
Catálogo de profesionales médicos y odontológicos disponibles para reserva.

```typescript
// src/types/specialist.ts
import { Timestamp } from 'firebase/firestore';

export type SpecialtyCategory = 'medical' | 'dental';

export interface WorkingHours {
  startTime: string; // Formato "HH:mm", ej. "08:00"
  endTime: string;   // Formato "HH:mm", ej. "17:00"
  activeDays: number[]; // 0 (Dom) a 6 (Sáb)
}

export interface Specialist {
  id: string;
  fullName: string;
  category: SpecialtyCategory;
  specialtyLabel: string; // Ej. "Odontología General", "Medicina General"
  clinicRoom: string;     // Ej. "Consultorio 204"
  slotDurationMinutes: number; // Ej. 30
  workingHours: WorkingHours;
  isActive: boolean;
  createdAt: Timestamp;
}
```

### 2.3 Colección `appointments/{appointmentId}`
Registro completo de cada cita reservada (fuente de verdad para historial del paciente y agenda del personal).

```typescript
// src/types/appointment.ts
import { Timestamp } from 'firebase/firestore';

export type AppointmentStatus =
  | 'programada'
  | 'en_sala'
  | 'en_atencion'
  | 'finalizada'
  | 'ausente'
  | 'cancelada';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  specialistId: string;
  specialistName: string;
  specialtyLabel: string;
  clinicRoom: string;
  date: string;       // Formato "YYYY-MM-DD"
  startTime: string;  // Formato "HH:mm"
  endTime: string;    // Formato "HH:mm"
  slotKey: string;    // Clave determinística: `${specialistId}_${date}_${startTime}`
  ticketNumber: number; // Correlativo diario (ej. 1, 2, 3...)
  ticketCode: string;   // Representación visible (ej. "T-001")
  status: AppointmentStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### 2.4 Colección `clinic_queue/{queueId}`
Documento diario por especialista cuyo ID es determinístico: `queueId = ${specialistId}_${date}` (ejemplo: `spec_01_2026-12-07`). Centraliza el bloqueo atómico de horarios y el estado vivo de la fila virtual.

```typescript
// src/types/queue.ts
import { Timestamp } from 'firebase/firestore';
import { AppointmentStatus } from './appointment';

export interface QueueEntry {
  appointmentId: string;
  patientId: string;
  ticketNumber: number;
  ticketCode: string;
  startTime: string; // "HH:mm"
  status: AppointmentStatus;
}

export interface ClinicQueue {
  id: string; // `${specialistId}_${date}`
  specialistId: string;
  date: string; // "YYYY-MM-DD"
  // Mapa "HH:mm" -> appointmentId para evitar doble reserva atómicamente
  bookedSlots: Record<string, string>;
  lastTicketNumber: number;
  currentServingAppointmentId: string | null;
  currentServingTicketCode: string | null;
  // Entradas del día ordenadas por horario/ticket; sin datos personales sensibles
  entries: QueueEntry[];
  updatedAt: Timestamp;
}

export interface VirtualTicketView {
  appointment: Appointment;
  turnsAhead: number;
  currentServingTicketCode: string | null;
  isFromCache: boolean;
}
```

---

## 3. Estrategia de Transacciones Atómicas y Tiempo Real

### 3.1 Reserva sin Colisiones (`runTransaction`)
Para prevenir que dos pacientes reserven el mismo bloque horario de forma concurrente:

1. El servicio construye la referencia determinística `queueRef = doc(db, 'clinic_queue', '${specialistId}_${date}')` y un nuevo `appointmentRef = doc(collection(db, 'appointments'))`.
2. Dentro de `runTransaction(db, async (transaction) => { ... })`:
   - Se lee `queueSnap = await transaction.get(queueRef)`.
   - Si el documento existe, se valida `queueData.bookedSlots[startTime]`. Si ya contiene un `appointmentId`, la transacción lanza un error tipado (`SLOT_ALREADY_BOOKED`) y aborta sin escribir datos.
   - Si está libre (o `queueSnap` aún no existe), se incrementa `nextTicketNumber = (lastTicketNumber ?? 0) + 1`, se genera `ticketCode` (ej. `T-004`), se inserta `bookedSlots[startTime] = appointmentRef.id` y se agrega el `QueueEntry` en orden por `startTime`.
   - Se ejecuta `transaction.set(appointmentRef, newAppointment)` y `transaction.set(queueRef, updatedQueue, { merge: true })` de manera atómica.
3. Si dos clientes ejecutan la transacción en el mismo instante, Firestore aplica control de concurrencia optimista sobre `queueRef`: el primero confirma y el segundo reintenta leyendo el nuevo estado donde `bookedSlots[startTime]` ya está ocupado, abortando limpiamente.

### 3.2 Avance de Estado por el Personal (`runTransaction`)
La función `transitionAppointmentStatus(appointmentId, nextStatus)` en `queueService.ts`:
1. Lee `appointmentRef` y `queueRef` dentro de `runTransaction`.
2. Valida en memoria mediante un mapa estricto de transiciones permitidas (`ALLOWED_TRANSITIONS[currentStatus].includes(nextStatus)`). Si no es válida, aborta con `INVALID_STATUS_TRANSITION`.
3. Actualiza `status` en `appointments/{appointmentId}` y en el elemento correspondiente de `clinic_queue/{queueId}.entries`.
4. Si `nextStatus === 'en_atencion'`, actualiza `currentServingAppointmentId` y `currentServingTicketCode`. Si pasa a `finalizada` o `ausente` y era el turno en atención actual, limpia ambos punteros.

### 3.3 Cancelación de Turno en Cola (`runTransaction`)
La función `cancelAppointment(appointmentId, requesterId, requesterRole)`:
1. Verifica que el solicitante sea el dueño (`patientId === requesterId`) o `staff`.
2. Valida que el estado actual sea `programada` o `en_sala`.
3. Cambia `status` a `'cancelada'`, elimina la clave `bookedSlots[startTime]` en `clinic_queue` (usando `deleteField()` o reconstruyendo el mapa en transacción) para liberar el bloque horario, y actualiza la entrada en `entries` para excluirla del cálculo de turnos activos.

### 3.4 Listeners en Tiempo Real (`onSnapshot`) y Cálculo de Turnos Faltantes
- **Vista de disponibilidad (`useAvailableSlots`):** Suscripción `onSnapshot` al documento `clinic_queue/${specialistId}_${date}` para reflejar en vivo `Object.keys(bookedSlots)`.
- **Vista de ticket del paciente (`useVirtualQueue`):**
  - Suscripción `onSnapshot` a la cita activa del paciente (`appointments` filtrado por `patientId` y estado activo) y al documento `clinic_queue/${specialistId}_${date}` con `{ includeMetadataChanges: true }`.
  - **Cálculo de `turnsAhead`:** Se filtran las entradas en `clinic_queue.entries` con `status` en `['programada', 'en_sala']` cuyo orden (`startTime` / `ticketNumber`) sea estrictamente anterior al ticket del paciente. Si la cita del paciente ya está `en_atencion`, `turnsAhead = 0`.
  - **Desconexión temporal:** Se evalúa `snapshot.metadata.fromCache` junto con el estado de red en `useNetworkStatus` para mostrar `<OfflineBanner />` cuando falte conectividad y bloquear mutaciones transaccionales hasta recuperar la conexión.
  - **Limpieza:** Todo `useEffect` retorna la función `unsubscribe()` de `onSnapshot` para evitar fugas de memoria.

---

## 4. Reglas de Seguridad Base (`firestore.rules`)

Propuesta base que se implementará en `firestore.rules` al iniciar la fase de implementación:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function userDoc() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    function isStaff() {
      return isSignedIn() && userDoc().role == 'staff';
    }

    function isPatient() {
      return isSignedIn() && userDoc().role == 'patient';
    }

    function isOwner(uid) {
      return isSignedIn() && request.auth.uid == uid;
    }

    // Perfiles de usuario: protección contra escalación de rol
    match /users/{uid} {
      allow read: if isOwner(uid) || isStaff();
      allow create: if isOwner(uid)
        && request.resource.data.uid == uid
        && request.resource.data.role in ['patient', 'staff'];
      allow update: if isOwner(uid)
        && request.resource.data.uid == resource.data.uid
        && request.resource.data.role == resource.data.role;
      allow delete: if false;
    }

    // Especialistas: lectura autenticada, administración exclusiva de staff
    match /specialists/{specialistId} {
      allow read: if isSignedIn();
      allow create, update, delete: if isStaff();
    }

    // Citas: aislamiento por propietario para patient; gestión para staff
    match /appointments/{appointmentId} {
      allow read: if isStaff() || (isSignedIn() && resource.data.patientId == request.auth.uid);

      allow create: if isSignedIn()
        && (isStaff() || (
          request.resource.data.patientId == request.auth.uid
          && request.resource.data.status == 'programada'
        ));

      allow update: if isStaff() || (
        isPatient()
        && resource.data.patientId == request.auth.uid
        && resource.data.status in ['programada', 'en_sala']
        && request.resource.data.status == 'cancelada'
        && request.resource.data.patientId == resource.data.patientId
        && request.resource.data.specialistId == resource.data.specialistId
        && request.resource.data.date == resource.data.date
        && request.resource.data.startTime == resource.data.startTime
        && request.resource.data.ticketNumber == resource.data.ticketNumber
      );

      allow delete: if false;
    }

    // Cola diaria: lectura autenticada sin PII; creación/actualización controlada
    match /clinic_queue/{queueId} {
      allow read: if isSignedIn();
      allow create: if isStaff() || (
        isPatient()
        && request.resource.data.specialistId is string
        && request.resource.data.date is string
        && request.resource.data.keys().hasOnly([
          'id',
          'specialistId',
          'date',
          'bookedSlots',
          'lastTicketNumber',
          'currentServingAppointmentId',
          'currentServingTicketCode',
          'entries',
          'updatedAt'
        ])
      );
      allow update: if isStaff() || (
        isPatient()
        && request.resource.data.specialistId == resource.data.specialistId
        && request.resource.data.date == resource.data.date
        && request.resource.data.diff(resource.data).affectedKeys()
          .hasOnly(['bookedSlots', 'lastTicketNumber', 'entries', 'updatedAt'])
      );
      allow delete: if false;
    }
  }
}
```

> **Nota de endurecimiento:** Para entornos productivos, el alta del rol `staff` y la escritura directa en `clinic_queue` por parte de `patient` pueden migrarse a Cloud Functions o Custom Claims sin alterar los contratos de `src/types/`. Para el MVP cliente-Firestore de ClínicaGo, `clinic_queue` nunca almacenará correos, teléfonos ni notas clínicas.

---

## 5. Variables de Entorno Requeridas (`.env.example`)

Las credenciales públicas del SDK cliente de Firebase en Expo se declararán en `.env.example` (sin secretos reales) y se cargarán localmente en `.env` (ignorado por Git):

```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

---

## 6. Design Tokens Oficiales (`src/config/theme.ts`)

| Token | Valor HEX | Aplicación en UI |
| :--- | :--- | :--- |
| `primary` | `#0284C7` | Botones principales, encabezados activos, enlaces |
| `secondary` | `#10B981` | Horarios disponibles, confirmación, `"Es tu turno"` |
| `accent` | `#F59E0B` | Contador de turnos faltantes, fila activa, banner offline |
| `background` | `#F8FAFC` | Fondo general de pantallas |
| `surface` | `#FFFFFF` | Tarjetas, ticket digital, filas de agenda |
| `text` | `#0F172A` | Títulos y texto principal |
| `error` | `#EF4444` | Mensajes de error, estado `ausente` / `cancelada` |
