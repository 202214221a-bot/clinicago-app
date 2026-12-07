# Especificación Funcional (`spec.md`) — ClínicaGo

Este documento define los requerimientos funcionales, historias de usuario, criterios de aceptación en formato Gherkin y manejo de casos borde para **ClínicaGo**, en estricto cumplimiento de [`docs/project-rules.md`](../docs/project-rules.md).

---

## 1. Resumen de Actores y Estados del Dominio

### 1.1 Actores
- **`patient` (Paciente):** Usuario que busca especialistas médicos u odontológicos, reserva bloques horarios disponibles, consulta su ticket digital con turnos faltantes en tiempo real y revisa su historial de citas.
- **`staff` (Personal Médico / Recepción):** Usuario autorizado de la clínica que administra la agenda diaria y ejecuta las transiciones de estado de la fila virtual.

### 1.2 Máquina de Estados de una Cita (`AppointmentStatus`)
Flujo nominal de atención:
`programada` → `en_sala` → `en_atencion` → `finalizada` / `ausente`

Estado adicional para cancelación previa a la atención:
- `cancelada`: Aplicable únicamente desde `programada` o `en_sala`.

Transiciones permitidas:
| Estado actual | Transiciones válidas | Actor autorizado |
| :--- | :--- | :--- |
| `programada` | `en_sala`, `ausente` | `staff` |
| `programada` | `cancelada` | `patient` (propia cita) / `staff` |
| `en_sala` | `en_atencion`, `ausente` | `staff` |
| `en_sala` | `cancelada` | `patient` (propia cita) / `staff` |
| `en_atencion` | `finalizada` | `staff` |
| `finalizada` | *(ninguna — estado terminal)* | — |
| `ausente` | *(ninguna — estado terminal)* | — |
| `cancelada` | *(ninguna — estado terminal)* | — |

---

## 2. Historias de Usuario y Criterios de Aceptación (Gherkin)

### HU-01: Registro, Inicio de Sesión y Selección de Rol (`patient` vs `staff`)
**Como** usuario de ClínicaGo (paciente o personal clínico),  
**quiero** registrarme e iniciar sesión con mi rol correspondiente,  
**para** acceder únicamente a las pantallas y funcionalidades autorizadas para mi perfil.

#### Escenario 1.1: Registro exitoso como Paciente (`patient`)
- **Dado** que un usuario no autenticado se encuentra en la pantalla de registro,
- **Cuando** ingresa su nombre completo, correo electrónico válido, contraseña y selecciona el rol `Paciente` (`patient`),
- **Entonces** el sistema crea la cuenta en Firebase Authentication, registra su perfil en Firestore con `role: "patient"` y lo redirige al inicio del flujo de paciente.

#### Escenario 1.2: Registro o acceso con rol Personal Médico/Recepción (`staff`)
- **Dado** que un usuario se encuentra en el flujo de registro o selección de perfil de clínica,
- **Cuando** selecciona el rol `Personal / Recepción` (`staff`) y completa sus credenciales válidas,
- **Entonces** el sistema persiste su perfil con `role: "staff"` en Firestore (sin permitir auto-escalación posterior desde cliente) y lo redirige al panel operativo de agenda y fila virtual.

#### Escenario 1.3: Inicio de sesión y enrutamiento por rol
- **Dado** que un usuario ya registrado ingresa correo y contraseña correctos en la pantalla de inicio de sesión,
- **Cuando** Firebase Authentication valida sus credenciales y se consulta su perfil en Firestore,
- **Entonces** si su rol es `patient` visualiza la navegación de paciente (Especialistas, Ticket en Vivo, Historial), y si su rol es `staff` visualiza el Panel de Agenda Diaria y Control de Fila.

#### Escenario 1.4: Rechazo por credenciales inválidas
- **Dado** que un usuario intenta iniciar sesión con un correo inexistente o contraseña incorrecta,
- **Cuando** envía el formulario de acceso,
- **Entonces** la interfaz muestra un mensaje claro en español usando el token de error `#EF4444` sin exponer detalles técnicos internos de Firebase.

---

