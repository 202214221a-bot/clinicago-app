import { useCallback, useEffect, useState } from 'react';
import { ClinicServiceError } from '../services/serviceErrors';
import { getActiveSpecialists, seedDefaultSpecialistsIfEmpty } from '../services/specialistService';
import { Specialist, SpecialtyCategory } from '../types';

export interface UseSpecialistsResult {
  specialists: Specialist[];
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  seedDefaults: () => Promise<void>;
}

/**
 * Consulta especialistas activos con filtro opcional por categoría médica u odontológica.
 */
export function useSpecialists(category?: SpecialtyCategory): UseSpecialistsResult {
  const [specialists, setSpecialists] = useState<Specialist[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadSpecialists = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const items = await getActiveSpecialists(category);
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
  }, [category]);

  const seedDefaults = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      await seedDefaultSpecialistsIfEmpty();
      const items = await getActiveSpecialists(category);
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
  }, [category]);

  useEffect(() => {
    void loadSpecialists();
  }, [loadSpecialists]);

  return {
    specialists,
    loading,
    error,
    reload: loadSpecialists,
    seedDefaults,
  };
}
