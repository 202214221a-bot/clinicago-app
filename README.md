# ClínicaGo

Plataforma móvil y web de reservas médicas y odontológicas con **fila virtual en tiempo real**, desarrollada con **React Native + Expo (TypeScript)** y **Firebase (Authentication + Cloud Firestore)** bajo metodología **Spec-Driven Development (SDD)**.

---

## Requisitos Previos

- **Node.js** 18+ y **npm**
- Un proyecto en **Firebase Console** con:
  - **Firebase Authentication** habilitado (proveedor *Correo electrónico / Contraseña*)
  - **Cloud Firestore** habilitado

---

## Instalación

1. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```

2. Crea tu archivo `.env` en la raíz a partir de `.env.example` (nunca subas `.env` a Git):
   ```bash
   cp .env.example .env
   ```

3. Completa las variables públicas del SDK cliente de Firebase en `.env`:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=tu_api_key
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_proyecto.firebaseapp.com
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_proyecto.firebasestorage.app
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
   EXPO_PUBLIC_FIREBASE_APP_ID=tu_app_id
   ```

---

## Reglas de Seguridad en Cloud Firestore

Antes de ejecutar pruebas en vivo, publica el archivo [`firestore.rules`](firestore.rules) en tu proyecto de Firebase:

1. Abre **Firebase Console → Firestore Database → Reglas**.
2. Pega el contenido de [`firestore.rules`](firestore.rules) y haz clic en **Publicar**.
3. También puedes desplegarlas con Firebase CLI:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## Ejecución

- **Verificar tipado TypeScript:**
  ```bash
  npm run typecheck
  ```

- **Iniciar servidor Expo (Web):**
  ```bash
  npx expo start --web
  ```

- **Iniciar servidor Expo (QR para Expo Go / Android / iOS):**
  ```bash
  npx expo start
  ```

---

## Primeros Pasos para Pruebas en Vivo

1. Registra un usuario seleccionando el rol **Personal Médico / Recepción** (`staff`).
2. En el panel clínico, presiona **"Cargar especialistas demo"** para inicializar el catálogo base de Medicina General y Odontología.
3. Registra (en otra pestaña o navegador incógnito) un usuario con rol **Soy Paciente** (`patient`), reserva un bloque horario y observa el avance del **Ticket Digital en Vivo (`CG-XXX`)** en tiempo real al cambiar estados desde el panel `staff`.

---

## Documentación SDD

- Constitución y reglas: [`docs/project-rules.md`](docs/project-rules.md)
- Especificación funcional y Gherkin: [`specs/spec.md`](specs/spec.md)
- Arquitectura técnica: [`specs/plan.md`](specs/plan.md)
- Plan de tareas: [`specs/tasks.md`](specs/tasks.md)
- Walkthrough y evidencias: [`docs/walkthrough.md`](docs/walkthrough.md)