### HU-02: Reserva de Cita Médica/Odontológica Sin Doble Reserva
**Como** paciente (`patient`),  
**quiero** buscar especialistas disponibles y reservar un bloque horario específico,  
**para** asegurar mi atención médica u odontológica sin empalmes con otros pacientes.

#### Escenario 2.1: Exploración de especialistas y bloques disponibles
- **Dado** que un usuario autenticado con rol `patient` accede a la pantalla de reserva,
- **Cuando** selecciona una especialidad (Médica u Odontológica), un especialista activo y una fecha válida,
- **Entonces** el sistema muestra únicamente los bloques horarios de la jornada indicando visualmente cuáles están disponibles (Verde Salud `#10B981` / Azul Clínico `#0284C7`) y cuáles ya están ocupados (deshabilitados).

#### Escenario 2.2: Reserva exitosa de un bloque horario libre
- **Dado** que el paciente visualiza el bloque `"10:00"` como disponible para el especialista seleccionado,
- **Cuando** presiona `"Confirmar reserva"`,
- **Entonces** el sistema ejecuta una transacción atómica que bloquea el horario `"10:00"` en la fecha elegida, crea la cita con estado `"programada"`, asigna un número de ticket correlativo diario (`ticketNumber`) y muestra la confirmación con acceso directo al ticket digital.

#### Escenario 2.3: Intento de reserva sobre un bloque ya ocupado
- **Dado** que el bloque `"10:00"` ya fue reservado previamente por otro paciente,
- **Cuando** un segundo paciente intenta confirmar ese mismo bloque,
- **Entonces** la interfaz impide la creación de la cita, informa en español que el horario dejó de estar disponible y actualiza la grilla de bloques en pantalla.

#### Escenario 2.4: Consulta de historial de citas del paciente
- **Dado** que el paciente tiene citas pasadas (`finalizada`, `ausente`, `cancelada`) y próximas (`programada`),
- **Cuando** accede a la pestaña de Historial,
- **Entonces** visualiza el listado ordenado cronológicamente con especialista, fecha, hora, número de ticket y badge de estado con los Design Tokens oficiales.

---

### HU-03: Visualización en Tiempo Real del Ticket Digital y Turnos Faltantes
**Como** paciente (`patient`) con una cita activa del día,  
**quiero** visualizar mi ticket digital en tiempo real con la cantidad exacta de turnos antes del mío,  
**para** llegar a la clínica justo a tiempo y evitar esperas innecesarias.

#### Escenario 3.1: Visualización inicial del ticket digital activo
- **Dado** que un paciente posee una cita del día actual en estado `programada` o `en_sala`,
- **Cuando** abre la pantalla de Ticket Digital,
- **Entonces** observa una tarjeta de superficie `#FFFFFF` sobre fondo `#F8FAFC` con su código de ticket, especialista, bloque horario, estado actual y el contador en vivo de turnos faltantes (`turnsAhead`) destacado con el token Ámbar (`#F59E0B`).

#### Escenario 3.2: Actualización automática en vivo al avanzar la fila
- **Dado** que el paciente visualiza su ticket con `3` turnos faltantes y la pantalla mantiene un listener en tiempo real activo,
- **Cuando** el personal (`staff`) marca una cita anterior como `en_atencion` o `finalizada`,
- **Entonces** el ticket del paciente se actualiza automáticamente en menos de pocos segundos sin recargar la app, reduciendo el contador a `2` turnos faltantes.

#### Escenario 3.3: Aviso visual cuando es el turno del paciente (`en_atencion`)
- **Dado** que el paciente está monitoreando su ticket digital en vivo,
- **Cuando** el personal (`staff`) cambia el estado de su cita a `en_atencion`,
- **Entonces** el ticket muestra `0` turnos faltantes y resalta el estado `"Es tu turno — pasa a consulta"` con Verde Salud (`#10B981`).

---

### HU-04: Panel de Recepción/Médico (`staff`) para Gestión de Agenda y Fila Virtual
**Como** personal médico o de recepción (`staff`),  
**quiero** visualizar la agenda diaria y avanzar los estados de cada cita en la fila virtual,  
**para** mantener ordenado el flujo de atención y notificar automáticamente a los pacientes en espera.

