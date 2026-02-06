/**
 * Resolves errors to user-facing alert config (severity, title, description, label).
 * Maps API errors, validation errors, and raw strings to ERROR_MESSAGES entries.
 * Requirements: Unified error handling - deterministic error-to-message mapping.
 *
 * @param {Error|{code: string, message?: string}|string} error
 * @returns {{severity: string, title: string, description: string, label?: string}}
 */

import {
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ServerError,
  NetworkError,
  APIError,
} from '../services/apiClient';
import { ERROR_MESSAGES } from '../config/errorMessages';

const UNKNOWN = ERROR_MESSAGES.UNKNOWN;

export function resolveError(error) {
  if (error == null) {
    return UNKNOWN;
  }

  // Object with code - direct lookup
  if (typeof error === 'object' && error.code && ERROR_MESSAGES[error.code]) {
    const entry = ERROR_MESSAGES[error.code];
    return { ...entry };
  }

  // API/Error instances
  if (error instanceof UnauthorizedError) {
    return { ...ERROR_MESSAGES.UNAUTHORIZED };
  }
  if (error instanceof ForbiddenError) {
    return { ...ERROR_MESSAGES.FORBIDDEN };
  }
  if (error instanceof NotFoundError) {
    return { ...ERROR_MESSAGES.NOT_FOUND };
  }
  if (error instanceof ServerError) {
    return { ...ERROR_MESSAGES.SERVER_ERROR };
  }
  if (error instanceof NetworkError) {
    const msg = error.message || '';
    if (msg.toLowerCase().includes('timeout')) {
      return { ...ERROR_MESSAGES.NETWORK_TIMEOUT };
    }
    return { ...ERROR_MESSAGES.NETWORK };
  }
  if (error instanceof APIError) {
    if (error.status === 422) {
      return { ...ERROR_MESSAGES.CREDENTIALS_CORRUPTED };
    }
    if (error.status === 409) {
      return { ...ERROR_MESSAGES.REGISTRATION_FAILED };
    }
    return { ...ERROR_MESSAGES.UNKNOWN, description: error.message || UNKNOWN.description };
  }

  // Generic Error
  if (error instanceof Error) {
    const msg = error.message || '';
    if (msg.includes('credentials') || msg.includes('corrupted') || msg.includes('decrypt')) {
      return { ...ERROR_MESSAGES.CREDENTIALS_CORRUPTED };
    }
    if (msg.includes('Сессия') || msg.includes('session') || msg.includes('Unauthorized')) {
      return { ...ERROR_MESSAGES.UNAUTHORIZED };
    }
    if (msg.includes('from JIRA') && msg.includes('base URL')) {
      return { ...ERROR_MESSAGES.JIRA_UNEXPECTED_RESPONSE };
    }
    return { ...UNKNOWN, description: msg || UNKNOWN.description };
  }

  // String - use as description with unknown title
  if (typeof error === 'string') {
    if (error.includes('from JIRA') && error.includes('base URL')) {
      return { ...ERROR_MESSAGES.JIRA_UNEXPECTED_RESPONSE };
    }
    return { ...UNKNOWN, description: error };
  }

  return UNKNOWN;
}

/**
 * Resolves a known message code to alert config.
 * Use for success/info/warning when you have the code directly.
 *
 * @param {string} code - Key from ERROR_MESSAGES
 * @returns {{severity: string, title: string, description: string, label?: string}}
 */
export function resolveByCode(code) {
  const entry = ERROR_MESSAGES[code];
  return entry ? { ...entry } : UNKNOWN;
}
