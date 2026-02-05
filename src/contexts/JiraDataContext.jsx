import { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useGlobalSettings } from './GlobalSettingsContext';
import { fetchBoardConfig, fetchCFDData } from '../services/jiraAPI';
import { debugError, debugLog } from '../utils/utils';
import { storageService } from '../services/storageService';
import apiClient from '../services/apiClient';

const JiraDataContext = createContext();

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

/**
 * Get JIRA credentials from backend
 * Returns config object with credentials needed for JIRA API calls
 */
async function getJiraCredentials() {
  try {
    const settings = await apiClient.getSettings();
    if (!settings) {
      throw new Error('No JIRA settings found. Please configure JIRA connection.');
    }

    const config = {
      baseUrl: settings.jira_url,
      serverType: settings.jira_type,
    };

    if (settings.jira_type === 'cloud') {
      config.username = settings.email;
      config.apiToken = settings.token;
      
      // Validate cloud credentials
      if (!config.username || !config.apiToken) {
        debugError('JIRA Cloud credentials are incomplete', { 
          hasUsername: !!config.username, 
          hasToken: !!config.apiToken 
        });
        throw new Error('JIRA Cloud credentials are incomplete. Please reconfigure your connection.');
      }
    } else {
      config.username = settings.username;
      config.password = settings.password;
      
      // Validate server credentials
      if (!config.username || !config.password) {
        debugError('JIRA Server credentials are incomplete', { 
          hasUsername: !!config.username, 
          hasPassword: !!config.password,
          passwordLength: config.password?.length || 0
        });
        throw new Error('JIRA Server credentials are incomplete. Please reconfigure your connection.');
      }
    }

    debugLog('JIRA credentials loaded successfully', { 
      serverType: config.serverType, 
      baseUrl: config.baseUrl,
      hasCredentials: true
    });
    
    return config;
  } catch (error) {
    // Handle decryption errors (422)
    if (error.status === 422) {
      debugError('Failed to decrypt stored credentials:', error);
      throw new Error('Stored credentials are corrupted. Please reconfigure your JIRA connection.');
    }
    
    debugError('Failed to get JIRA credentials from backend:', error);
    throw error;
  }
}