#### Escenario 4.1: Visualización de la agenda diaria por especialista y fecha
- **Dado** que un usuario autenticado con rol `staff` abre el panel de gestión,
- **Cuando** selecciona la fecha del día y un especialista (o su agenda asignada),
- **Entonces** visualiza todas las citas ordenadas por horario/número de ticket con el estado actual de cada paciente y los botones válidos de siguiente acción.

#### Escenario 4.2: Progresión secuencial válida de estados
- **Dado** que una cita está en estado `programada` en el panel de `staff`,
- **Cuando** el `staff` ejecuta secuencialmente `"Registrar llegada"` (`en_sala`), luego `"Llamar a consulta"` (`en_atencion`) y finalmente `"Finalizar atención"` (`finalizada`),
- **Entonces** cada transición actualiza atómicamente tanto el documento de la cita como la cola diaria (`clinic_queue`), reflejando el cambio en tiempo real para todos los clientes suscritos.

#### Escenario 4.3: Registro de ausencia (`ausente`)
- **Dado** que una cita se encuentra en estado `programada` o `en_sala` y el paciente no responde al llamado,
- **Cuando** el `staff` presiona `"Marcar ausente"`,
- **Entonces** el estado cambia a `ausente`, el paciente sale de los turnos activos pendientes y el contador de turnos faltantes de los pacientes posteriores disminuye automáticamente.

#### Escenario 4.4: Bloqueo de acciones no autorizadas o transiciones inválidas
- **Dado** que una cita ya se encuentra en estado terminal (`finalizada`, `ausente` o `cancelada`),
- **Cuando** el panel renderiza dicha fila o un cliente intenta modificarla,
- **Entonces** no se muestran botones de avance de estado y tanto la lógica de servicio como `firestore.rules` rechazan cualquier transición inválida.

---

## 3. Casos Borde y Criterios de Resiliencia

### CB-01: Cancelación de Turno en Cola
- **Dado** que un paciente tiene una cita activa en estado `programada` o `en_sala` y hay otros pacientes con tickets posteriores en la misma fila diaria,
- **Cuando** el paciente (o el `staff`) confirma la cancelación de la cita,
- **Entonces** una transacción atómica cambia el estado de la cita a `cancelada`, libera el bloque horario en `clinic_queue` para que otro paciente pueda reservarlo si la jornada sigue abierta, y decrementa automáticamente en `1` los turnos faltantes de los tickets posteriores.
- **Y si** la cita ya está en estado `en_atencion` o `finalizada`, **Entonces** el sistema bloquea la cancelación e informa al usuario que la atención ya inició o concluyó.

### CB-02: Prevención de Concurrencia (Doble Reserva Simultánea)
- **Dado** que el Paciente A y el Paciente B consultan simultáneamente el bloque `"11:30"` como disponible para el mismo especialista y fecha,
- **Cuando** ambos presionan `"Confirmar reserva"` al mismo tiempo,
- **Entonces** Firestore ejecuta `runTransaction` leyendo y bloqueando el documento diario de `clinic_queue`: la primera transacción en confirmarse registra el bloque `"11:30"` y crea la cita, mientras que la segunda detecta en el reintento de transacción que el bloque ya está ocupado, aborta sin crear duplicados y muestra al segundo paciente el mensaje `"Este horario acaba de ser reservado. Por favor, elige otro bloque disponible."`

### CB-03: Manejo de Desconexión Temporal (Sin Red)
- **Dado** que el dispositivo del usuario (`patient` o `staff`) pierde conexión a internet temporalmente,
- **Cuando** el usuario está visualizando su ticket digital o la agenda,
- **Entonces** la interfaz conserva los últimos datos sincronizados en pantalla y muestra un banner informativo discreto en Ámbar (`#F59E0B`) indicando `"Sin conexión — mostrando última actualización"`.
- **Y cuando** un usuario sin conexión intenta confirmar una nueva reserva atómica (o el `staff` intenta ejecutar una transición crítica),
- **Entonces** la capa de servicios detecta la falta de conectividad o falla de transacción, evita confirmar falsamente la operación, informa en español `"No hay conexión en este momento. Verifica tu internet e inténtalo nuevamente"` y sincroniza automáticamente los listeners `onSnapshot` tan pronto regresa la conexión.
