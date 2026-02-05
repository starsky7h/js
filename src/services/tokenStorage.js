/**
 * Token Storage Service
 * 
 * Manages JWT token persistence in browser localStorage.
 * Provides methods for storing, retrieving, and validating tokens.
 * 
 * Based on React best practices from Context7 documentation.
 */

const TOKEN_KEY = 'jira_metrics_auth_token';
const REFRESH_TOKEN_KEY = 'jira_metrics_refresh_token';

/**
 * Decode JWT token payload without verification
 * @param {string} token - JWT token string
 * @returns {object|null} Decoded payload or null if invalid
 */
function decodeToken(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    
    // Decode base64url payload
    const payload = parts[1];
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode token:', error);
    return null;
  }
}

/**
 * Get JWT token from localStorage
 * @returns {string|null} Token string or null if not found
 */
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get token from localStorage:', error);
    return null;
  }
}

/**
 * Store JWT token in localStorage
 * @param {string} token - JWT token to store
 */
export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to set token in localStorage:', error);
  }
}

/**
 * Remove JWT token from localStorage
 */
export function removeToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to remove token from localStorage:', error);
  }
}

/**
 * Get refresh token from localStorage
 * @returns {string|null} Refresh token or null if not found
 */
export function getRefreshToken() {
  try {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch (error) {
    console.error('Failed to get refresh token from localStorage:', error);
    return null;
  }
}

/**
 * Store refresh token in localStorage
 * @param {string} token - Refresh token to store
 */
export function setRefreshToken(token) {
  try {
    localStorage.setItem(REFRESH_TOKEN_KEY, token);
  } catch (error) {
    console.error('Failed to set refresh token in localStorage:', error);
  }
}

/**
 * Check if JWT token is expired
 * @param {string} token - JWT token to check
 * @returns {boolean} True if token is expired or invalid
 */
export function isTokenExpired(token) {
  if (!token) {
    return true;
  }
  
  const payload = decodeToken(token);
  if (!payload || !payload.exp) {
    return true;
  }
  
  // JWT exp is in seconds, Date.now() is in milliseconds
  const currentTime = Date.now() / 1000;
  return payload.exp < currentTime;
}

/**
 * Get user information from token
 * @param {string} token - JWT token
 * @returns {object|null} User info or null if invalid
 */
export function getUserFromToken(token) {
  if (!token) {
    return null;
  }
  
  const payload = decodeToken(token);
  if (!payload) {
    return null;
  }
  
  // Extract user info from token payload
  // Backend uses 'sub' for user ID and may include email
  return {
    id: payload.sub,
    email: payload.email || 'unknown',
    username: payload.email?.split('@')[0] || 'user',
  };
}

// Default export with all methods
export default {
  getToken,
  setToken,
  getAccessToken: getToken,
  setAccessToken: setToken,
  getRefreshToken,
  setRefreshToken,
  removeToken,
  isTokenExpired,
  getUserFromToken,
};
