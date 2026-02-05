/**
 * Authentication Context
 * 
 * Manages global authentication state across the application.
 * Provides login, register, logout, and session restoration functionality.
 * 
 * Based on React Context API best practices from Context7 documentation.
 * 
 * Requirements: 2.3, 2.4, 2.5, 3.1, 3.2, 3.4
 */

import { createContext, useState, useCallback, useMemo, useEffect, useContext } from 'react';
import apiClient from '../services/apiClient';
import { getToken, getUserFromToken, isTokenExpired } from '../services/tokenStorage';

// Create AuthContext with default values
const AuthContext = createContext({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  checkAuth: () => {},
});

/**
 * AuthProvider Component
 * 
 * Wraps the application and provides authentication state and methods.
 * 
 * @param {object} props - Component props
 * @param {React.ReactNode} props.children - Child components
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Derived state: user is authenticated if token exists and user is set
  const isAuthenticated = Boolean(token && user);

  /**
   * Check authentication status on mount
   * Restores session from stored token if valid
   */
  const checkAuth = useCallback(() => {
    setIsLoading(true);
    
    try {
      const storedToken = getToken();
      
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      // Check if token is expired
      if (isTokenExpired(storedToken)) {
        // Token expired, clear it
        apiClient.clearToken();
        setToken(null);
        setUser(null);
        setIsLoading(false);
        return;
      }

      // Token is valid, restore session
      const userData = getUserFromToken(storedToken);
      if (userData) {
        setToken(storedToken);
        setUser(userData);
        apiClient.setToken(storedToken);
      }
    } catch (error) {
      console.error('Failed to restore session:', error);
      apiClient.clearToken();
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Login user with email and password
   * 
   * @param {string} email - User email
   * @param {string} password - Password
   * @throws {Error} If login fails
   */
  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    
    try {
      const response = await apiClient.login(email, password);
      console.log('AuthContext - Login response:', response);
      
      // Check if response is valid
      if (!response) {
        throw new Error('No response from login');
      }
      
      // Extract user info and token
      const { access_token, user: userData } = response;
      
      if (!access_token) {
        throw new Error('No access token in response');
      }
      
      if (!userData) {
        throw new Error('No user data in response');
      }
      
      console.log('AuthContext - Setting token and user:', { access_token, userData });
      
      // Update state
      setToken(access_token);
      setUser(userData);
      
      return response;
    } catch (error) {
      console.error('AuthContext - Login error:', error);
      // Clear state on error
      setToken(null);
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Register new user
   * 
   * @param {string} email - Email
   * @param {string} password - Password
   * @throws {Error} If registration fails
   */
  const register = useCallback(async (email, password) => {
    setIsLoading(true);
    
    try {
      const response = await apiClient.register(email, password);
      return response;
    } catch (error) {
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Logout user
   * Clears authentication state and token storage
   */
  const logout = useCallback(() => {
    apiClient.clearToken();
    setToken(null);
    setUser(null);
  }, []);

  // Check authentication on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Memoize context value to prevent unnecessary re-renders
  // Following Context7 best practices for performance optimization
  const contextValue = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      isLoading,
      login,
      register,
      logout,
      checkAuth,
    }),
    [user, token, isAuthenticated, isLoading, login, register, logout, checkAuth]
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

/**
 * Custom hook to use AuthContext
 * 
 * @returns {object} Authentication context value
 * @throws {Error} If used outside AuthProvider
 */
export function useAuth() {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}