export function JiraDataProvider({ children }) {
  const {
    jiraBaseUrl,
    setJiraBaseUrl,
    rapidView,
    setRapidView,
    setAllColumns,
    filters,
    setFilters,
    activeSwimlanes,
    setActiveSwimlanes,
    dataSourceOrigin,
  } = useGlobalSettings();

  const [isLoading, setIsLoading] = useState(false);
  const [boardConfig, setBoardConfig] = useState(null);
  const [cfdData, setCFDData] = useState(null);
  const [allSwimlanes, setAllSwimlanes] = useState([]);

  // Load configuration from backend and localStorage on mount
  useEffect(() => {
    const loadInitialConfig = async () => {
      try {
        // Try to load settings from backend first
        const backendConfig = await getJiraCredentials();
        if (backendConfig && backendConfig.baseUrl) {
          debugLog('Loaded JIRA settings from backend', { baseUrl: backendConfig.baseUrl });
          setJiraBaseUrl(backendConfig.baseUrl);
          
          // Load project/board selections from backend
          try {
            const projectBoard = await apiClient.getProjectBoard();
            if (projectBoard && projectBoard.board_data?.id) {
              debugLog('Loaded board selection from backend', { boardId: projectBoard.board_data.id });
              setRapidView(projectBoard.board_data.id);
            }
          } catch (err) {
            debugLog('No project/board in backend, checking localStorage', err);
            // Fall back to localStorage
            const savedConfig = storageService.loadJiraConfig();
            if (savedConfig?.selectedBoard?.id) {
              debugLog('Loaded board selection from localStorage', { boardId: savedConfig.selectedBoard.id });
              setRapidView(savedConfig.selectedBoard.id);
            }
          }
        }
      } catch (error) {
        debugLog('Failed to load backend settings, will use localStorage', error);
        
        // If credentials are incomplete, user needs to reconfigure
        if (error.message?.includes('credentials are incomplete')) {
          debugError('JIRA credentials are incomplete - user needs to reconfigure');
          // Don't load anything - let the app redirect to setup
          return;
        }
        
        // Fall back to localStorage for backward compatibility
        const savedConfig = storageService.loadJiraConfig();
        if (savedConfig) {
          if (savedConfig.baseUrl) {
            setJiraBaseUrl(savedConfig.baseUrl);
          }
          if (savedConfig.selectedBoard?.id) {
            debugLog('Loaded board selection from localStorage', { boardId: savedConfig.selectedBoard.id });
            setRapidView(savedConfig.selectedBoard.id);
          }
        }
      }
    };

    loadInitialConfig();
  }, [setJiraBaseUrl, setRapidView]);

  // Legacy query parameter support (for backward compatibility)
  const query = useQuery();
  const host = query.get('host');
  const rapidViewParam = query.get('rapidView');

  useEffect(() => {
    if (host && rapidViewParam && !jiraBaseUrl) {
      setJiraBaseUrl(host);
      setRapidView(rapidViewParam);
    } else if (!jiraBaseUrl || !rapidView) {
      // Try to load from localStorage
      const savedConfig = storageService.loadJiraConfig();
      if (savedConfig) {
        if (!jiraBaseUrl && savedConfig.baseUrl) {
          setJiraBaseUrl(savedConfig.baseUrl);
        }
        if (!rapidView && savedConfig.selectedBoard?.id) {
          setRapidView(savedConfig.selectedBoard.id);
        }
      }
    }
  }, [host, rapidViewParam, jiraBaseUrl, rapidView, setJiraBaseUrl, setRapidView]);

  useEffect(() => {
    async function loadBoardConfig() {
      debugLog('Initiating loadBoardConfig', { jiraBaseUrl, rapidView });
      if (!jiraBaseUrl || !rapidView) {
        debugLog('Data insufficient for board config load', {
          jiraBaseUrl,
          rapidView,
        });
        return;
      }

      if (dataSourceOrigin === 'file') {
        debugLog('Board config: Cannot load because the data source is set by file.');
        return;
      }

      setIsLoading(true);

      try {
        // Get credentials from backend instead of localStorage
        const config = await getJiraCredentials();
        
        // Update baseUrl from backend settings
        if (config.baseUrl && config.baseUrl !== jiraBaseUrl) {
          setJiraBaseUrl(config.baseUrl);
        }
        
        const boardData = await fetchBoardConfig(config.baseUrl, rapidView, config);
        debugLog('Board config loaded', boardData);
        setBoardConfig(boardData);
        debugLog('Set boardConfig', boardData);

        const newAllSwimlanes = boardData.currentViewConfig.swimlanes || [];
        setAllSwimlanes(newAllSwimlanes);

        setActiveSwimlanes((currentActiveSwimlanes) => {
          if (!currentActiveSwimlanes || currentActiveSwimlanes.length === 0) {
            return newAllSwimlanes.map((s) => s.id);
          }
          return currentActiveSwimlanes;
        });
      } catch (error) {
        debugError('Failed to load board config:', error);
        // Don't set empty object on error, let the error propagate
      } finally {
        setIsLoading(false);
      }
    }

    loadBoardConfig();
  }, [jiraBaseUrl, rapidView]);

  // Загрузка данных CFD
  const loadCFDData = useCallback(async () => {
    debugLog('Initiating loadCFDData', {
      jiraBaseUrl,
      rapidView,
      boardConfig,
      filters,
      activeSwimlanes,
    });
    if (!jiraBaseUrl || !rapidView || !boardConfig || !activeSwimlanes.length) {
      debugLog('Data insufficient for CFD load', {
        jiraBaseUrl,
        rapidView,
        boardConfig,
        activeSwimlanes,
      });
      return;
    }

    if (dataSourceOrigin === 'file') {
      debugLog('CFD: Cannot load because the data source is set by file.');
      return;
    }

    setIsLoading(true);

    try {
      // Get credentials from backend instead of localStorage
      const config = await getJiraCredentials();
      
      const cfdDataLoaded = await fetchCFDData(
        config.baseUrl,
        boardConfig,
        rapidView,
        activeSwimlanes,
        filters,
        config
      );
      debugLog('CFD data loaded', cfdDataLoaded);
      setCFDData(cfdDataLoaded);
      debugLog('Set cfdData');

      setAllColumns(cfdDataLoaded.columns);
    } catch (error) {
      debugError('Failed to load CFD data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [boardConfig, filters, activeSwimlanes, jiraBaseUrl, rapidView]);

  useEffect(() => {
    debugLog('loadCFDData post filters & swimlanes update', {
      filters,
      activeSwimlanes,
    });
    if (boardConfig) {
      loadCFDData(); // Перезагрузка данных CFD с новыми фильтрами
    }
  }, [loadCFDData, filters, activeSwimlanes, boardConfig]);

  const updateActiveSwimlanes = (activeSwimlaneIds) => {
    debugLog('updateActiveSwimlanes', { activeSwimlaneIds });
    setActiveSwimlanes(activeSwimlaneIds);
  };

  const updateUserFilters = useCallback((newFilters) => {
    debugLog('Updating filters', newFilters);
    setFilters(newFilters);
    debugLog('Filters updated');
  }, []);

  const contextValue = useMemo(
    () => ({
      isLoading,
      jiraBaseUrl,
      rapidView,
      boardConfig,
      cfdData,
      filters,
      allSwimlanes,
      activeSwimlanes,
      updateActiveSwimlanes,
      loadCFDData,
      updateUserFilters,
      setBoardConfig,
      setCFDData,
      setAllSwimlanes,
    }),
    [
      isLoading,
      jiraBaseUrl,
      rapidView,
      boardConfig,
      cfdData,
      filters,
      allSwimlanes,
      activeSwimlanes,
    ]
  );

  return <JiraDataContext.Provider value={contextValue}>{children}</JiraDataContext.Provider>;
}

export const useJiraDataContext = () => useContext(JiraDataContext);
