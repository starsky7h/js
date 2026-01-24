import React, { useEffect, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Routes, Route, Navigate } from 'react-router-dom';
import { getOrCreateSessionId, sendAnalyticsEvent } from './utils/google-analytics';
import { GlobalSettingsProvider } from './contexts/GlobalSettingsContext';
import { JiraDataProvider } from './contexts/JiraDataContext';
import SetupPage from './pages/SetupPage';
import MainPage from './pages/MainPage';
import { APP_ROUTES } from './config/constants';
import { storageService } from './services/storageService';
import { logger } from './utils/logger';

import './styles/App.css';

const theme = createTheme({
  palette: {
    mode: 'light',
  },
});

function App() {
  const [isConfigured, setIsConfigured] = useState(false);
  const [jiraConfig, setJiraConfig] = useState(null);

  useEffect(() => {
    logger.info('App component mounted');
    
    sendAnalyticsEvent('plugin_interacted', {
      action: 'Open',
      label: 'Plugin Opened',
    });

    window.addEventListener('click', getOrCreateSessionId);

    // Check if JIRA configuration exists
    const savedConfig = storageService.loadJiraConfig();
    logger.info('Loading saved config', { hasConfig: !!savedConfig });
    
    if (savedConfig) {
      setJiraConfig(savedConfig);
      setIsConfigured(true);
      logger.info('Configuration loaded successfully', { 
        baseUrl: savedConfig.baseUrl,
        serverType: savedConfig.serverType,
        hasSelectedBoard: !!savedConfig.selectedBoard
      });
    } else {
      logger.info('No saved configuration found');
    }

    return () => {
      window.removeEventListener('click', getOrCreateSessionId);
      logger.info('App component unmounted');
    };
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <Routes>
        <Route 
          path={APP_ROUTES.SETUP} 
          element={
            <GlobalSettingsProvider>
              <SetupPage />
            </GlobalSettingsProvider>
          } 
        />
        <Route 
          path={APP_ROUTES.MAIN} 
          element={
            isConfigured ? (
              <GlobalSettingsProvider>
                <JiraDataProvider>
                  <MainPage />
                </JiraDataProvider>
              </GlobalSettingsProvider>
            ) : (
              <Navigate to={APP_ROUTES.SETUP} replace />
            )
          } 
        />
        <Route 
          path="/" 
          element={
            <Navigate to={isConfigured ? APP_ROUTES.MAIN : APP_ROUTES.SETUP} replace />
          } 
        />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
