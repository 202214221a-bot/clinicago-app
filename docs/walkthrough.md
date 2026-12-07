# Walkthrough y Evidencias del Proyecto — ClínicaGo

Este documento consolida el recorrido técnico, la arquitectura implementada bajo **Spec-Driven Development (SDD)**, la seguridad en Cloud Firestore, el protocolo de pruebas **End-to-End (E2E)** y los espacios reservados para evidencias visuales de **ClínicaGo**.

---

## 1. Cadena Documental SDD (Source of Truth)

El desarrollo se ejecutó siguiendo estrictamente las compuertas definidas en la metodología SDD:
1. **Constitución y Reglas:** [`docs/project-rules.md`](project-rules.md)
2. **Especificación Funcional y Gherkin:** [`specs/spec.md`](../specs/spec.md)
3. **Plan Técnico y Arquitectura:** [`specs/plan.md`](../specs/plan.md)
4. **Desglose de Tareas Ejecutables:** [`specs/tasks.md`](../specs/tasks.md)

---

## 2. Arquitectura Implementada bajo `/src`

La aplicación mantiene separación estricta de responsabilidades, tipado estricto en TypeScript (sin `any`) y desacoplamiento total entre UI y Firebase (`src/screens/`, `src/components/`, `src/navigation/` y `src/hooks/` no importan `firebase/*`):

| Capa | Archivos implementados | Responsabilidad |
| :--- | :--- | :--- |
| **Design Tokens** | `src/theme/tokens.ts`, `src/config/theme.ts` | Paleta oficial inmutable, espaciados, radios y tipografía. |
| **Configuración** | `src/config/env.ts`, `src/config/firebase.ts` | Validación tipada de `EXPO_PUBLIC_FIREBASE_*` e inicialización única de `firebaseApp`, `auth` y `db`. |
| **Tipos de Dominio** | `src/types/user.ts`, `specialist.ts`, `appointment.ts`, `queue.ts`, `navigation.ts`, `index.ts` | Contratos estrictos de usuarios, especialistas, máquina de estados y rutas. |
| **Servicios Core** | `src/services/serviceErrors.ts`, `authService.ts`, `specialistService.ts`, `appointmentService.ts`, `queueService.ts` | Autenticación, reserva/cancelación atómica (`runTransaction`), cálculo de bloques, listeners `onSnapshot` y transiciones de fila. |
| **Custom Hooks** | `src/hooks/useAuth.ts`, `useNetworkStatus.ts`, `useSpecialists.ts`, `useAvailableSlots.ts`, `useVirtualQueue.ts`, `useStaffAgenda.ts` | Puente reactivo entre servicios y pantallas con limpieza automática de suscripciones. |
| **Componentes UI** | `src/components/OfflineBanner.tsx`, `StatusBadge.tsx`, `VirtualTicketCard.tsx`, `TimeSlotButton.tsx`, `StaffQueueCard.tsx` | Componentes reutilizables desacoplados con textos en español. |
| **Pantallas** | `src/screens/auth/` (`LoginScreen`, `RegisterScreen`), `src/screens/patient/` (`PatientHomeScreen`, `MyAppointmentsScreen`, `PatientProfileScreen`), `src/screens/staff/` (`StaffQueueScreen`, `StaffProfileScreen`) | Flujo completo de 7 pantallas operativas para `patient` y `staff`. |
| **Navegación** | `src/navigation/AuthNavigator.tsx`, `PatientTabNavigator.tsx`, `StaffTabNavigator.tsx`, `RootNavigator.tsx`, `App.tsx` | Enrutamiento protegido por rol autenticado y banner offline persistente. |

---

## 3. Modelo de Datos en Cloud Firestore y Tiempo Real

Se utilizan cuatro colecciones raíz:

