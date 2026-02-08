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
import MainLayout from './components/MainLayout';
import ReportsSection from './pages/ReportsSection';
import SettingsSection from './pages/SettingsSection';
import { APP_ROUTES, JIRA_SETTINGS_CHANGED_EVENT } from './config/constants';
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
  const [isCheckingConfig, setIsCheckingConfig] = useState(true);
  const location = useLocation();

  // Re-check config when Jira settings change (e.g. after save in /settings).
  const checkConfiguration = async () => {
    setIsCheckingConfig(true);
    try {
      const token = tokenStorage.getAccessToken();
      if (token) {
        try {
          const backendSettings = await apiClient.getSettings();
          if (backendSettings) {
            logger.info('Backend Jira settings found', {
              jiraUrl: backendSettings.jira_url,
              jiraType: backendSettings.jira_type,
            });
          }
        } catch (err) {
          if (err.status === 422) {
            logger.error('Failed to decrypt stored credentials');
            storageService.clearAll();
          }
        }
      }
    } catch (err) {
      logger.error('Error checking configuration:', err);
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
    const onJiraSettingsChanged = () => {
      logger.info('Jira settings changed - rechecking configuration');
      checkConfiguration();
    };
    window.addEventListener(JIRA_SETTINGS_CHANGED_EVENT, onJiraSettingsChanged);

    // Migrate localStorage to remove sensitive credentials
    const migrated = storageService.migrateJiraConfig();
    if (migrated) {
      logger.info('localStorage migrated: sensitive credentials removed');
    }

    checkConfiguration();

    return () => {
      window.removeEventListener('click', getOrCreateSessionId);
      window.removeEventListener(JIRA_SETTINGS_CHANGED_EVENT, onJiraSettingsChanged);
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
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path={APP_ROUTES.MAIN}
            element={
              <ProtectedRoute>
                {isCheckingConfig ? (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                    Загрузка...
                  </div>
                ) : (
                  <GlobalSettingsProvider>
                    <JiraDataProvider>
                      <MainLayout />
                    </JiraDataProvider>
                  </GlobalSettingsProvider>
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
                <Navigate to={APP_ROUTES.MAIN} replace />
              )
            }
          />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
