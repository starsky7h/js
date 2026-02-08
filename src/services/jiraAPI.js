/**
 * Requirements:
 * - Build JIRA API URLs deterministically for cloud/server.
 * - Normalize and validate auth config before requests.
 * - Convert network/format failures into user-friendly errors.
 * - Log request and parsing failures in debug mode.
 */
import { debugError, debugLog } from '../utils/utils';
import apiClient from './apiClient';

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
  try {
    // Backend Jira proxy already knows baseUrl and credentials from user settings.
    // Keep function signature for compatibility, but ignore config and baseUrl here.
    const response = await apiClient.getJiraBoardConfig(rapidViewId);
    return response;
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
    const response = await apiClient.getJiraEditModelConfig(rapidViewId);
    return response;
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
  try {
    const additionalParams = getCFDParams(boardConfig, activeSwimlanes);
    const params = new URLSearchParams(additionalParams);
    filters.forEach((filter) => {
      params.append(`quickFilterId`, filter);
    });

    const columnIds = [];
    const swimlaneIds = [];

    // Extract ids from query params the same way frontend used to build them
    params.forEach((value, key) => {
      if (key === 'columnId') {
        columnIds.push(value);
      }
      if (key === 'swimlaneId') {
        swimlaneIds.push(value);
      }
    });

    const response = await apiClient.getJiraCFDData({
      boardId: rapidViewId,
      columnIds,
      swimlaneIds,
      quickFilterIds: filters,
    });
    return response;
  } catch (error) {
    debugError('Error fetching CFD data:', error);
    throw error;
  }
};

// New function to fetch available boards
export const fetchBoards = async (baseUrl, config) => {
  try {
    // Keep signature for callers, use backend proxy instead of direct Jira
    const response = await apiClient.getJiraBoards();
    return response;
  } catch (error) {
    debugError('Error fetching boards:', error);
    throw error;
  }
};

// New function to fetch projects
export const fetchProjects = async (baseUrl, config) => {
  try {
    const data = await apiClient.getJiraProjects();
    debugLog('Fetched Jira projects via backend proxy', {
      count: Array.isArray(data) ? data.length : data?.values?.length,
    });
    return data;
  } catch (error) {
    debugError('Error fetching projects via backend proxy:', error);
    throw error;
  }
};

// New function to fetch boards for specific project
export const fetchProjectBoards = async (baseUrl, projectKey, config) => {
  try {
    const data = await apiClient.getJiraProjectBoards(projectKey);
    debugLog('Fetched project boards via backend proxy', {
      count: data?.values?.length,
    });
    return data;
  } catch (error) {
    debugError('Error fetching project boards via backend proxy:', error);
    throw error;
  }
};
