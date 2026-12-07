import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { getFirebaseEnvConfig } from './env';

/**
 * Inicialización única e idempotente de Firebase para ClínicaGo.
 * Lee exclusivamente las variables EXPO_PUBLIC_FIREBASE_* validadas en env.ts.
 * Solo debe ser importado desde la capa /src/services.
 */
const firebaseEnv = getFirebaseEnvConfig();

export const firebaseApp: FirebaseApp =
  getApps().length > 0 ? getApp() : initializeApp(firebaseEnv);

export const auth: Auth = getAuth(firebaseApp);

export const db: Firestore = getFirestore(firebaseApp);
