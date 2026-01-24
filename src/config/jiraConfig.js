export const JIRA_CONFIG = {
  baseUrl: process.env.REACT_APP_JIRA_BASE_URL || '',
  username: process.env.REACT_APP_JIRA_USERNAME || '',
  apiToken: process.env.REACT_APP_JIRA_API_TOKEN || '',
  password: process.env.REACT_APP_JIRA_PASSWORD || '',
  serverType: process.env.REACT_APP_JIRA_TYPE || 'cloud', // 'cloud' | 'server'
  appName: process.env.REACT_APP_APP_NAME || 'Jira Metrics Plugin',
  version: process.env.REACT_APP_VERSION || '2.0.0'
};

export const isCloudJira = () => JIRA_CONFIG.serverType === 'cloud';
export const isServerJira = () => JIRA_CONFIG.serverType === 'server';

export const getAuthHeaders = () => {
  if (isCloudJira()) {
    return {
      'Authorization': `Basic ${btoa(`${JIRA_CONFIG.username}:${JIRA_CONFIG.apiToken}`)}`,
      'Content-Type': 'application/json'
    };
  } else {
    return {
      'Authorization': `Basic ${btoa(`${JIRA_CONFIG.username}:${JIRA_CONFIG.password}`)}`,
      'Content-Type': 'application/json'
    };
  }
};

export const validateJiraConfig = () => {
  const errors = [];
  
  if (!JIRA_CONFIG.baseUrl) {
    errors.push('JIRA Base URL is required');
  }
  
  if (isCloudJira() && !JIRA_CONFIG.apiToken) {
    errors.push('JIRA API Token is required for Cloud JIRA');
  }
  
  if (isServerJira() && !JIRA_CONFIG.password) {
    errors.push('JIRA Password is required for Server JIRA');
  }
  
  if (!JIRA_CONFIG.username) {
    errors.push('JIRA Username is required');
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};
