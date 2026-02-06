/**
 * Unit tests for errorResolver.
 * Requirements: Unified error handling - verify mapping of errors to user messages.
 */

import { resolveError, resolveByCode } from '../errorResolver';
import {
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ServerError,
  NetworkError,
  APIError,
} from '../../services/apiClient';

describe('errorResolver', () => {
  describe('resolveError', () => {
    test('maps UnauthorizedError to UNAUTHORIZED', () => {
      const err = new UnauthorizedError('Token expired');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Сессия истекла');
      expect(result.description).toBe('Пожалуйста, войдите снова');
      expect(result.label).toBe('АВТОРИЗАЦИЯ');
    });

    test('maps NetworkError to NETWORK', () => {
      const err = new NetworkError('Unable to connect');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Ошибка сети');
      expect(result.description).toContain('подключение');
    });

    test('maps NetworkError with timeout to NETWORK_TIMEOUT', () => {
      const err = new NetworkError('Request timeout - please try again');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Ошибка сети');
      expect(result.description).toContain('время ожидания');
    });

    test('maps APIError status 422 to CREDENTIALS_CORRUPTED', () => {
      const err = new APIError('Decryption failed', 422);
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Данные повреждены');
    });

    test('maps APIError status 409 to REGISTRATION_FAILED', () => {
      const err = new APIError('Email already exists', 409);
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Ошибка регистрации');
    });

    test('maps ForbiddenError to FORBIDDEN', () => {
      const err = new ForbiddenError('Access denied');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Доступ запрещён');
    });

    test('maps NotFoundError to NOT_FOUND', () => {
      const err = new NotFoundError('Resource not found');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Не найдено');
    });

    test('maps ServerError to SERVER_ERROR', () => {
      const err = new ServerError('Internal error');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Ошибка сервера');
    });

    test('maps object with code to corresponding message', () => {
      const result = resolveError({ code: 'JIRA_URL_REQUIRED' });
      expect(result.severity).toBe('warning');
      expect(result.title).toBe('Заполните поля');
    });

    test('maps JIRA unexpected response Error to JIRA_UNEXPECTED_RESPONSE', () => {
      const err = new Error('Unexpected response from JIRA. Check VPN, base URL, and access permissions.');
      const result = resolveError(err);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Некорректный ответ JIRA');
      expect(result.description).toBe('Проверьте VPN, базовый URL и права доступа');
      expect(result.label).toBe('JIRA');
    });

    test('maps JIRA unexpected response string to JIRA_UNEXPECTED_RESPONSE', () => {
      const result = resolveError('Invalid JSON response from JIRA. Check VPN, base URL, and access permissions.');
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Некорректный ответ JIRA');
    });

    test('maps string to UNKNOWN with string as description', () => {
      const result = resolveError('Custom error message');
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Неизвестная ошибка');
      expect(result.description).toBe('Custom error message');
    });

    test('returns UNKNOWN for null', () => {
      const result = resolveError(null);
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Неизвестная ошибка');
    });
  });

  describe('resolveByCode', () => {
    test('returns message for valid code', () => {
      const result = resolveByCode('SETTINGS_SAVED');
      expect(result.severity).toBe('success');
      expect(result.title).toBe('Успешно');
      expect(result.description).toContain('сохранены');
    });

    test('returns UNKNOWN for invalid code', () => {
      const result = resolveByCode('INVALID_CODE');
      expect(result.severity).toBe('error');
      expect(result.title).toBe('Неизвестная ошибка');
    });
  });
});
