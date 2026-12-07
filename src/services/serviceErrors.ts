export type ServiceErrorCode =
  | 'SLOT_ALREADY_BOOKED'
  | 'INVALID_STATUS_TRANSITION'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'NETWORK_ERROR'
  | 'AUTH_ERROR'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR';

export class ClinicServiceError extends Error {
  public readonly code: ServiceErrorCode;

  constructor(code: ServiceErrorCode, message: string) {
    super(message);
    this.name = 'ClinicServiceError';
    this.code = code;
  }
}

export const OFFLINE_MUTATION_MESSAGE =
  'No hay conexión en este momento. Verifica tu internet e inténtalo nuevamente';

interface FirebaseLikeError {
  code?: string;
  message?: string;
}

function isFirebaseLikeError(error: unknown): error is FirebaseLikeError {
  return typeof error === 'object' && error !== null && 'code' in error;
}

/**
 * Traduce errores de red o permisos de Firebase a mensajes claros en español
 * sin exponer detalles técnicos internos al usuario final.
 */
export function mapFirestoreError(error: unknown, fallbackMessage: string): ClinicServiceError {
  if (error instanceof ClinicServiceError) {
    return error;
  }

  if (isFirebaseLikeError(error) && typeof error.code === 'string') {
    if (error.code === 'unavailable' || error.code === 'network-request-failed') {
      return new ClinicServiceError('NETWORK_ERROR', OFFLINE_MUTATION_MESSAGE);
    }
    if (error.code === 'permission-denied' || error.code === 'unauthenticated') {
      return new ClinicServiceError(
        'UNAUTHORIZED',
        'No tienes permisos para realizar esta acción.'
      );
    }
    if (error.code === 'not-found') {
      return new ClinicServiceError('NOT_FOUND', 'El registro solicitado no fue encontrado.');
    }
  }

  return new ClinicServiceError('UNKNOWN_ERROR', fallbackMessage);
}
