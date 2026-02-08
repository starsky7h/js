export const APP_ROUTES = {
  MAIN: '/',
  REPORTS: '/reports',
  SETTINGS: '/settings',
  BOARD_SELECT: '/board-select',
};

/** Dispatched when user saves new Jira settings; App should re-check configuration (project/board cleared on backend). */
export const JIRA_SETTINGS_CHANGED_EVENT = 'jira-settings-changed';

export const JIRA_API_ENDPOINTS = {
  BOARD_CONFIG: '/rest/greenhopper/1.0/xboard/config.json',
  EDIT_MODEL_CONFIG: '/rest/greenhopper/1.0/rapidviewconfig/editmodel.json',
  CFD_DATA: '/rest/greenhopper/1.0/rapid/charts/cumulativeflowdiagram.json',
  BOARDS: '/rest/agile/1.0/board'
};

export const STORAGE_KEYS = {
  JIRA_CONFIG: 'jira_metrics_config',
  LAST_BOARD: 'jira_metrics_last_board',
  USER_PREFERENCES: 'jira_metrics_preferences'
};

export const CHART_TYPES = {
  CFD: 'cfd',
  LEAD_TIME: 'lead_time',
  PREDICTABILITY: 'predictability'
};

export const DEFAULT_SETTINGS = {
  autoRefresh: false,
  refreshInterval: 300000, // 5 minutes
  theme: 'light',
  exportFormat: 'csv'
};
