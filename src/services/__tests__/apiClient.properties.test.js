/**
 * Property-Based Tests for API Client Service
 * 
 * Tests universal properties for API client behavior.
 * Uses fast-check library for property-based testing.
 * 
 * Feature: frontend-backend-integration
 */

import * as fc from 'fast-check';
import apiClient, {
  APIError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ServerError,
  NetworkError,
} from '../apiClient';
import { setToken, removeToken } from '../tokenStorage';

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
    removeToken: (key) => {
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

describe('API Client Property-Based Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    apiClient.clearToken();
  });

  // Feature: frontend-backend-integration, Property 2: Token Inclusion in Authenticated Requests
  // Validates: Requirements 3.5
  test('Property 2: Token inclusion in authenticated requests - for any valid token, requests include Bearer token in Authorization header', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 10, maxLength: 200 }),
        async (token) => {
          // Setup: set token
          apiClient.setToken(token);

          // Mock successful response
          global.fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ data: 'test' }),
          });

          // Action: make authenticated request
          await apiClient.getSettings();

          // Assertion: fetch should be called with Authorization header
          expect(global.fetch).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
              headers: expect.objectContaining({
                Authorization: `Bearer ${token}`,
              }),
            })
          );

          // Cleanup
          apiClient.clearToken();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Token persistence - for any token set via setToken, subsequent requests use that token', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 10 }),
        fc.string({ minLength: 10 }),
        async (token1, token2) => {
          // Setup: set first token
          apiClient.setToken(token1);

          // Mock response
          global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ data: 'test' }),
          });

          // Action: make request with first token
          await apiClient.getSettings();
          const firstCall = global.fetch.mock.calls[0];

          // Change token
          apiClient.setToken(token2);

          // Action: make request with second token
          await apiClient.getSettings();
          const secondCall = global.fetch.mock.calls[1];

          // Assertions: each request should use its respective token
          expect(firstCall[1].headers.Authorization).toBe(`Bearer ${token1}`);
          expect(secondCall[1].headers.Authorization).toBe(`Bearer ${token2}`);

          // Cleanup
          apiClient.clearToken();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: No token in unauthenticated requests - login and register do not include Authorization header', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 3 }),
        fc.emailAddress(),
        fc.string({ minLength: 8 }),
        async (username, email, password) => {
          // Mock response
          global.fetch.mockResolvedValue({
            ok: true,
            json: async () => ({ access_token: 'token', user: {} }),
          });

          // Action: make unauthenticated requests
          await apiClient.register(username, email, password);
          const registerCall = global.fetch.mock.calls[0];

          // Assertion: should not include Authorization header
          expect(registerCall[1].headers?.Authorization).toBeUndefined();

          // Cleanup
          apiClient.clearToken();
        }
      ),
      { numRuns: 50 }
    );
  });
});

describe('Error Handling Property-Based Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    apiClient.clearToken();
  });

  // Feature: frontend-backend-integration, Property 9: Unauthorized Request Handling
  // Validates: Requirements 5.5, 8.2
  test('Property 9: Unauthorized request handling - for any 401 response, token is cleared', () => {
    fc.assert(
      fc.asyncProperty(fc.string({ minLength: 10 }), async (token) => {
        // Setup: set token
        apiClient.setToken(token);

        // Mock 401 response
        global.fetch.mockResolvedValueOnce({
          ok: false,
          status: 401,
          json: async () => ({ detail: 'Unauthorized' }),
        });

        // Action: make request that returns 401
        try {
          await apiClient.getSettings();
        } catch (error) {
          // Expected to throw
        }

        // Assertion: token should be cleared
        expect(apiClient.token).toBeNull();
        expect(localStorage.getItem('jira_metrics_auth_token')).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  // Feature: frontend-backend-integration, Property 12: HTTP Error Status Handling
  // Validates: Requirements 8.3, 8.4
  test('Property 12: HTTP error status handling - for any error status, appropriate error is thrown', () => {
    fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          { status: 403, errorClass: ForbiddenError, message: 'Access denied' },
          { status: 404, errorClass: NotFoundError, message: 'Not found' },
          { status: 500, errorClass: ServerError, message: 'Server error occurred' }
        ),
        async (errorConfig) => {
          // Mock error response
          global.fetch.mockResolvedValueOnce({
            ok: false,
            status: errorConfig.status,
            json: async () => ({ detail: errorConfig.message }),
          });

          // Action & Assertion: should throw appropriate error
          await expect(apiClient.getSettings()).rejects.toThrow(errorConfig.errorClass);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: frontend-backend-integration, Property 11: Network Error Handling
  // Validates: Requirements 8.1
  test('Property 11: Network error handling - for any network failure, NetworkError is thrown', () => {
    fc.assert(
      fc.asyncProperty(fc.constant(null), async () => {
        // Mock network error (TypeError)
        global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

        // Action & Assertion: should throw NetworkError
        await expect(apiClient.getSettings()).rejects.toThrow(NetworkError);
        await expect(apiClient.getSettings()).rejects.toThrow(
          'Unable to connect to server'
        );
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Timeout handling - for any request exceeding timeout, NetworkError is thrown', () => {
    fc.assert(
      fc.asyncProperty(fc.constant(null), async () => {
        // Set short timeout for testing
        const originalTimeout = apiClient.timeout;
        apiClient.timeout = 100;

        // Mock slow response
        global.fetch.mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              setTimeout(() => resolve({ ok: true, json: async () => ({}) }), 200);
            })
        );

        // Action & Assertion: should throw timeout error
        await expect(apiClient.getSettings()).rejects.toThrow(NetworkError);
        await expect(apiClient.getSettings()).rejects.toThrow('Request timeout');

        // Restore timeout
        apiClient.timeout = originalTimeout;
      }),
      { numRuns: 50 }
    );
  });

  test('Property: Error message preservation - for any error response with detail, error message includes detail', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 5, maxLength: 100 }),
        async (errorMessage) => {
          // Mock error response with custom message
          global.fetch.mockResolvedValueOnce({
            ok: false,
            status: 400,
            json: async () => ({ detail: errorMessage }),
          });

          // Action & Assertion: error should include the message
          try {
            await apiClient.getSettings();
            fail('Should have thrown an error');
          } catch (error) {
            expect(error.message).toBe(errorMessage);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('Authentication Property-Based Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    apiClient.clearToken();
  });

  test('Property: Login token storage - for any successful login, token is stored', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 3 }),
        fc.string({ minLength: 8 }),
        fc.string({ minLength: 20 }),
        async (username, password, accessToken) => {
          // Mock successful login response
          global.fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
              access_token: accessToken,
              token_type: 'bearer',
              user: { id: 1, username, email: 'test@example.com' },
            }),
          });

          // Action: login
          await apiClient.login(username, password);

          // Assertion: token should be stored
          expect(apiClient.token).toBe(accessToken);
          expect(localStorage.getItem('jira_metrics_auth_token')).toBe(accessToken);

          // Cleanup
          apiClient.clearToken();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Login uses form data - for any credentials, login sends form-urlencoded data', () => {
    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 3 }),
        fc.string({ minLength: 8 }),
        async (username, password) => {
          // Mock response
          global.fetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ access_token: 'token', user: {} }),
          });

          // Action: login
          await apiClient.login(username, password);

          // Assertion: should use form-urlencoded content type
          expect(global.fetch).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
              method: 'POST',
              headers: expect.objectContaining({
                'Content-Type': 'application/x-www-form-urlencoded',
              }),
            })
          );

          // Cleanup
          apiClient.clearToken();
        }
      ),
      { numRuns: 100 }
    );
  });
});
