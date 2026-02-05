/**
 * Property-Based Tests for Token Storage Service
 * 
 * Tests universal properties that should hold for all valid inputs.
 * Uses fast-check library for property-based testing.
 * 
 * Feature: frontend-backend-integration
 */

import * as fc from 'fast-check';
import { setToken, getToken, removeToken, isTokenExpired } from '../tokenStorage';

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

describe('TokenStorage Property-Based Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Feature: frontend-backend-integration, Property 5: Token Removal on Logout
  // Validates: Requirements 3.4
  test('Property 5: Token removal on logout - for any token, after removeToken(), getToken() returns null', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (token) => {
        // Setup: store a token
        setToken(token);
        
        // Action: remove the token
        removeToken();
        
        // Assertion: token should be null
        const retrievedToken = getToken();
        expect(retrievedToken).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Token storage round-trip - for any token string, setToken followed by getToken returns the same token', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (token) => {
        // Action: store and retrieve token
        setToken(token);
        const retrievedToken = getToken();
        
        // Assertion: retrieved token should match stored token
        expect(retrievedToken).toBe(token);
        
        // Cleanup
        removeToken();
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Token overwrite - for any two different tokens, setToken with second token overwrites the first', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        fc.string({ minLength: 1 }),
        (token1, token2) => {
          // Setup: store first token
          setToken(token1);
          
          // Action: store second token
          setToken(token2);
          
          // Assertion: only second token should be retrievable
          const retrievedToken = getToken();
          expect(retrievedToken).toBe(token2);
          
          // Cleanup
          removeToken();
        }
      ),
      { numRuns: 100 }
    );
  });

  test('Property: Empty token handling - getToken returns null when no token is stored', () => {
    fc.assert(
      fc.property(fc.constant(null), () => {
        // Ensure no token is stored
        removeToken();
        
        // Action: try to get token
        const retrievedToken = getToken();
        
        // Assertion: should return null
        expect(retrievedToken).toBeNull();
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Multiple remove operations - removeToken is idempotent', () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (token) => {
        // Setup: store a token
        setToken(token);
        
        // Action: remove token multiple times
        removeToken();
        removeToken();
        removeToken();
        
        // Assertion: token should still be null
        const retrievedToken = getToken();
        expect(retrievedToken).toBeNull();
      }),
      { numRuns: 100 }
    );
  });
});

describe('Token Expiration Property-Based Tests', () => {
  /**
   * Create a valid JWT token for testing
   * @param {number} expirationSeconds - Seconds from now when token expires (negative for expired)
   * @returns {string} JWT token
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

  test('Property: Expired token detection - for any token with exp in the past, isTokenExpired returns true', () => {
    fc.assert(
      fc.property(fc.integer({ min: -3600, max: -1 }), (secondsAgo) => {
        // Create token that expired in the past
        const expiredToken = createTestToken(secondsAgo);
        
        // Assertion: should be detected as expired
        expect(isTokenExpired(expiredToken)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Valid token detection - for any token with exp in the future, isTokenExpired returns false', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 3600 }), (secondsFromNow) => {
        // Create token that expires in the future
        const validToken = createTestToken(secondsFromNow);
        
        // Assertion: should not be detected as expired
        expect(isTokenExpired(validToken)).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Null/undefined token handling - isTokenExpired returns true for null or undefined', () => {
    fc.assert(
      fc.property(fc.constantFrom(null, undefined, ''), (invalidToken) => {
        // Assertion: invalid tokens should be considered expired
        expect(isTokenExpired(invalidToken)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  test('Property: Malformed token handling - isTokenExpired returns true for malformed tokens', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }).filter((s) => !s.includes('.')),
        (malformedToken) => {
          // Assertion: malformed tokens should be considered expired
          expect(isTokenExpired(malformedToken)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});
