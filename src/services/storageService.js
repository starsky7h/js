import { STORAGE_KEYS } from '../config/constants';

export const storageService = {
  // Save JIRA configuration (DEPRECATED - use saveJiraSelections instead)
  // This method is kept for backward compatibility but should not be used for new code
  saveJiraConfig(config) {
    console.warn('saveJiraConfig is deprecated. Use saveJiraSelections for non-sensitive data.');
    return this.saveJiraSelections(config);
  },

  // Save only non-sensitive JIRA selections (project, board)
  // Credentials should NEVER be stored in localStorage - use backend instead
  saveJiraSelections(selections) {
    try {
      const safeData = {
        selectedProject: selections.selectedProject,
        selectedBoard: selections.selectedBoard,
      };
      localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(safeData));
      return true;
    } catch (error) {
      console.error('Failed to save JIRA selections:', error);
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

  // Migrate old localStorage data by removing sensitive fields
  migrateJiraConfig() {
    try {
      const config = this.loadJiraConfig();
      if (config && (config.baseUrl || config.username || config.password || config.apiToken)) {
        console.log('Migrating localStorage: removing sensitive credentials');
        const safeData = {
          selectedProject: config.selectedProject,
          selectedBoard: config.selectedBoard,
        };
        localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(safeData));
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to migrate JIRA config:', error);
      return false;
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

  // Clear last selected board (e.g. when Jira settings are changed)
  clearLastBoard() {
    try {
      localStorage.removeItem(STORAGE_KEYS.LAST_BOARD);
      return true;
    } catch (error) {
      console.error('Failed to clear last board:', error);
      return false;
    }
  },

  // Clear project/board selections only (when Jira connection changed; backend jira_project_board is cleared separately)
  clearProjectBoardSelections() {
    this.removeJiraConfig();
    this.clearLastBoard();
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
