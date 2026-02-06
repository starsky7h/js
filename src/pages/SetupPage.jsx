/**
 * SetupPage — пошаговая настройка JIRA (подключение, проект, доска).
 * Requirements: Unified error handling via AppAlert + resolveError.
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  Stepper,
  Step,
  StepLabel,
  Chip,
  Divider,
  CircularProgress
} from '@mui/material';
import { Cloud, CheckCircle, Logout } from '@mui/icons-material';
import JiraConnectionForm from '../components/JiraConnectionForm';
import ProjectSelector from '../components/ProjectSelector';
import BoardSelector from '../components/BoardSelector';
import { APP_ROUTES } from '../config/constants';
import { storageService } from '../services/storageService';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../services/apiClient';
import tokenStorage from '../services/tokenStorage';
import AppAlert from '../components/AppAlert';
import { resolveError, resolveByCode } from '../utils/errorResolver';

const SetupPage = ({ onConfigurationComplete }) => {
  const navigate = useNavigate();
  const { logout, user, isLoading: authLoading } = useAuth();
  const [activeStep, setActiveStep] = useState(0);
  const [connectionConfig, setConnectionConfig] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [error, setError] = useState('');

  const steps = ['Connect to JIRA', 'Select Project', 'Select Board', 'Complete'];

  useEffect(() => {
    // Load settings from backend and determine starting step
    const loadBackendSettings = async () => {
      try {
        const token = tokenStorage.getAccessToken();
        if (token) {
          // Try to load project and board from backend first
          try {
            const projectBoard = await apiClient.getProjectBoard();
            if (projectBoard && projectBoard.project_data && projectBoard.board_data) {
              console.log('Backend project and board found:', projectBoard);
              
              // Load JIRA connection settings
              try {
                const settings = await apiClient.getSettings();
                if (settings) {
                  console.log('Backend settings found:', settings);
                  
                  // Restore connection config
                  const config = {
                    baseUrl: settings.jira_url,
                    serverType: settings.jira_type,
                  };
                  
                  if (settings.jira_type === 'cloud') {
                    config.username = settings.email;
                    config.apiToken = settings.token;
                  } else {
                    config.username = settings.username;
                    config.password = settings.password;
                  }
                  
                  setConnectionConfig(config);
                  setSavedSettings(settings);
                }
              } catch (settingsErr) {
                // Handle decryption errors
                if (settingsErr.status === 422) {
                  console.error('Stored credentials are corrupted:', settingsErr);
                  setError(settingsErr);
                  setActiveStep(0);
                  return;
                }
              }
              
              setSelectedProject(projectBoard.project_data);
              setSelectedBoard(projectBoard.board_data);
              setActiveStep(3); // Complete - user can go to dashboard
              console.log('User is fully configured - showing complete step');
              return;
            }
          } catch (err) {
            console.log('No project and board in backend:', err.message);
          }
          
          // Load JIRA connection settings
          try {
            const settings = await apiClient.getSettings();
            if (settings) {
              console.log('Backend settings found:', settings);
              
              // Restore connection config
              const config = {
                baseUrl: settings.jira_url,
                serverType: settings.jira_type,
              };
              
              if (settings.jira_type === 'cloud') {
                config.username = settings.email;
                config.apiToken = settings.token;
              } else {
                config.username = settings.username;
                config.password = settings.password;
              }
              
              setConnectionConfig(config);
              setSavedSettings(settings);
              
              // Check localStorage for project/board selections (fallback)
              const savedConfig = storageService.loadJiraConfig();
              
              if (savedConfig?.selectedProject && savedConfig?.selectedBoard) {
                console.log('Backend settings + localStorage selections found');
                setSelectedProject(savedConfig.selectedProject);
                setSelectedBoard(savedConfig.selectedBoard);
                setActiveStep(3); // Complete
              } else if (savedConfig?.selectedProject) {
                console.log('Backend settings + project found, need to select board');
                setSelectedProject(savedConfig.selectedProject);
                setActiveStep(2); // Select Board
              } else {
                console.log('Backend settings found, need to select project and board');
                setActiveStep(1); // Select Project
              }
              return;
            }
          } catch (err) {
            // Handle decryption errors
            if (err.status === 422) {
              console.error('Stored credentials are corrupted:', err);
              setError(err);
              setActiveStep(0);
              return;
            }
            console.log('No backend settings found:', err.message);
          }
        }
      } catch (err) {
        console.log('Error loading backend settings:', err.message);
      }
      
      // Check localStorage for backward compatibility
      const savedConfig = storageService.loadJiraConfig();
      if (savedConfig?.selectedProject && savedConfig?.selectedBoard) {
        console.log('No backend settings, but localStorage has selections');
        setSelectedProject(savedConfig.selectedProject);
        setSelectedBoard(savedConfig.selectedBoard);
        setActiveStep(0); // Need to connect to JIRA
      } else {
        console.log('No settings found - starting from step 0');
        setActiveStep(0);
      }
    };
    
    loadBackendSettings();
  }, []);

  const handleConnectionSuccess = async (config) => {
    console.log('SetupPage - handleConnectionSuccess:', config);
    setConnectionConfig(config);
    setError('');
    
    // Check if user is authenticated
    const token = tokenStorage.getAccessToken();
    console.log('Current access token:', token ? 'exists' : 'missing');
    
    if (!token) {
      console.error('No access token found - user may need to login again');
      setError({ code: 'UNAUTHORIZED' });
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 2000);
      return;
    }
    
    // Automatically save settings to backend
    try {
      const settingsData = {
        jira_type: config.serverType,
        jira_url: config.baseUrl,
      };

      // Add type-specific fields
      if (config.serverType === 'cloud') {
        settingsData.email = config.username;
        settingsData.token = config.apiToken;
      } else {
        settingsData.username = config.username;
        settingsData.password = config.password;
      }

      console.log('Auto-saving settings to backend:', settingsData);
      const savedSettings = await apiClient.createSettings(settingsData);
      console.log('Settings saved successfully:', savedSettings);
      setSavedSettings(savedSettings);
      
      // Move to next step (Select Project)
      setActiveStep(1);
    } catch (err) {
      console.error('Error auto-saving settings:', err);
      
      // Handle authentication errors
      if (err.name === 'UnauthorizedError') {
        setError(err);
        setTimeout(() => {
          logout();
          navigate('/login');
        }, 2000);
        return;
      }
      
      // Don't block the flow if save fails for other reasons
      console.warn('Settings not saved to backend, but continuing');
      setActiveStep(1);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleProjectSelected = (project) => {
    setSelectedProject(project);
    setActiveStep(2);
    setError('');
  };

  const handleBoardSelected = (board) => {
    setSelectedBoard(board);
    setActiveStep(3);
    
    // Save project and board selections to backend
    const saveSelections = async () => {
      try {
        const data = {
          selected_project: selectedProject,
          selected_board: board
        };
        
        console.log('Saving project and board to backend:', data);
        await apiClient.saveProjectBoard(data);
        console.log('Project and board saved successfully');
        
        // Also save to localStorage for backward compatibility
        const safeSelections = {
          selectedProject,
          selectedBoard: board
        };
        storageService.saveJiraSelections(safeSelections);
        storageService.saveLastBoard(board);
      } catch (err) {
        console.error('Error saving project and board:', err);
        // Don't block the flow if save fails
        // Still save to localStorage as fallback
        const safeSelections = {
          selectedProject,
          selectedBoard: board
        };
        storageService.saveJiraSelections(safeSelections);
        storageService.saveLastBoard(board);
      }
    };
    
    saveSelections();
  };

  const handleComplete = () => {
    // Notify parent that configuration is complete
    if (onConfigurationComplete) {
      onConfigurationComplete();
    }
    
    navigate(APP_ROUTES.MAIN, { 
      state: { 
        jiraConfig: connectionConfig,
        project: selectedProject,
        board: selectedBoard 
      } 
    });
  };

  const handleBack = () => {
    if (activeStep > 0) {
      setActiveStep(activeStep - 1);
    }
  };

  const handleReset = () => {
    storageService.clearAll();
    setConnectionConfig(null);
    setSelectedProject(null);
    setSelectedBoard(null);
    setActiveStep(0);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <JiraConnectionForm
            onConnectionSuccess={handleConnectionSuccess}
            onError={setError}
          />
        );
      
      case 1:
        return (
          <ProjectSelector
            jiraConfig={connectionConfig}
            onProjectSelected={handleProjectSelected}
            onError={setError}
          />
        );
      
      case 2:
        return (
          <BoardSelector
            jiraConfig={connectionConfig}
            project={selectedProject}
            onBoardSelected={handleBoardSelected}
            onError={setError}
          />
        );
      
      case 3:
        return (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <CheckCircle color="success" sx={{ fontSize: 64, mb: 2 }} />
            <Typography variant="h5" gutterBottom>
              Настройка завершена!
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Вы готовы к анализу метрик JIRA.
            </Typography>
            
            <Box sx={{ mt: 3 }}>
              <Chip 
                icon={<Cloud />} 
                label={`Проект: ${selectedProject?.name || 'Выбранный проект'}`} 
                color="primary" 
                sx={{ mb: 1 }}
              />
              <Chip 
                icon={<Cloud />} 
                label={`Доска: ${selectedBoard?.name || 'Выбранная доска'}`} 
                color="primary" 
                sx={{ mb: 2 }}
              />
            </Box>

            {/* Show settings status */}
            {savedSettings && (
              <AppAlert
                {...resolveByCode('JIRA_SETTINGS_SAVED')}
                sx={{ mt: 2, mb: 2 }}
              />
            )}
            
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
              <Button variant="outlined" onClick={handleReset}>
                Новое подключение
              </Button>
              <Button 
                variant="contained" 
                size="large"
                onClick={handleComplete}
                startIcon={<Cloud />}
              >
                Перейти к дашборду
              </Button>
            </Box>
          </Paper>
        );
      
      default:
        return null;
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 4 }}>
        {authLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box>
                <Typography variant="h3" component="h1" gutterBottom>
                  JIRA Metrics Plugin
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Пользователь: {user?.email || 'Неизвестно'}
                </Typography>
              </Box>
              <Button
                variant="outlined"
                startIcon={<Logout />}
                onClick={handleLogout}
              >
                Выйти
              </Button>
            </Box>
        
        <Typography variant="h6" color="text.secondary" align="center" paragraph>
          Connect your JIRA instance to start analyzing your workflow metrics
        </Typography>

        {error && (
          <AppAlert
            {...resolveError(error)}
            onClose={() => setError('')}
            sx={{ mb: 3 }}
          />
        )}

        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button 
            disabled={activeStep === 0} 
            onClick={handleBack}
          >
            Back
          </Button>
          
          <Typography variant="body2" color="text.secondary">
            Step {activeStep + 1} of {steps.length}
          </Typography>
          
          {activeStep > 0 && (
            <Button 
              variant="outlined" 
              color="secondary"
              onClick={handleReset}
              size="small"
            >
              Start Over
            </Button>
          )}
        </Box>

        {renderStepContent(activeStep)}
          </>
        )}
      </Box>
    </Container>
  );
};

export default SetupPage;
