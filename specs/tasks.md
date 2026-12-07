# Desglose de Tareas Ejecutables (`tasks.md`) — ClínicaGo

Este documento desglosa la implementación de **ClínicaGo** en tareas atómicas, ordenadas por dependencias y verificables, en estricto cumplimiento de [`docs/project-rules.md`](../docs/project-rules.md), [`specs/spec.md`](../specs/spec.md) y [`specs/plan.md`](../specs/plan.md).

> **Compuerta SDD (Gate 06):** Ninguna tarea de este documento podrá ejecutarse dentro de `/src` hasta contar con la aprobación explícita de este archivo (`specs/tasks.md`).

---

## Mapa de Dependencias por Fases

```text
Fase 1 (Base Expo, Config, Seguridad y Design Tokens)
   │
   ▼
Fase 2 (Tipos TS, Firebase SDK, Servicios Atómicos y Tiempo Real + Hooks)
   │
   ▼
Fase 3 (Componentes UI y Pantallas para patient y staff + Navegación)
   │
   ▼
Fase 4 (Pruebas de Integración, Validación Gherkin y docs/walkthrough.md)
```

---

## Fase 1: Inicialización de Proyecto Expo (TypeScript), Estructura Modular, Design Tokens y Seguridad Base

### T1.1 — Inicializar proyecto Expo con TypeScript estricto y dependencias base
- **Depende de:** Aprobación de Gate 06.
- **Alcance:**
  - Inicializar el proyecto Expo (React Native + TypeScript) en la raíz del repositorio (`package.json`, `tsconfig.json`, `app.json`, `App.tsx`).
  - Configurar `tsconfig.json` con `"strict": true` y prohibición de `any` implícito (`noImplicitAny: true`).
  - Instalar dependencias oficiales necesarias: `firebase`, `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `react-native-screens`, `react-native-safe-area-context`, `@react-native-community/netinfo` (o equivalente compatible con Expo para estado de red).
  - Asegurar que `.gitignore` excluya `.env`, `.env.local`, `node_modules/`, `.expo/` y artefactos generados.
- **Trazabilidad:** `project-rules.md` (§1, §4, §6.1).
- **Criterio de verificación:** `npx tsc --noEmit` finaliza sin errores y el proyecto inicia correctamente con `npx expo start`.

### T1.2 — Crear la estructura exacta de subcarpetas modulares bajo `/src`
- **Depende de:** T1.1.
- **Alcance:**
  - Crear la jerarquía de directorios definida en `plan.md` (§1):
    - `src/config/`
    - `src/types/`
    - `src/services/`
    - `src/hooks/`
    - `src/components/common/`, `src/components/patient/`, `src/components/staff/`
    - `src/screens/auth/`, `src/screens/patient/`, `src/screens/staff/`
- **Trazabilidad:** `project-rules.md` (§4), `plan.md` (§1).
- **Criterio de verificación:** Todas las carpetas existen exactamente según el árbol de `plan.md` (§1).

### T1.3 — Definir `.env.example` y tipado/validación de entorno (`src/config/env.ts`)
- **Depende de:** T1.2.
- **Alcance:**
  - Crear `.env.example` en la raíz con las 6 variables `EXPO_PUBLIC_FIREBASE_*` definidas en `plan.md` (§5) sin secretos reales.
  - Implementar `src/config/env.ts` para leer y validar en tiempo de ejecución las variables `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID`, `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` y `EXPO_PUBLIC_FIREBASE_APP_ID`, lanzando un error descriptivo si falta alguna requerida.
- **Trazabilidad:** `project-rules.md` (§6.1), `plan.md` (§1, §5).
- **Criterio de verificación:** `.env.example` contiene las 6 llaves exactas; `env.ts` exporta un objeto tipado `firebaseEnv` sin `any` y `.env` permanece ignorado por Git.

### T1.4 — Implementar Design Tokens oficiales inmutables (`src/config/theme.ts`)
- **Depende de:** T1.2.
- **Alcance:**
  - Crear `src/config/theme.ts` centralizando los colores oficiales de ClínicaGo:
    - `primary`: `#0284C7` (Azul Clínico)
    - `secondary`: `#10B981` (Verde Salud)
    - `accent`: `#F59E0B` (Ámbar — fila activa / turnos faltantes / offline)
    - `background`: `#F8FAFC`
    - `surface`: `#FFFFFF`
    - `text`: `#0F172A`
    - `error`: `#EF4444`
  - Exportar escalas tipográficas, espaciados y radios consistentes usando `as const` para impedir mutaciones o colores ad-hoc en UI.