1. **`users/{uid}`:** Perfil autenticado y rol inmutable tras el registro (`patient` | `staff`).
2. **`specialists/{specialistId}`:** Catálogo de especialistas médicos y odontológicos (`workingHours`, `slotDurationMinutes`, `clinicRoom`, `isActive`).
3. **`appointments/{appointmentId}`:** Registro completo de cada cita, código visible `CG-XXX`, `slotKey` determinístico y `status` (`programada` → `en_sala` → `en_atencion` → `finalizada` / `ausente` / `cancelada`).
4. **`clinic_queue/{specialistId}_{date}`:** Documento diario por especialista que concentra:
   - `bookedSlots` (`Record<string, string>`): mapa `"HH:mm" -> appointmentId` leído y bloqueado dentro de `runTransaction` para impedir doble reserva concurrente.
   - `lastTicketNumber` y `entries` (`QueueEntry[]`): cálculo en vivo de `turnsAhead` sin exponer PII innecesaria.
   - `currentServingAppointmentId` / `currentServingTicketCode`: punteros al turno `en_atencion`.

---

## 4. Branding y Design Tokens Aplicados

Todos los componentes y pantallas consumen exclusivamente [`src/theme/tokens.ts`](../src/theme/tokens.ts):

| Token | Valor HEX | Uso aplicado |
| :--- | :--- | :--- |
| `primary` | `#0284C7` | Azul Clínico — acciones principales, pestaña activa, insignia `Programada`. |
| `secondary` | `#10B981` | Verde Salud — horarios disponibles, confirmaciones, `"¡Es tu turno!"`, insignia `En Atención`. |
| `accent` | `#F59E0B` | Ámbar — contador en vivo de turnos faltantes, turno en atención en panel `staff`, `OfflineBanner` e insignia `En Sala`. |
| `background` | `#F8FAFC` | Fondo general de pantallas. |
| `surface` | `#FFFFFF` | Tarjetas, formularios, modales y ticket digital. |
| `text` | `#0F172A` | Tipografía principal, insignia `Finalizada`. |
| `error` | `#EF4444` | Errores de validación/red, botones de cancelación y ausencias. |

---

## 5. Seguridad en Firestore (`firestore.rules`) y Publicación en Firebase Console

El archivo [`firestore.rules`](../firestore.rules) implementa control de acceso basado en rol del lado servidor:
- **`users/{uid}`:** lectura solo por el propietario o `staff`; creación permitida únicamente para el propio `uid` con rol `patient` o `staff`; actualización bloqueando cambios de `uid` o `role` (previene auto-escalación de privilegios); `delete: false`.
- **`specialists/{specialistId}`:** lectura autenticada; escritura (`create`, `update`, `delete`) exclusiva para `staff`.
- **`appointments/{appointmentId}`:** lectura aislada al propietario (`patientId == request.auth.uid`) o `staff`; creación para `patient` limitada a sus propias citas en estado inicial `programada`. En `update`:
  - El `patient` únicamente puede pasar su propia cita de `programada` o `en_sala` a `cancelada` sin alterar fecha, horario, especialista ni número de ticket.
  - Únicamente un usuario `staff` verificado puede ejecutar transiciones clínicas (`en_sala`, `en_atencion`, `finalizada`, `ausente`, `cancelada`) validadas además por `isValidStaffTransition(resource.data.status, request.resource.data.status)`, bloqueando cambios desde estados terminales.
- **`clinic_queue/{queueId}`:** lectura autenticada y mutación controlada sin borrado directo.

