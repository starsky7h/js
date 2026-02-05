/**
 * Unit Tests for API Client Service
 * 
 * Tests specific examples and edge cases for API client functionality.
 * 
 * Requirements: 2.1, 2.2, 5.5, 8.1, 8.2
 */

import apiClient, {
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ServerError,
  NetworkError,
} from '../apiClient';

// Mock fetch globally
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => {
      store[key] = value.toString();
    },
    removeItem: (key) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('API Client Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    apiClient.clearToken();
  });

  describe('Authentication', () => {
    test('login success returns token and user', async () => {
      const mockResponse = {
        access_token: 'test-jwt-token',
        token_type: 'bearer',
        user: {
          id: 1,
          username: 'testuser',
          email: 'test@example.com',
        },
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.login('testuser', 'password123');

      expect(result).toEqual(mockResponse);
      expect(apiClient.token).toBe('test-jwt-token');
      expect(localStorage.getItem('jira_metrics_auth_token')).toBe('test-jwt-token');
    });

    test('login failure throws error', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Invalid credentials' }),
      });

      await expect(apiClient.login('testuser', 'wrongpassword')).rejects.toThrow(
        UnauthorizedError
      );
      await expect(apiClient.login('testuser', 'wrongpassword')).rejects.toThrow(
        'Invalid credentials'
      );
    });

    test('register success', async () => {
      const mockResponse = {
        id: 1,
        username: 'newuser',
        email: 'new@example.com',
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.register('newuser', 'new@example.com', 'password123');

      expect(result).toEqual(mockResponse);
    });

    test('register with duplicate username fails', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ detail: 'Username already exists' }),
      });

      await expect(
        apiClient.register('existinguser', 'test@example.com', 'password123')
      ).rejects.toThrow('Username already exists');
    });
  });

  describe('Token Management', () => {
    test('setToken stores token', () => {
      apiClient.setToken('test-token');

      expect(apiClient.token).toBe('test-token');
      expect(localStorage.getItem('jira_metrics_auth_token')).toBe('test-token');
    });

    test('clearToken removes token', () => {
      apiClient.setToken('test-token');
      apiClient.clearToken();

      expect(apiClient.token).toBeNull();
      expect(localStorage.getItem('jira_metrics_auth_token')).toBeNull();
    });

    test('getAuthHeaders returns Authorization header with token', () => {
      apiClient.setToken('test-token');

      const headers = apiClient.getAuthHeaders();

      expect(headers).toEqual({
        Authorization: 'Bearer test-token',
      });
    });

    test('getAuthHeaders returns empty object when no token', () => {
      const headers = apiClient.getAuthHeaders();

      expect(headers).toEqual({});
    });
  });

  describe('JIRA Settings', () => {
    beforeEach(() => {
      apiClient.setToken('test-token');
    });

    test('getSettings returns settings', async () => {
      const mockSettings = {
        id: 1,
        jira_url: 'https://jira.example.com',
        jira_username: 'user@example.com',
        board_id: '123',
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSettings,
      });

      const result = await apiClient.getSettings();

      expect(result).toEqual(mockSettings);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/settings'),
        expect.objectContaining({
          headers: expect.objectContaining({
            Authorization: 'Bearer test-token',
          }),
        })
      );
    });

    test('createSettings creates new settings', async () => {
      const newSettings = {
        jira_url: 'https://jira.example.com',
        jira_username: 'user@example.com',
        jira_api_token: 'token123',
        board_id: '123',
      };

      const mockResponse = { id: 1, ...newSettings };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.createSettings(newSettings);

      expect(result).toEqual(mockResponse);
    });

    test('updateSettings updates existing settings', async () => {
      const updatedSettings = {
        jira_url: 'https://jira.example.com',
        jira_username: 'updated@example.com',
        jira_api_token: 'newtoken',
        board_id: '456',
      };

      const mockResponse = { id: 1, ...updatedSettings };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const result = await apiClient.updateSettings(1, updatedSettings);

      expect(result).toEqual(mockResponse);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/settings/1'),
        expect.objectContaining({
          method: 'PUT',
        })
      );
    });

    test('deleteSettings deletes settings', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => null,
      });

      await apiClient.deleteSettings(1);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/settings/1'),
        expect.objectContaining({
          method: 'DELETE',
        })
      );
    });
  });

  describe('Error Handling', () => {
    test('401 response clears token and throws UnauthorizedError', async () => {
      apiClient.setToken('test-token');

      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ detail: 'Token expired' }),
      });

      await expect(apiClient.getSettings()).rejects.toThrow(UnauthorizedError);
      expect(apiClient.token).toBeNull();
    });

    test('403 response throws ForbiddenError', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({ detail: 'Access denied' }),
      });

      await expect(apiClient.getSettings()).rejects.toThrow(ForbiddenError);
      await expect(apiClient.getSettings()).rejects.toThrow('Access denied');
    });

    test('404 response throws NotFoundError', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      });

      await expect(apiClient.getSettings()).rejects.toThrow(NotFoundError);
    });

    test('500 response throws ServerError', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ detail: 'Internal server error' }),
      });

      await expect(apiClient.getSettings()).rejects.toThrow(ServerError);
      await expect(apiClient.getSettings()).rejects.toThrow('Server error occurred');
    });

    test('network error throws NetworkError', async () => {
      global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

      await expect(apiClient.getSettings()).rejects.toThrow(NetworkError);
      await expect(apiClient.getSettings()).rejects.toThrow('Unable to connect to server');
    });

    test('timeout throws NetworkError', async () => {
      const originalTimeout = apiClient.timeout;
      apiClient.timeout = 100;

      global.fetch.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(() => resolve({ ok: true, json: async () => ({}) }), 200);
          })
      );

      await expect(apiClient.getSettings()).rejects.toThrow(NetworkError);
      await expect(apiClient.getSettings()).rejects.toThrow('Request timeout');

      apiClient.timeout = originalTimeout;
    });

    test('handles response without JSON body', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: async () => {
          throw new Error('Not JSON');
        },
      });

      await expect(apiClient.getSettings()).rejects.toThrow(ServerError);
    });
  });

  describe('Base URL Configuration', () => {
    test('uses environment variable for base URL', () => {
      const originalEnv = process.env.REACT_APP_API_BASE_URL;
      process.env.REACT_APP_API_BASE_URL = 'https://api.example.com';

      const client = new (apiClient.constructor)();

      expect(client.baseURL).toBe('https://api.example.com');

      process.env.REACT_APP_API_BASE_URL = originalEnv;
    });

    test('falls back to localhost when no environment variable', () => {
      const originalEnv = process.env.REACT_APP_API_BASE_URL;
      delete process.env.REACT_APP_API_BASE_URL;

      const client = new (apiClient.constructor)();

      expect(client.baseURL).toBe('http://localhost:8000');

      process.env.REACT_APP_API_BASE_URL = originalEnv;
    });
  });
});
