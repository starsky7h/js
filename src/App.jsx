import { useEffect, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { getOrCreateSessionId, sendAnalyticsEvent } from './utils/google-analytics';
import { AuthProvider } from './contexts/AuthContext';
import { GlobalSettingsProvider } from './contexts/GlobalSettingsContext';
import { JiraDataProvider } from './contexts/JiraDataContext';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SetupPage from './pages/SetupPage';
import MainLayout from './components/MainLayout';
import ReportsSection from './pages/ReportsSection';
import SettingsSection from './pages/SettingsSection';
import { APP_ROUTES } from './config/constants';
import { storageService } from './services/storageService';
import { logger } from './utils/logger';
import tokenStorage from './services/tokenStorage';
import apiClient from './services/apiClient';

import './styles/App.css';

const theme = createTheme({
  palette: {
    mode: 'light',
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  const [isConfigured, setIsConfigured] = useState(false);
  const [isCheckingConfig, setIsCheckingConfig] = useState(true);
  const location = useLocation();

  // Check configuration from both backend and localStorage
  const checkConfiguration = async () => {
    setIsCheckingConfig(true);
    
    try {
      // Check if we have backend settings
      const token = tokenStorage.getAccessToken();
      if (token) {
        try {
          const backendSettings = await apiClient.getSettings();
          if (backendSettings) {
            logger.info('Backend settings found', { 
              jiraUrl: backendSettings.jira_url,
              jiraType: backendSettings.jira_type 
            });
            
            // Try to load project and board from backend first
            try {
              const projectBoard = await apiClient.getProjectBoard();
              if (projectBoard && projectBoard.project_data && projectBoard.board_data) {
                logger.info('Backend project and board found - user is fully configured');
                setIsConfigured(true);
                setIsCheckingConfig(false);
                return;
              }
            } catch (err) {
              logger.info('No project and board in backend:', err.message);
            }
            
            // Check localStorage for project/board selections (fallback)
            const savedConfig = storageService.loadJiraConfig();
            const hasSelections = savedConfig?.selectedProject && savedConfig?.selectedBoard;
            
            if (hasSelections) {
              logger.info('Backend settings + localStorage selections found - user is configured');
              setIsConfigured(true);
            } else {
              logger.info('Backend settings found but no project/board selections');
              setIsConfigured(false);
            }
            setIsCheckingConfig(false);
            return;
          }
        } catch (err) {
          // Handle decryption errors (422)
          if (err.status === 422) {
            logger.error('Failed to decrypt stored credentials - user needs to reconfigure');
            // Clear corrupted settings
            storageService.clearAll();
            setIsConfigured(false);
            setIsCheckingConfig(false);
            return;
          }
          logger.info('No backend settings found:', err.message);
        }
      }
    } catch (err) {
      logger.error('Error checking backend configuration:', err);
    }

    // Check localStorage (for backward compatibility)
    const savedConfig = storageService.loadJiraConfig();
    logger.info('No backend settings - checking localStorage', { hasConfig: !!savedConfig });
    
    if (savedConfig) {
      const hasSelections = savedConfig.selectedProject && savedConfig.selectedBoard;
      setIsConfigured(hasSelections);
      logger.info('Configuration loaded from localStorage', { 
        hasSelectedProject: !!savedConfig.selectedProject,
        hasSelectedBoard: !!savedConfig.selectedBoard
      });
    } else {
      logger.info('No saved configuration found');
      setIsConfigured(false);
    }
    
    setIsCheckingConfig(false);
  };

  useEffect(() => {
    logger.info('App component mounted');
    
    sendAnalyticsEvent('plugin_interacted', {
      action: 'Open',
      label: 'Plugin Opened',
    });

    window.addEventListener('click', getOrCreateSessionId);

    // Migrate localStorage to remove sensitive credentials
    const migrated = storageService.migrateJiraConfig();
    if (migrated) {
      logger.info('localStorage migrated: sensitive credentials removed');
    }

    checkConfiguration();

    return () => {
      window.removeEventListener('click', getOrCreateSessionId);
      logger.info('App component unmounted');
    };
  }, []);

  // Re-check configuration when navigating to main/reports
  useEffect(() => {
    if (location.pathname === APP_ROUTES.MAIN || location.pathname === APP_ROUTES.REPORTS) {
      logger.info('Navigating to main/reports - rechecking configuration');
      checkConfiguration();
    }
  }, [location.pathname]);

  return (
    <ThemeProvider theme={theme}>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          
          {/* Protected routes */}
          <Route 
            path={APP_ROUTES.SETUP} 
            element={
              <ProtectedRoute>
                <GlobalSettingsProvider>
                  <SetupPage onConfigurationComplete={checkConfiguration} />
                </GlobalSettingsProvider>
              </ProtectedRoute>
            } 
          />
          <Route
            path={APP_ROUTES.MAIN}
            element={
              <ProtectedRoute>
                {isCheckingConfig ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                    Загрузка...
                  </div>
                ) : isConfigured ? (
                  <GlobalSettingsProvider>
                    <JiraDataProvider>
                      <MainLayout />
                    </JiraDataProvider>
                  </GlobalSettingsProvider>
                ) : (
                  <Navigate to={APP_ROUTES.SETUP} replace />
                )}
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to={APP_ROUTES.REPORTS} replace />} />
            <Route path="reports" element={<ReportsSection />} />
            <Route path="settings" element={<SettingsSection />} />
          </Route>
          <Route 
            path="*" 
            element={
              isCheckingConfig ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                  Загрузка...
                </div>
              ) : (
                <Navigate to={isConfigured ? APP_ROUTES.MAIN : APP_ROUTES.SETUP} replace />
              )
            } 
          />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
