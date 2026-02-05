/**
 * Requirements:
 * - Build JIRA API URLs deterministically for cloud/server.
 * - Normalize and validate auth config before requests.
 * - Convert network/format failures into user-friendly errors.
 * - Log request and parsing failures in debug mode.
 */
import { debugError, debugLog } from '../utils/utils';
import { JIRA_API_ENDPOINTS } from '../config/constants';

const makeApiUrl = (baseUrl, path, params = new URLSearchParams()) => {
  const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;

  // Use proxy in development mode
  const isDevelopment = process.env.NODE_ENV === 'development';
  const useProxy = isDevelopment && normalizedBaseUrl.includes('jira.2gis.ru');
  
  let fullPath;
  if (useProxy) {
    // Use proxy for JIRA 2GIS in development
    fullPath = `/api/jira${normalizedPath}`;
  } else {
    fullPath = `${normalizedBaseUrl}${normalizedPath}`;
  }

  const url = new URL(fullPath, useProxy ? 'http://localhost:3000' : undefined);

  params.forEach((value, key) => {
    url.searchParams.append(key, value);
  });

  return url.toString();
};

const getConnectivityErrorMessage = (error) => {
  const message = typeof error?.message === 'string' ? error.message : '';
  const isTypeError = error instanceof TypeError || error?.name === 'TypeError';
  const isNetworkMessage = message.includes('Failed to fetch') || message.includes('NetworkError');

  if (isTypeError || isNetworkMessage) {
    return 'Unable to connect to JIRA. Check VPN, base URL, and network access.';
  }

  return null;
};

const makeAuthenticatedRequest = async (url, config = null) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }

  // Validate config
  const errors = [];
  if (!config.baseUrl) {
    errors.push('JIRA Base URL is required');
  }
  
  if (config.serverType === 'cloud' && !config.apiToken) {
    errors.push('JIRA API Token is required for Cloud JIRA');
  }
  
  if (config.serverType === 'server' && !config.password) {
    errors.push('JIRA Password is required for Server JIRA');
  }
  
  if (!config.username) {
    errors.push('JIRA Username is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration error: ${errors.join(', ')}`);
  }

  // Create auth headers
  let authHeader;
  if (config.serverType === 'cloud') {
    authHeader = `Basic ${btoa(`${config.username}:${config.apiToken}`)}`;
  } else {
    authHeader = `Basic ${btoa(`${config.username}:${config.password}`)}`;
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': authHeader,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication failed. Please check your JIRA credentials.');
      } else if (response.status === 403) {
        throw new Error('Access forbidden. Please check your permissions.');
      } else if (response.status === 404) {
        throw new Error('Resource not found. Please check the JIRA URL and board ID.');
      }
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response;
  } catch (error) {
    debugError('API request failed:', error);
    const connectivityMessage = getConnectivityErrorMessage(error);
    if (connectivityMessage) {
      throw new Error(connectivityMessage);
    }
    throw error;
  }
};

const parseJsonResponse = async (response) => {
  const contentType = response.headers.get('content-type') || '';
  const responseText = await response.text();

  if (!contentType.includes('application/json')) {
    debugError('Non-JSON response received from JIRA', {
      contentType,
      responseSnippet: responseText.slice(0, 200)
    });
    throw new Error('Unexpected response from JIRA. Check VPN, base URL, and access permissions.');
  }

  if (!responseText) {
    throw new Error('Empty response from JIRA. Check VPN, base URL, and access permissions.');
  }

  try {
    return JSON.parse(responseText);
  } catch (error) {
    debugError('Failed to parse JSON response from JIRA', {
      error,
      responseSnippet: responseText.slice(0, 200)
    });
    throw new Error('Invalid JSON response from JIRA. Check VPN, base URL, and access permissions.');
  }
};

const getCFDParams = (boardConfig, activeSwimlanes) => {
  if (!boardConfig || !boardConfig.currentViewConfig) {
    debugError('Board config is not loaded or has incorrect structure', boardConfig);
    return '';
  }

  const swimlaneIds = activeSwimlanes.map((swimlaneId) => `swimlaneId=${swimlaneId}`).join('&');
  const columnIds = boardConfig.currentViewConfig.columns
    .map((column) => `columnId=${column.id}`)
    .join('&');
  return `${swimlaneIds}&${columnIds}`;
};

