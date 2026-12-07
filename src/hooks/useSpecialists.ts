import { useCallback, useEffect, useState } from 'react';
import { ClinicServiceError } from '../services/serviceErrors';
import {
  SyncSpecialistsResult,
  getActiveSpecialists,
  seedDefaultSpecialistsIfEmpty,
  syncDemoSpecialists,
} from '../services/specialistService';
import { Specialist } from '../types';

export interface UseSpecialistsResult {
  specialists: Specialist[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  seedDefaults: () => Promise<void>;
  syncSpecialists: () => Promise<SyncSpecialistsResult | null>;
}

/**
 * Consulta especialistas activos con filtro opcional por especialidad.
 */
export function useSpecialists(specialtyFilter?: string): UseSpecialistsResult {
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadSpecialists = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await getActiveSpecialists(specialtyFilter);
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
  }, [specialtyFilter]);

  const seedDefaults = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultSpecialistsIfEmpty();
      const items = await getActiveSpecialists(specialtyFilter);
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
  }, [specialtyFilter]);

  const syncSpecialists = useCallback(async (): Promise<SyncSpecialistsResult | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await syncDemoSpecialists();
      const items = await getActiveSpecialists(specialtyFilter);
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
  }, [specialtyFilter]);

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
  };
}