- **Trazabilidad:** `project-rules.md` (§5), `plan.md` (§6).
- **Criterio de verificación:** `src/config/theme.ts` exporta exactamente los 7 valores HEX oficiales y compila con tipado estricto.

### T1.5 — Implementar reglas de seguridad en Cloud Firestore (`firestore.rules`)
- **Depende de:** T1.1.
- **Alcance:**
  - Crear `firestore.rules` en la raíz siguiendo la especificación de `plan.md` (§4):
    - Helpers `isSignedIn()`, `userDoc()`, `isStaff()`, `isPatient()`, `isOwner(uid)`.
    - Reglas para `users/{uid}` impidiendo auto-escalación de `role` en actualizaciones y bloqueando `delete`.
    - Reglas para `specialists/{specialistId}` con lectura autenticada y escritura exclusiva para `staff`.
    - Reglas para `appointments/{appointmentId}` con aislamiento por propietario (`patientId == request.auth.uid`) y cancelación limitada a estados `programada` o `en_sala` para `patient`, y gestión completa de transiciones para `staff`.
    - Reglas para `clinic_queue/{queueId}` sin datos personales sensibles, permitiendo actualización acotada de campos de cola (`bookedSlots`, `lastTicketNumber`, `entries`, `updatedAt`).
- **Trazabilidad:** `project-rules.md` (§6.2–§6.4), `spec.md` (HU-01, HU-04), `plan.md` (§4).
- **Criterio de verificación:** Archivo `firestore.rules` válido sintácticamente y listo para pruebas con Firebase Emulator Suite o despliegue en Firebase.

---

## Fase 2: Modelos TypeScript (`/src/types`), Configuración Firebase (`/src/config`), Servicios Core y Hooks

### T2.1 — Definir contratos y tipos de dominio en `/src/types`
- **Depende de:** T1.2.
- **Alcance:**
  - `src/types/user.ts`: `UserRole` (`'patient' | 'staff'`), `UserProfile`, credenciales de registro/login.
  - `src/types/specialist.ts`: `SpecialtyCategory` (`'medical' | 'dental'`), `WorkingHours`, `Specialist`, `TimeSlot`.
  - `src/types/appointment.ts`: `AppointmentStatus` (`'programada' | 'en_sala' | 'en_atencion' | 'finalizada' | 'ausente' | 'cancelada'`), `Appointment`, `CreateAppointmentInput`, mapa de transiciones válidas `ALLOWED_TRANSITIONS`.
  - `src/types/queue.ts`: `QueueEntry`, `ClinicQueue`, `VirtualTicketView`.
  - `src/types/navigation.ts`: tipos de rutas para `AuthStack`, `PatientTabParamList` y `StaffStackParamList`.
- **Trazabilidad:** `project-rules.md` (§4), `spec.md` (§1), `plan.md` (§1, §2).
- **Criterio de verificación:** Todos los archivos en `src/types/` compilan sin `any` bajo `npx tsc --noEmit` y coinciden campo por campo con `plan.md` (§2).