export const fetchBoardConfig = async (baseUrl, rapidViewId, config) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  try {
    const params = new URLSearchParams({ returnDefaultBoard: 'false', rapidViewId });
    const url = makeApiUrl(baseUrl, JIRA_API_ENDPOINTS.BOARD_CONFIG, params);
    const response = await makeAuthenticatedRequest(url, config);
    return await parseJsonResponse(response);
  } catch (error) {
    debugError('Error fetching board config:', error);
    throw error;
  }
};

export const fetchEditModelConfig = async (baseUrl, rapidViewId, config) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  try {
    const params = new URLSearchParams({ rapidViewId });
    const url = makeApiUrl(baseUrl, JIRA_API_ENDPOINTS.EDIT_MODEL_CONFIG, params);
    const response = await makeAuthenticatedRequest(url, config);
    return await parseJsonResponse(response);
  } catch (error) {
    debugError('Error fetching edit model config:', error);
    throw error;
  }
};

export const fetchCFDData = async (
  baseUrl,
  boardConfig,
  rapidViewId,
  activeSwimlanes,
  filters = [],
  config
) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  try {
    const additionalParams = getCFDParams(boardConfig, activeSwimlanes);
    const params = new URLSearchParams(additionalParams);
    filters.forEach((filter) => {
      params.append(`quickFilterId`, filter);
    });
    params.append('rapidViewId', rapidViewId);
    const url = makeApiUrl(baseUrl, JIRA_API_ENDPOINTS.CFD_DATA, params);

    const response = await makeAuthenticatedRequest(url, config);
    return await parseJsonResponse(response);
  } catch (error) {
    debugError('Error fetching CFD data:', error);
    throw error;
  }
};

// New function to fetch available boards
export const fetchBoards = async (baseUrl, config) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  try {
    const url = makeApiUrl(baseUrl, JIRA_API_ENDPOINTS.BOARDS);
    const response = await makeAuthenticatedRequest(url, config);
    return await parseJsonResponse(response);
  } catch (error) {
    debugError('Error fetching boards:', error);
    throw error;
  }
};

// New function to fetch projects
export const fetchProjects = async (baseUrl, config) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  // Try different API endpoints for JIRA Server compatibility
  const endpoints = [
    '/rest/api/3/project',
    '/rest/api/2/project',
    '/rest/api/1.0/project',
    '/rest/project'  // Some older JIRA versions use this
  ];
  
  let lastError;
  
  for (const endpoint of endpoints) {
    try {
      const url = makeApiUrl(baseUrl, endpoint);
      debugLog(`Trying projects endpoint: ${endpoint}`);
      const response = await makeAuthenticatedRequest(url, config);
      const data = await parseJsonResponse(response);
      debugLog(`Successfully fetched projects from ${endpoint}`, { count: data.length || data.values?.length });
      return data;
    } catch (error) {
      debugError(`Failed to fetch projects from ${endpoint}:`, error);
      lastError = error;
      // Continue to next endpoint
    }
  }
  
  // If all endpoints fail, throw the last error
  throw lastError || new Error('Failed to fetch projects from all API endpoints');
};

// New function to fetch boards for specific project
export const fetchProjectBoards = async (baseUrl, projectKey, config) => {
  if (!config) {
    throw new Error('JIRA configuration is required');
  }
  
  // Try different API endpoints for JIRA Server compatibility
  const endpoints = [
    JIRA_API_ENDPOINTS.BOARDS, // /rest/agile/1.0/board
    '/rest/greenhopper/1.0/rapidview'
  ];
  
  let lastError;
  
  for (const endpoint of endpoints) {
    try {
      const url = makeApiUrl(baseUrl, endpoint, new URLSearchParams({ projectKeyOrId: projectKey }));
      debugLog(`Trying project boards endpoint: ${endpoint}`);
      const response = await makeAuthenticatedRequest(url, config);
      const data = await parseJsonResponse(response);
      
      // Check if we got valid data
      if (data.values && Array.isArray(data.values)) {
        debugLog(`Successfully fetched project boards from ${endpoint}`, { count: data.values.length });
        return data;
      }
    } catch (error) {
      debugError(`Failed to fetch project boards from ${endpoint}:`, error);
      lastError = error;
      // Continue to next endpoint
    }
  }
  
  // If all endpoints fail, throw the last error
  throw lastError || new Error('Failed to fetch project boards from all API endpoints');
};
