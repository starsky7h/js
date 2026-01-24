import { STORAGE_KEYS } from '../config/constants';

export const storageService = {
  // Save JIRA configuration
  saveJiraConfig(config) {
    try {
      localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('Failed to save JIRA config:', error);
      return false;
    }
  },

  // Load JIRA configuration
  loadJiraConfig() {
    try {
      const config = localStorage.getItem(STORAGE_KEYS.JIRA_CONFIG);
      return config ? JSON.parse(config) : null;
    } catch (error) {
      console.error('Failed to load JIRA config:', error);
      return null;
    }
  },

  // Remove JIRA configuration
  removeJiraConfig() {
    try {
      localStorage.removeItem(STORAGE_KEYS.JIRA_CONFIG);
      return true;
    } catch (error) {
      console.error('Failed to remove JIRA config:', error);
      return false;
    }
  },

  // Save last selected board
  saveLastBoard(board) {
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_BOARD, JSON.stringify(board));
      return true;
    } catch (error) {
      console.error('Failed to save last board:', error);
      return false;
    }
  },

  // Load last selected board
  loadLastBoard() {
    try {
      const board = localStorage.getItem(STORAGE_KEYS.LAST_BOARD);
      return board ? JSON.parse(board) : null;
    } catch (error) {
      console.error('Failed to load last board:', error);
      return null;
    }
  },

  // Save user preferences
  saveUserPreferences(preferences) {
    try {
      localStorage.setItem(STORAGE_KEYS.USER_PREFERENCES, JSON.stringify(preferences));
      return true;
    } catch (error) {
      console.error('Failed to save user preferences:', error);
      return false;
    }
  },

  // Load user preferences
  loadUserPreferences() {
    try {
      const preferences = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      return preferences ? JSON.parse(preferences) : {};
    } catch (error) {
      console.error('Failed to load user preferences:', error);
      return {};
    }
  },

  // Clear all storage
  clearAll() {
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
      return true;
    } catch (error) {
      console.error('Failed to clear storage:', error);
      return false;
    }
  }
};