### T2.2 — Configurar inicialización única de Firebase (`src/config/firebase.ts`)
- **Depende de:** T1.3, T2.1.
- **Alcance:**
  - Inicializar de forma idempotente `FirebaseApp` (`getApps().length ? getApp() : initializeApp(...)`), `Auth` (con persistencia adecuada para React Native / Expo) y `Firestore`.
  - Exportar únicamente `firebaseApp`, `auth` y `db` para ser consumidos de forma exclusiva por `src/services/`.
- **Trazabilidad:** `project-rules.md` (§4), `plan.md` (§1).
- **Criterio de verificación:** `src/config/firebase.ts` compila sin errores y ningún archivo fuera de `src/services/` y `src/config/` importa `firebase/*`.

### T2.3 — Implementar servicio de autenticación y perfiles (`src/services/authService.ts`)
- **Depende de:** T2.1, T2.2.
- **Alcance:**
  - Implementar `registerUser`, `loginUser`, `logoutUser`, `getUserProfile` y suscripción `subscribeToAuthState`.
  - Al registrar, crear la cuenta en Firebase Auth y persistir `users/{uid}` en Firestore con `role` (`'patient'` o `'staff'`), `fullName`, `email`, `createdAt` y `updatedAt`.
  - Traducir errores conocidos de Firebase Auth (`auth/invalid-credential`, `auth/email-already-in-use`, `auth/wrong-password`, `auth/user-not-found`, `auth/network-request-failed`) a mensajes claros en español sin exponer trazas técnicas internas.
- **Trazabilidad:** `spec.md` (HU-01: Escenarios 1.1–1.4), `plan.md` (§1, §2.1).
- **Criterio de verificación:** Altas con `patient` y `staff` crean perfil en `users/{uid}`; credenciales inválidas devuelven error tipado en español.

### T2.4 — Implementar servicio de especialistas y cálculo de bloques horarios (`src/services/specialistService.ts`)
- **Depende de:** T2.1, T2.2.
- **Alcance:**
  - Implementar `getActiveSpecialists(category?)` consultando `specialists` con `isActive === true`.
  - Implementar utilidad pura `generateTimeSlots(specialist, date, bookedSlots)` que genere los bloques `"HH:mm"` entre `workingHours.startTime` y `workingHours.endTime` según `slotDurationMinutes` y `workingHours.activeDays`, marcando disponibilidad contra `bookedSlots`.
  - Incluir función de carga inicial/semilla controlada (`seedDefaultSpecialistsIfEmpty` o script de respaldo) para pruebas de desarrollo si la colección está vacía (documentando comentarios en español).
- **Trazabilidad:** `spec.md` (HU-02: Escenario 2.1), `plan.md` (§1, §2.2).
- **Criterio de verificación:** Dada una jornada (`08:00`–`12:00`, 30 min) y `bookedSlots`, retorna bloques ordenados con estado `available` / `occupied` correcto.

### T2.5 — Implementar servicio de citas con reservas y cancelaciones atómicas (`src/services/appointmentService.ts`)
- **Depende de:** T2.1, T2.2.
- **Alcance:**
  - Implementar `bookAppointment(input)` usando `runTransaction(db, ...)`:
    - Leer `clinic_queue/${specialistId}_${date}`.
    - Validar si `bookedSlots[startTime]` ya está ocupado; de ser así, abortar con código `SLOT_ALREADY_BOOKED` y mensaje `"Este horario acaba de ser reservado. Por favor, elige otro bloque disponible."`.
    - Calcular `nextTicketNumber = lastTicketNumber + 1` y `ticketCode` (`T-001`, `T-002`, etc.).
    - Crear `appointments/{appointmentId}` con `status: 'programada'` y actualizar atómicamente `clinic_queue/{queueId}` (`bookedSlots`, `lastTicketNumber`, `entries` ordenados por `startTime`, `updatedAt`).
  - Implementar `cancelAppointment(appointmentId, requesterId, requesterRole)` usando `runTransaction(db, ...)`:
    - Verificar propiedad (`patientId === requesterId`) o rol `'staff'`.
    - Validar que el estado actual sea `'programada'` o `'en_sala'`; si es `'en_atencion'` o terminal, rechazar con error descriptivo en español.
    - Actualizar cita a `'cancelada'`, eliminar `bookedSlots[startTime]` en `clinic_queue` para liberar el bloque horario y actualizar la entrada en `entries`.
  - Implementar `subscribeToPatientHistory(patientId, onUpdate, onError)` con `onSnapshot` ordenado cronológicamente y `subscribeToActivePatientAppointment(patientId, date, onUpdate, onError)`.
