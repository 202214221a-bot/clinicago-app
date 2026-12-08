import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { LoginUserInput, RegisterUserInput, UserProfile, UserRole } from '../types';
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
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return new ClinicServiceError(
        'AUTH_ERROR',
        'Se cerró la ventana de selección de cuenta Google antes de completar el ingreso.'
      );
    case 'auth/popup-blocked':
      return new ClinicServiceError(
        'AUTH_ERROR',
        'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e inténtalo de nuevo.'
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
 * Crea una cuenta pública en Firebase Authentication siempre con rol 'patient'.
 * Los roles 'staff' y 'admin' solo pueden ser asignados por un administrador.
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
      role: 'patient',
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
 * Inicia sesión con una cuenta de Google existente mediante Firebase Authentication.
 * Si el usuario ingresa por primera vez, crea automáticamente su perfil en Firestore con rol 'patient'.
 */
export async function loginWithGoogle(): Promise<UserProfile> {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    const credential = await signInWithPopup(auth, provider);
    const existingProfile = await getUserProfile(credential.user.uid);

    if (existingProfile) {
      return existingProfile;
    }

    const now = Timestamp.now();
    const email = (credential.user.email ?? '').trim().toLowerCase();
    const fullName =
      credential.user.displayName?.trim() ||
      (email ? email.split('@')[0] : 'Paciente ClínicaGo');

    const newProfile: UserProfile = {
      uid: credential.user.uid,
      fullName,
      email,
      role: 'patient',
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(doc(db, USERS_COLLECTION, credential.user.uid), newProfile);
    return newProfile;
  } catch (error) {
    throw mapAuthErrorCode(error);
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible cerrar sesión en este momento.');
  }
}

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

export async function getAllUsers(): Promise<UserProfile[]> {
  try {
    const snapshot = await getDocs(collection(db, USERS_COLLECTION));
    const list = snapshot.docs.map((item) => item.data() as UserProfile);
    return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible consultar los usuarios registrados.');
  }
}

export async function updateUserRole(uid: string, role: UserRole): Promise<void> {
  try {
    await updateDoc(doc(db, USERS_COLLECTION, uid), {
      role,
      updatedAt: Timestamp.now(),
    });
  } catch (error) {
    throw mapFirestoreError(error, 'No fue posible actualizar el rol del usuario.');
  }
}

export function subscribeToAuthState(
  callback: (user: User | null) => void
): () => void {
  return onAuthStateChanged(auth, callback);
}