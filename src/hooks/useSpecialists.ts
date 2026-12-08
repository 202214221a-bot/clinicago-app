import { useCallback, useEffect, useState } from 'react';
import { ClinicServiceError } from '../services/serviceErrors';
import {
  CreateSpecialistInput,
  SyncSpecialistsResult,
  createSpecialist,
  deleteSpecialist,
  getActiveSpecialists,
  getAllSpecialists,
  seedDefaultSpecialistsIfEmpty,
  syncDemoSpecialists,
  toggleSpecialistActive,
} from '../services/specialistService';
import { Specialist } from '../types';

export interface UseSpecialistsOptions {
  includeInactive?: boolean;
}

export interface UseSpecialistsResult {
  specialists: Specialist[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  seedDefaults: () => Promise<void>;
  syncSpecialists: () => Promise<SyncSpecialistsResult | null>;
  addSpecialist: (input: CreateSpecialistInput) => Promise<boolean>;
  setSpecialistStatus: (specialistId: string, isActive: boolean) => Promise<boolean>;
  removeSpecialist: (specialistId: string) => Promise<boolean>;
}

export function useSpecialists(
  specialtyFilter?: string,
  options?: UseSpecialistsOptions
): UseSpecialistsResult {
  const includeInactive = options?.includeInactive ?? false;
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchList = useCallback(async (): Promise<Specialist[]> => {
    if (includeInactive) {
      return getAllSpecialists();
    }
    return getActiveSpecialists(specialtyFilter);
  }, [includeInactive, specialtyFilter]);

  const loadSpecialists = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchList();
      setSpecialists(items);
    } catch (err: unknown) {
      const message =
        err instanceof ClinicServiceError
          ? err.message
          : 'No fue posible cargar los especialistas.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [fetchList]);

  const seedDefaults = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultSpecialistsIfEmpty();
      const items = await fetchList();
      setSpecialists(items);
    } catch (err: unknown) {
      const message =
        err instanceof ClinicServiceError
          ? err.message
          : 'No fue posible cargar los especialistas demo.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [fetchList]);

  const syncSpecialists = useCallback(async (): Promise<SyncSpecialistsResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await syncDemoSpecialists();
      const items = await fetchList();
      setSpecialists(items);
      return result;
    } catch (err: unknown) {
      const message =
        err instanceof ClinicServiceError
          ? err.message
          : 'No fue posible sincronizar las especialidades demo.';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, [fetchList]);

  const addSpecialist = useCallback(
    async (input: CreateSpecialistInput): Promise<boolean> => {
      setLoading(true);
      setError(null);
      try {
        await createSpecialist(input);
        const items = await fetchList();
        setSpecialists(items);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : err instanceof Error
              ? err.message
              : 'No fue posible registrar al médico.';
        setError(message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [fetchList]
  );

  const setSpecialistStatus = useCallback(
    async (specialistId: string, isActive: boolean): Promise<boolean> => {
      setError(null);
      try {
        await toggleSpecialistActive(specialistId, isActive);
        const items = await fetchList();
        setSpecialists(items);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : 'No fue posible actualizar el estado del médico.';
        setError(message);
        return false;
      }
    },
    [fetchList]
  );

  const removeSpecialist = useCallback(
    async (specialistId: string): Promise<boolean> => {
      setError(null);
      try {
        await deleteSpecialist(specialistId);
        const items = await fetchList();
        setSpecialists(items);
        return true;
      } catch (err: unknown) {
        const message =
          err instanceof ClinicServiceError
            ? err.message
            : 'No fue posible eliminar al médico.';
        setError(message);
        return false;
      }
    },
    [fetchList]
  );

  useEffect(() => {
    void loadSpecialists();
  }, [loadSpecialists]);

  return {
    specialists,
    loading,
    error,
    reload: loadSpecialists,
    seedDefaults,
    syncSpecialists,
    addSpecialist,
    setSpecialistStatus,
    removeSpecialist,
  };
}