- **Trazabilidad:** `spec.md` (HU-02: Escenarios 2.2–2.4; CB-01; CB-02; CB-03), `plan.md` (§3.1, §3.3).
- **Criterio de verificación:** Dos llamadas concurrentes a `bookAppointment` sobre el mismo `specialistId`, `date` y `startTime` solo crean una cita; la segunda falla con `SLOT_ALREADY_BOOKED`. Cancelar libera el slot en `bookedSlots`.

### T2.6 — Implementar servicio de fila virtual en tiempo real y transiciones del personal (`src/services/queueService.ts`)
- **Depende de:** T2.1, T2.2.
- **Alcance:**
  - Implementar `subscribeToClinicQueue(specialistId, date, onUpdate, onError)` usando `onSnapshot(queueRef, { includeMetadataChanges: true }, ...)` retornando función `unsubscribe()` y propagando `isFromCache`.
  - Implementar función pura `calculateTurnsAhead(entries, appointment)`:
    - Si `appointment.status === 'en_atencion'`, retorna `0`.
    - Contar entradas en `['programada', 'en_sala']` estrictamente anteriores por `startTime` / `ticketNumber`.
  - Implementar `subscribeToDailyAgenda(specialistId, date, onUpdate, onError)` para el panel de `staff`.
  - Implementar `transitionAppointmentStatus(appointmentId, nextStatus, actorRole)` con `runTransaction`:
    - Exigir `actorRole === 'staff'`.
    - Validar la transición contra la máquina de estados (`programada` → `en_sala` / `ausente` / `cancelada`; `en_sala` → `en_atencion` / `ausente` / `cancelada`; `en_atencion` → `finalizada`; estados terminales bloqueados).
    - Actualizar atómicamente `appointments/{appointmentId}` y `clinic_queue/{queueId}` (incluyendo `currentServingAppointmentId` y `currentServingTicketCode` al pasar a `en_atencion`, y limpiándolos al pasar a `finalizada` o `ausente`).
  - Detectar fallas de red en operaciones críticas lanzando mensaje `"No hay conexión en este momento. Verifica tu internet e inténtalo nuevamente"`.
- **Trazabilidad:** `spec.md` (HU-03; HU-04; CB-01; CB-03), `plan.md` (§3.2, §3.4).
- **Criterio de verificación:** Transiciones inválidas lanzan `INVALID_STATUS_TRANSITION`; el cálculo de `turnsAhead` decrece al pasar citas previas a `en_atencion`, `finalizada`, `ausente` o `cancelada`.

### T2.7 — Implementar Custom Hooks en `/src/hooks` como puente exclusivo hacia la UI
- **Depende de:** T2.3, T2.4, T2.5, T2.6.
- **Alcance:**
  - `src/hooks/useAuth.ts`: expone `user`, `profile`, `role`, `loading`, `error`, `login`, `register`, `logout` (y contexto global `AuthProvider` si aplica).
  - `src/hooks/useNetworkStatus.ts`: monitorea conectividad del dispositivo (`isConnected`, `isOffline`).
  - `src/hooks/useSpecialists.ts`: carga y filtra especialistas por `'medical' | 'dental'`.
  - `src/hooks/useAvailableSlots.ts`: combina `specialistService` + `onSnapshot` de `clinic_queue` con limpieza `unsubscribe()`.
  - `src/hooks/useVirtualQueue.ts`: suscribe en tiempo real a la cita activa del paciente y a `clinic_queue`, exponiendo `VirtualTicketView` (`turnsAhead`, `currentServingTicketCode`, `isFromCache`) y acción `cancelActiveAppointment`.
  - `src/hooks/useStaffAgenda.ts`: suscribe a la agenda diaria del especialista seleccionado y expone acciones tipadas (`checkIn`, `callToConsultation`, `finishAttention`, `markAbsent`, `cancelByStaff`).
