import type { TFunction } from 'i18next';
import { ApiError } from '../services/api';

export function apiErrorMessage(error: unknown, t: TFunction): string {
  if (!(error instanceof ApiError)) return t('errors.unexpected');
  const keyByCode: Record<string, string> = {
    NETWORK_ERROR: 'errors.network', TIMEOUT: 'errors.timeout', HTTP_400: 'errors.badRequest',
    VALIDATION_ERROR: 'errors.validation', HTTP_401: 'errors.unauthorized', HTTP_403: 'errors.forbidden',
    HTTP_404: 'errors.notFound', HTTP_409: 'errors.conflict', HTTP_422: 'errors.validation',
    RATE_LIMITED: 'errors.rateLimit', HTTP_429: 'errors.rateLimit', HTTP_500: 'errors.server',
    HTTP_503: 'errors.unavailable', INVALID_RESPONSE: 'errors.invalidResponse',
  };
  const key = keyByCode[error.code];
  return key ? t(key) : (error.message || t('errors.unexpected'));
}
