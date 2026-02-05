/**
 * Unit Tests for Token Storage Service
 * 
 * Tests specific examples and edge cases for token storage functionality.
 * 
 * Requirements: 2.3, 3.2, 3.4
 */

import {
  getToken,
  setToken,
  removeToken,
  isTokenExpired,
  getUserFromToken,
} from '../tokenStorage';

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

describe('TokenStorage Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('getToken', () => {
    test('should return null when no token exists', () => {
      const token = getToken();
      expect(token).toBeNull();
    });

    test('should return stored token', () => {
      const testToken = 'test-jwt-token';
      localStorage.setItem('jira_metrics_auth_token', testToken);
      
      const token = getToken();
      expect(token).toBe(testToken);
    });
  });

  describe('setToken', () => {
    test('should store token in localStorage', () => {
      const testToken = 'test-jwt-token';
      setToken(testToken);
      
      const storedToken = localStorage.getItem('jira_metrics_auth_token');
      expect(storedToken).toBe(testToken);
    });

    test('should overwrite existing token', () => {
      setToken('old-token');
      setToken('new-token');
      
      const storedToken = localStorage.getItem('jira_metrics_auth_token');
      expect(storedToken).toBe('new-token');
    });
  });

  describe('removeToken', () => {
    test('should remove token from localStorage', () => {
      setToken('test-token');
      removeToken();
      
      const token = getToken();
      expect(token).toBeNull();
    });

    test('should not throw error when removing non-existent token', () => {
      expect(() => removeToken()).not.toThrow();
    });
  });

  describe('setToken/getToken round trip', () => {
    test('should successfully store and retrieve token', () => {
      const testToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U';
      
      setToken(testToken);
      const retrievedToken = getToken();
      
      expect(retrievedToken).toBe(testToken);
    });
  });

  describe('isTokenExpired', () => {
    /**
     * Create a test JWT token
     * @param {number} expirationSeconds - Seconds from now when token expires
     */
    function createTestToken(expirationSeconds) {
      const header = { alg: 'HS256', typ: 'JWT' };
      const payload = {
        sub: '123',
        username: 'testuser',
        email: 'test@example.com',
        exp: Math.floor(Date.now() / 1000) + expirationSeconds,
      };

      const base64Header = btoa(JSON.stringify(header));
      const base64Payload = btoa(JSON.stringify(payload));
      const signature = 'fake-signature';

      return `${base64Header}.${base64Payload}.${signature}`;
    }

    test('should return true for expired token', () => {
      // Token expired 1 hour ago
      const expiredToken = createTestToken(-3600);
      expect(isTokenExpired(expiredToken)).toBe(true);
    });

    test('should return false for valid token', () => {
      // Token expires in 1 hour
      const validToken = createTestToken(3600);
      expect(isTokenExpired(validToken)).toBe(false);
    });

    test('should return true for null token', () => {
      expect(isTokenExpired(null)).toBe(true);
    });

    test('should return true for undefined token', () => {
      expect(isTokenExpired(undefined)).toBe(true);
    });

    test('should return true for empty string token', () => {
      expect(isTokenExpired('')).toBe(true);
    });

    test('should return true for malformed token', () => {
      expect(isTokenExpired('not-a-valid-jwt')).toBe(true);
    });

    test('should return true for token without exp claim', () => {
      const header = { alg: 'HS256', typ: 'JWT' };
      const payload = { sub: '123', username: 'testuser' }; // No exp

      const base64Header = btoa(JSON.stringify(header));
      const base64Payload = btoa(JSON.stringify(payload));
      const signature = 'fake-signature';

      const tokenWithoutExp = `${base64Header}.${base64Payload}.${signature}`;
      expect(isTokenExpired(tokenWithoutExp)).toBe(true);
    });

    test('should return true for token expiring exactly now', () => {
      // Token expires at current second
      const expiringToken = createTestToken(0);
      expect(isTokenExpired(expiringToken)).toBe(true);
    });
  });

  describe('getUserFromToken', () => {
    function createTestToken(userData) {
      const header = { alg: 'HS256', typ: 'JWT' };
      const payload = {
        sub: userData.id,
        username: userData.username,
        email: userData.email,
        exp: Math.floor(Date.now() / 1000) + 3600,
      };

      const base64Header = btoa(JSON.stringify(header));
      const base64Payload = btoa(JSON.stringify(payload));
      const signature = 'fake-signature';

      return `${base64Header}.${base64Payload}.${signature}`;
    }

    test('should extract user info from valid token', () => {
      const userData = {
        id: '123',
        username: 'testuser',
        email: 'test@example.com',
      };

      const token = createTestToken(userData);
      const user = getUserFromToken(token);

      expect(user).toEqual({
        id: '123',
        username: 'testuser',
        email: 'test@example.com',
      });
    });

    test('should return null for null token', () => {
      const user = getUserFromToken(null);
      expect(user).toBeNull();
    });

    test('should return null for malformed token', () => {
      const user = getUserFromToken('not-a-valid-jwt');
      expect(user).toBeNull();
    });

    test('should return null for empty token', () => {
      const user = getUserFromToken('');
      expect(user).toBeNull();
    });
  });
});