- **Trazabilidad:** `project-rules.md` (§4), `plan.md` (§1, §3.4).
- **Criterio de verificación:** Ningún hook deja listeners `onSnapshot` abiertos al desmontarse; la UI puede consumir estado completo sin importar `firebase/*`.

---

## Fase 3: Pantallas y Componentes UI (`#0284C7`, `#10B981`, `#F59E0B`) para `patient` y `staff`

### T3.1 — Implementar componentes comunes reutilizables (`src/components/common/*`)
- **Depende de:** T1.4, T2.1, T2.7.
- **Alcance:**
  - `ScreenContainer.tsx`: fondo `#F8FAFC` (`theme.colors.background`), manejo de `SafeAreaView` y espacio para banner offline.
  - `AppButton.tsx`: variantes `primary` (`#0284C7`), `secondary` (`#10B981`), `danger` (`#EF4444`) y `outline`, estados `loading` y `disabled`, textos en español.
  - `StatusBadge.tsx`: etiquetas legibles en español (`Programada`, `En sala`, `En atención`, `Finalizada`, `Ausente`, `Cancelada`) usando estrictamente tokens oficiales (`#0284C7`, `#F59E0B`, `#10B981`, `#EF4444`, `#0F172A`).
  - `OfflineBanner.tsx`: banner discreto en `#F59E0B` con el texto `"Sin conexión — mostrando última actualización"`.
- **Trazabilidad:** `project-rules.md` (§3, §4, §5), `spec.md` (CB-03), `plan.md` (§1, §6).
- **Criterio de verificación:** Cero colores hardcodeados fuera de `src/config/theme.ts`; cero importaciones de `firebase/*`.

### T3.2 — Implementar pantallas de autenticación (`LoginScreen.tsx` y `RegisterScreen.tsx`)
- **Depende de:** T2.7, T3.1.
- **Alcance:**
  - `src/screens/auth/LoginScreen.tsx`: formulario en español (correo, contraseña), validación local, manejo de errores en `#EF4444` y enlace a registro.
  - `src/screens/auth/RegisterScreen.tsx`: formulario con nombre completo, correo, contraseña y selector explícito de rol (`Paciente` → `'patient'` / `Personal Médico o Recepción` → `'staff'`), feedback visual con `#0284C7` y `#10B981`.
- **Trazabilidad:** `spec.md` (HU-01: Escenarios 1.1–1.4), `plan.md` (§1).
- **Criterio de verificación:** Permite crear usuarios `patient` y `staff`, muestra errores en `#EF4444` ante credenciales inválidas y redirige según el rol autenticado.

### T3.3 — Implementar componentes de paciente (`src/components/patient/*`)
- **Depende de:** T1.4, T2.1, T3.1.
- **Alcance:**
  - `SpecialistCard.tsx`: tarjeta `#FFFFFF` mostrando nombre del especialista, especialidad (`Medicina` / `Odontología`), consultorio y estado seleccionado con borde `#0284C7`.
  - `TimeSlotGrid.tsx`: grilla de bloques `"HH:mm"` diferenciando disponibles (`#10B981` / `#0284C7`), seleccionado (`#0284C7`) y ocupados (deshabilitados visualmente).
  - `DigitalTicketCard.tsx`: tarjeta `#FFFFFF` sobre fondo `#F8FAFC` con código de ticket (`T-001`), especialista, horario, `StatusBadge`, turno actual en atención y contador destacado `turnsAhead` en `#F59E0B` (o mensaje `"Es tu turno — pasa a consulta"` en `#10B981` cuando `status === 'en_atencion'`).
