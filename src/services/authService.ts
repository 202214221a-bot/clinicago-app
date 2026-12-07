import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { Timestamp, doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { LoginUserInput, RegisterUserInput, UserProfile } from '../types';
import { ClinicServiceError, OFFLINE_MUTATION_MESSAGE, mapFirestoreError } from './serviceErrors';

const USERS_COLLECTION = 'users';

function mapAuthErrorCode(error: unknown): ClinicServiceError {
  if (error instanceof ClinicServiceError) {
    return error;
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return new ClinicServiceError(
        'AUTH_ERROR',
        'Correo o contraseña incorrectos. Verifica tus datos e inténtalo nuevamente.'
      );
    case 'auth/email-already-in-use':
      return new ClinicServiceError(
        'AUTH_ERROR',
        'Ya existe una cuenta registrada con este correo electrónico.'
      );
    case 'auth/invalid-email':
      return new ClinicServiceError('VALIDATION_ERROR', 'Ingresa un correo electrónico válido.');
    case 'auth/weak-password':
      return new ClinicServiceError(
        'VALIDATION_ERROR',
        'La contraseña debe tener al menos 6 caracteres.'
      );
    case 'auth/too-many-requests':
      return new ClinicServiceError(
        'AUTH_ERROR',
        'Demasiados intentos fallidos. Espera unos minutos antes de volver a intentarlo.'
      );
    case 'auth/network-request-failed':
      return new ClinicServiceError('NETWORK_ERROR', OFFLINE_MUTATION_MESSAGE);
    default:
      return new ClinicServiceError(
        'AUTH_ERROR',
        'No fue posible completar la autenticación. Inténtalo nuevamente.'
      );
  }
}

/**
 * Crea una cuenta en Firebase Authentication y registra su perfil con rol en Firestore.
 */
export async function registerUser(input: RegisterUserInput): Promise<UserProfile> {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();

  if (!fullName) {
    throw new ClinicServiceError('VALIDATION_ERROR', 'Ingresa tu nombre completo.');
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, input.password);
    const now = Timestamp.now();

    const profile: UserProfile = {
      uid: credential.user.uid,
      fullName,
      email,
      role: input.role,
      ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, USERS_COLLECTION, credential.user.uid), profile);
    return profile;
  } catch (error) {
    throw mapAuthErrorCode(error);
  }
}

/**
 * Inicia sesión con correo y contraseña y carga el perfil autorizado desde Firestore.
 */
export async function loginUser(input: LoginUserInput): Promise<UserProfile> {
  const email = input.email.trim().toLowerCase();

  try {
    const credential = await signInWithEmailAndPassword(auth, email, input.password);
    const profile = await getUserProfile(credential.user.uid);
    if (!profile) {
      throw new ClinicServiceError(
        'NOT_FOUND',
        'Tu cuenta no tiene un perfil configurado en ClínicaGo.'
      );
    }
    return profile;
  } catch (error) {
    throw mapAuthErrorCode(error);
  }
}

/**
 * Cierra la sesión activa del usuario actual.
 */
export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible cerrar sesión en este momento.');
  }
}

/**
 * Obtiene el perfil del usuario desde users/{uid}.
 */
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  try {
    const snapshot = await getDoc(doc(db, USERS_COLLECTION, uid));
    if (!snapshot.exists()) {
      return null;
    }
    return snapshot.data() as UserProfile;
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible cargar el perfil del usuario.');
  }
}

/**
 * Suscribe a los cambios de estado de autenticación de Firebase.
 */
export function subscribeToAuthState(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}
