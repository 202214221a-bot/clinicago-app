# Constitución y Reglas del Proyecto — ClínicaGo

Este documento establece las reglas innegociables que rigen el diseño, la arquitectura, la seguridad y el desarrollo de **ClínicaGo** bajo **Spec-Driven Development (SDD)**. Ninguna decisión técnica o implementación puede contradecir esta constitución.

---

## 1. Contexto y Alcance Base
- **Dominio:** Plataforma móvil de reservas médicas y odontológicas con **fila virtual en tiempo real**, enfocada en eliminar tiempos muertos en sala de espera.
- **Actores:**
  - `patient` (Paciente): búsqueda de especialistas, reserva de bloques horarios disponibles, visualización de ticket digital con turnos faltantes en vivo y consulta de historial.
  - `staff` (Personal Médico / Recepción): gestión de la agenda diaria y control del avance de estados de la fila virtual (`programada` → `en_sala` → `en_atencion` → `finalizada` / `ausente`).
- **Stack Tecnológico Oficial:**
  - **Aplicación móvil:** React Native con Expo (**TypeScript**).
  - **Diseño UI/UX:** Stitch.
  - **Backend y tiempo real:** Firebase (**Authentication**, **Cloud Firestore** en tiempo real y **Hosting**).

---

## 2. Gobernanza Spec-Driven Development (SDD)
1. **Bloqueo estricto de implementación:** Está terminantemente prohibido escribir, generar o modificar código fuente dentro de `/src` (o archivos de aplicación) antes de contar con la aprobación explícita de la cadena documental completa:
   - `docs/project-rules.md` (Constitución y reglas)
   - `spec.md` (Especificación funcional y criterios de aceptación)
   - `plan.md` (Plan técnico y arquitectura de implementación)
   - `tasks.md` (Desglose ejecutable de tareas)
2. **Documentación primero (Source of Truth):** Todo cambio de alcance, flujo, modelo de datos o regla de negocio debe actualizarse primero en el archivo `.md` correspondiente y validarse antes de modificar el código.
3. **Trazabilidad:** Cada cambio de implementación deberá corresponder a un requerimiento y tarea definidos en los documentos aprobados.

---

## 3. Convenciones de Idioma
| Ámbito | Idioma obligatorio | Ejemplos / Alcance |
| :--- | :--- | :--- |
| **Código fuente** | Inglés | Nombres de variables, funciones, componentes, tipos, interfaces, archivos fuente y mensajes de commit. |
| **Documentación** | Español | Archivos `.md` (`project-rules.md`, `spec.md`, `plan.md`, `tasks.md`), guías y reportes. |
| **Comentarios en código** | Español | Comentarios explicativos de lógica no trivial o decisiones de negocio. |
| **Interfaz de usuario (UI)** | Español | Textos visibles, etiquetas, botones, mensajes de estado, validaciones y errores mostrados al usuario. |

---

## 4. Arquitectura Modular y Capas
El código fuente residirá estrictamente bajo `/src` respetando la siguiente separación de responsabilidades:

- `/src/screens`: Pantallas completas de navegación y composición de vistas.
- `/src/components`: Componentes visuales reutilizables y desacoplados de la lógica de infraestructura.
- `/src/hooks`: Custom hooks para estado de UI, suscripciones reactivas y coordinación entre pantallas y servicios.
- `/src/services`: Capa exclusiva de acceso a datos externos e integración con Firebase (Authentication, Cloud Firestore).
- `/src/types`: Definiciones TypeScript de entidades, DTOs, roles, estados y contratos de dominio.
- `/src/config`: Configuración de la aplicación, variables de entorno tipadas, inicialización de SDKs y Design Tokens oficiales.

### Regla de Desacoplamiento
- **Prohibido llamar directamente a Firebase desde componentes visuales** (`/src/components` o `/src/screens`). Todo acceso a Firebase Authentication o Cloud Firestore debe encapsularse en `/src/services` y exponerse mediante `/src/hooks` o funciones de servicio tipadas.
- **Tipado estricto:** Uso obligatorio de TypeScript evitando `any` implícitos o injustificados.

---

## 5. Branding Oficial y Design Tokens Inmutables
La identidad visual de ClínicaGo debe mantener un tono **profesional, claro, empático y confiable**, utilizando de forma obligatoria e inmutable los siguientes Design Tokens centralizados en `/src/config`:

| Token | Valor HEX | Uso oficial |
| :--- | :--- | :--- |
| **Primario** | `#0284C7` | Azul Clínico — acciones principales, identidad y navegación activa. |
| **Secundario** | `#10B981` | Verde Salud — confirmaciones, estados saludables y disponibilidad. |
| **Acento / Cola Activa** | `#F59E0B` | Ámbar — indicadores de fila virtual activa, turno próximo y alertas preventivas. |
| **Fondo** | `#F8FAFC` | Fondo general de pantallas. |
| **Superficies** | `#FFFFFF` | Tarjetas, modales, contenedores elevados y tickets digitales. |
| **Texto** | `#0F172A` | Tipografía principal y alto contraste. |
| **Error** | `#EF4444` | Errores de validación, estados críticos y ausencias/cancelaciones. |

No se permite introducir colores ad-hoc en componentes o pantallas fuera del sistema de tokens definido.

---

## 6. Seguridad y Control de Acceso
1. **Protección de secretos:** Está estrictamente prohibido subir archivos `.env`, credenciales privadas o llaves de API sensibles al repositorio Git. Toda configuración sensible debe cargarse mediante variables de entorno excluidas en `.gitignore`.
2. **Autenticación y roles:** Toda operación autenticada distingue explícitamente entre los roles `patient` y `staff`.
3. **Reglas de Firestore (`firestore.rules`):** El control de acceso, lectura y escritura por rol (`patient` vs `staff`) debe imponerse del lado del servidor mediante reglas estrictas en `firestore.rules`, sin depender únicamente de validaciones en el cliente.
4. **Principio de mínimo privilegio:**
   - Un usuario `patient` solo puede consultar y operar sobre sus propias reservas, tickets e historial, además de leer la información pública necesaria de especialistas y disponibilidad.
   - Solo un usuario autenticado con rol `staff` verificado puede gestionar la agenda diaria y ejecutar transiciones de estado en la fila virtual (`programada` → `en_sala` → `en_atencion` → `finalizada` / `ausente`).