- **Trazabilidad:** `spec.md` (HU-02, HU-03), `plan.md` (§1, §6).
- **Criterio de verificación:** Todos los textos están en español, cumplen la paleta oficial y las tarjetas operan únicamente con props tipadas.

### T3.4 — Implementar pantallas de paciente (`BookAppointmentScreen.tsx`, `LiveTicketScreen.tsx`, `HistoryScreen.tsx`)
- **Depende de:** T2.7, T3.1, T3.3.
- **Alcance:**
  - `src/screens/patient/BookAppointmentScreen.tsx`: filtro por categoría (`Médica` / `Odontológica`), selección de especialista, selector de fecha (día actual y próximos días válidos), `TimeSlotGrid`, botón `"Confirmar reserva"`, bloqueo ante pérdida de red (CB-03), manejo de conflicto concurrente (CB-02) y navegación directa al ticket tras confirmar.
  - `src/screens/patient/LiveTicketScreen.tsx`: escucha en tiempo real mediante `useVirtualQueue`, renderiza `OfflineBanner` si aplica, `DigitalTicketCard` y botón `"Cancelar cita"` con confirmación para estados `programada` o `en_sala` (CB-01).
  - `src/screens/patient/HistoryScreen.tsx`: listado cronológico de citas del paciente con especialista, fecha, horario, ticket y `StatusBadge`.
- **Trazabilidad:** `spec.md` (HU-02, HU-03, CB-01, CB-02, CB-03), `plan.md` (§1).
- **Criterio de verificación:** El paciente puede reservar, ver su contador `turnsAhead` actualizarse sin recargar, cancelar su cita en cola y consultar su historial.

### T3.5 — Implementar componente y pantalla del panel clínico (`QueueAppointmentRow.tsx` y `StaffDashboardScreen.tsx`)
- **Depende de:** T2.7, T3.1.
- **Alcance:**
  - `src/components/staff/QueueAppointmentRow.tsx`: fila `#FFFFFF` con código de ticket, hora, nombre del paciente, `StatusBadge` y botones contextuales únicamente para transiciones válidas:
    - Desde `programada`: `"Registrar llegada"` (`en_sala`), `"Marcar ausente"` (`ausente`), `"Cancelar"` (`cancelada`).
    - Desde `en_sala`: `"Llamar a consulta"` (`en_atencion`), `"Marcar ausente"` (`ausente`), `"Cancelar"` (`cancelada`).
    - Desde `en_atencion`: `"Finalizar atención"` (`finalizada`).
    - Estados terminales (`finalizada`, `ausente`, `cancelada`): sin botones de avance.
  - `src/screens/staff/StaffDashboardScreen.tsx`: selector de fecha y especialista, resumen numérico de cola del día (en espera / en atención / finalizadas), `OfflineBanner` si aplica, y listado en vivo con `useStaffAgenda` y feedback de error en `#EF4444`.
- **Trazabilidad:** `spec.md` (HU-04: Escenarios 4.1–4.4; CB-01; CB-03), `plan.md` (§1).
- **Criterio de verificación:** Solo muestra acciones permitidas según `AppointmentStatus`, ejecuta transiciones atómicas y refleja cambios en tiempo real.

### T3.6 — Configurar navegación por rol y punto de entrada (`App.tsx`)
- **Depende de:** T3.2, T3.4, T3.5.
- **Alcance:**
  - Configurar `NavigationContainer` con enrutamiento condicional según `useAuth()`:
    - No autenticado → `AuthStack` (`LoginScreen`, `RegisterScreen`).
    - Autenticado con `role === 'patient'` → `PatientTabs` (`Reservar`, `Ticket en Vivo`, `Historial`, más acción de cerrar sesión).
    - Autenticado con `role === 'staff'` → `StaffStack` (`Panel de Agenda y Fila`, más acción de cerrar sesión).
  - Aplicar paleta oficial (`#0284C7` pestaña activa, `#FFFFFF` barra, `#F8FAFC` fondo).
