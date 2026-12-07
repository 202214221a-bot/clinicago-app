import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getUserProfile,
  loginUser,
  logoutUser,
  registerUser,
  subscribeToAuthState,
} from '../services/authService';
import { ClinicServiceError } from '../services/serviceErrors';
import { LoginUserInput, RegisterUserInput, UserProfile, UserRole } from '../types';

export interface AuthContextValue {
  userId: string | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  login: (input: LoginUserInput) => Promise<boolean>;
  register: (input: RegisterUserInput) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ClinicServiceError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/**
 * Proveedor global de autenticación y perfil de rol (patient / staff).
 * Encapsula las llamadas a authService para desacoplar la UI de Firebase.
 */
export function AuthProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [userId, setUserId] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = subscribeToAuthState((firebaseUser) => {
      if (!isMounted) {
        return;
      }

      if (!firebaseUser) {
        setUserId(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      setUserId(firebaseUser.uid);
      setLoading(true);

      getUserProfile(firebaseUser.uid)
        .then((loadedProfile) => {
          if (!isMounted) {
            return;
          }
          setProfile(loadedProfile);
          setError(null);
        })
        .catch((err: unknown) => {
          if (!isMounted) {
            return;
          }
          setProfile(null);
          setError(extractErrorMessage(err, 'No fue posible cargar tu perfil.'));
        })
        .finally(() => {
          if (isMounted) {
            setLoading(false);
          }
        });
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (input: LoginUserInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const loadedProfile = await loginUser(input);
      setUserId(loadedProfile.uid);
      setProfile(loadedProfile);
      return true;
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'No fue posible iniciar sesión.'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const register = useCallback(async (input: RegisterUserInput): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const createdProfile = await registerUser(input);
      setUserId(createdProfile.uid);
      setProfile(createdProfile);
      return true;
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'No fue posible crear la cuenta.'));
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setSubmitting(true);
    setError(null);
    try {
      await logoutUser();
      setUserId(null);
      setProfile(null);
    } catch (err: unknown) {
      setError(extractErrorMessage(err, 'No fue posible cerrar sesión.'));
    } finally {
      setSubmitting(false);
    }
  }, []);

  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  const value: AuthContextValue = {
    userId,
    profile,
    role: profile?.role ?? null,
    isAuthenticated: Boolean(userId && profile),
    loading,
    submitting,
    error,
    login,
    register,
    logout,
    clearError,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

/**
 * Hook de acceso al estado de sesión y acciones de autenticación.
 */
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }
  return context;
}