### Pasos para publicar `firestore.rules` en Firebase Console
1. Ingresa a [Firebase Console](https://console.firebase.google.com/) y selecciona tu proyecto de **ClínicaGo**.
2. En el menú lateral izquierdo, ve a **Compilación (Build) → Firestore Database**.
3. Abre la pestaña **Reglas (Rules)** en la parte superior.
4. Copia el contenido completo del archivo [`firestore.rules`](../firestore.rules) de este repositorio y pégalo en el editor de Firebase Console reemplazando las reglas anteriores.
5. Haz clic en **Publicar (Publish)** y verifica que no aparezcan advertencias de sintaxis.
6. *(Alternativa por CLI)* Si usas Firebase CLI autenticado localmente, ejecuta:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## 6. Matriz de Pruebas E2E en Vivo y Criterios Gherkin

### Verificaciones técnicas ejecutadas automáticamente en el repositorio
- `npx tsc --noEmit`: compilación estricta sin errores (`exit code 0`).
- Auditoría estática de reglas SDD: `0` usos de `any`, `0` importaciones de `firebase/*` en pantallas/componentes/navegación/hooks y `0` colores HEX ad-hoc fuera de `src/theme/tokens.ts`.

### Checklist de Pruebas E2E en Vivo (Navegador / Emulador)

| ID | Caso E2E / Criterio Gherkin (`spec.md`) | Pasos de verificación en vivo | Estado |
| :--- | :--- | :--- | :--- |
| **E2E-01** | **HU-01 (Escenarios 1.1–1.4):** Registro e inicio de sesión por rol | Registrar una cuenta `Personal Médico / Recepción` (`staff`) y una cuenta `Soy Paciente` (`patient`) en `RegisterScreen`. Verificar rechazo con error en `#EF4444` ante credenciales inválidas en `LoginScreen`. | `[ ] Pendiente de corrida en vivo` |
| **E2E-02** | **Setup de catálogo:** Carga de especialistas demo | Iniciar sesión como `staff` en `StaffQueueScreen` y presionar `"Cargar especialistas demo"`. Confirmar que aparecen los especialistas de Medicina General y Odontología General. | `[ ] Pendiente de corrida en vivo` |
| **E2E-03** | **HU-02 + CB-02:** Reserva atómica sin duplicados | Como `patient`, filtrar especialidad, seleccionar un especialista y horario disponible y presionar `"Reservar Cita"`. Intentar reservar el mismo bloque simultáneamente desde otra sesión y confirmar el rechazo con mensaje de bloque ocupado. | `[ ] Pendiente de corrida en vivo` |
| **E2E-04** | **HU-03 + HU-04:** Ticket digital en vivo y avance de estados | Con una ventana en `PatientHomeScreen` (`VirtualTicketCard`) y otra en `StaffQueueScreen`, avanzar turnos previos (`Marcar En Sala` → `Llamar a Atención` → `Finalizar` / `Ausente`) y comprobar que `turnsAhead` disminuye en vivo sin recargar hasta mostrar `"¡Es tu turno — pasa a consulta!"`. | `[ ] Pendiente de corrida en vivo` |
| **E2E-05** | **CB-01:** Cancelación de cita y liberación de cupo | En `MyAppointmentsScreen` o `VirtualTicketCard`, cancelar una cita en estado `Programada`. Confirmar que pasa a `Cancelada` y el horario vuelve a mostrarse `Disponible`. | `[ ] Pendiente de corrida en vivo` |
| **E2E-06** | **CB-03:** Manejo de desconexión temporal (Offline) | Activar modo offline en DevTools / dispositivo. Verificar aparición de `OfflineBanner` en `#F59E0B`, conservación de datos visibles y bloqueo de nuevas reservas o cambios de estado. | `[ ] Pendiente de corrida en vivo` |

---

## 7. Galería de Evidencias (Capturas Pendientes de Insertar)

### 7.1 Prototipos de Diseño UI/UX en Stitch
- **Flujo Autenticación (`Login` / `Registro`):**
  > `[Insertar aquí captura de Stitch — Autenticación]`
- **Flujo Paciente (`Inicio + Ticket Digital` / `Mis Citas`):**
  > `[Insertar aquí captura de Stitch — Flujo Paciente]`
- **Flujo Personal Clínico (`Panel de Fila Virtual`):**
  > `[Insertar aquí captura de Stitch — Panel Staff]`

### 7.2 Aplicación Ejecutándose en Vivo (Expo Web / Emulador)
- **Registro e inicio de sesión por rol (`patient` / `staff`):**
  > `[Insertar aquí captura en vivo — Auth]`
- **Reserva de cita y `VirtualTicketCard` en tiempo real (`CG-XXX` y turnos faltantes):**
  > `[Insertar aquí captura en vivo — Ticket Digital en Vivo]`
- **Panel `staff` avanzando estados (`En Sala` → `En Atención` → `Finalizada`):**
  > `[Insertar aquí captura en vivo — Panel Staff en Vivo]`
- **Estado `OfflineBanner` y validación de reglas en Firebase Console:**
  > `[Insertar aquí captura en vivo — Offline / Reglas Firestore]`