- **Trazabilidad:** `spec.md` (HU-01: Escenario 1.3), `plan.md` (§1, §6).
- **Criterio de verificación:** El cambio de sesión o cierre de sesión redirige automáticamente al flujo correcto sin dejar acceso cruzado entre `patient` y `staff`.

---

## Fase 4: Pruebas de Integración, Validación Gherkin y Generación de Evidencias (`docs/walkthrough.md`)

### T4.1 — Verificar reglas arquitectónicas, tipado estricto y ausencia de secretos
- **Depende de:** Fase 3 completa (T3.1–T3.6).
- **Alcance:**
  - Ejecutar `npx tsc --noEmit` para verificar 0 errores de TypeScript en todo `/src` y `App.tsx`.
  - Auditar importaciones en `src/screens/` y `src/components/` comprobando que no exista ninguna referencia directa a `firebase/*`.
  - Auditar que no existan colores HEX fuera de `src/config/theme.ts` ni archivos `.env` rastreados por Git.
- **Trazabilidad:** `project-rules.md` (§2, §4, §5, §6).
- **Criterio de verificación:** Comandos de verificación estática (`tsc`, búsqueda de imports y HEX) terminan con resultado limpio documentable.

### T4.2 — Implementar y ejecutar pruebas de integración para transacciones, concurrencia y máquina de estados
- **Depende de:** T4.1.
- **Alcance:**
  - Configurar suite de pruebas (`jest` / `vitest` + pruebas contra reglas/servicios o emulador de Firestore según disponibilidad del entorno).
  - Cubrir casos críticos de `spec.md`:
    - **HU-01:** Creación de perfil `patient`/`staff` y bloqueo de auto-escalación de rol en `firestore.rules`.
    - **HU-02 + CB-02:** Reserva exitosa y prueba de concurrencia donde dos reservas simultáneas sobre el mismo bloque solo crean 1 cita y la segunda aborta con `SLOT_ALREADY_BOOKED`.
    - **HU-03:** Cálculo exacto de `turnsAhead` ante cambios de estado (`en_atencion`, `finalizada`, `ausente`, `cancelada`).
    - **HU-04 + CB-01:** Progresión válida `programada` → `en_sala` → `en_atencion` → `finalizada`, registro de `ausente`, bloqueo de transiciones inválidas desde estados terminales y liberación de bloque tras cancelación.
    - **CB-03:** Comportamiento ante desconexión temporal (retención de caché y bloqueo de mutaciones críticas).
- **Trazabilidad:** `spec.md` (§2, §3), `plan.md` (§3, §4).
- **Criterio de verificación:** Todos los tests automatizados de integración/reglas pasan al 100 % sin omisiones.

### T4.3 — Validación end-to-end de criterios Gherkin y generación de `docs/walkthrough.md`
- **Depende de:** T4.2.
- **Alcance:**
  - Ejecutar verificación funcional integral de todos los escenarios Gherkin (HU-01 a HU-04 y CB-01 a CB-03) en entorno Expo / Web o dispositivo/emulador.
  - Redactar `docs/walkthrough.md` en español documentando:
    - Resumen de arquitectura implementada bajo `/src`.
    - Resultados exactos de compilación TypeScript, auditoría de reglas/tokens y suite de pruebas.
    - Matriz de trazabilidad final Gherkin (`HU-01`..`HU-04`, `CB-01`..`CB-03`) → archivos implementados → estado verificado.
- **Trazabilidad:** `project-rules.md` (§2, §3), `spec.md` (§2, §3).
- **Criterio de verificación:** `docs/walkthrough.md` creado con evidencias reales observadas de ejecución y matriz completa de criterios Gherkin aprobada.
