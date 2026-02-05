import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Alert,
  Button,
  Paper,
  Stepper,
  Step,
  StepLabel,
  Chip
} from '@mui/material';
import { Cloud, CheckCircle } from '@mui/icons-material';
import JiraConnectionForm from '../components/JiraConnectionForm';
import ProjectSelector from '../components/ProjectSelector';
import BoardSelector from '../components/BoardSelector';
import { APP_ROUTES } from '../config/constants';
import { storageService } from '../services/storageService';

const SetupPage = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [connectionConfig, setConnectionConfig] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [error, setError] = useState('');

  const steps = ['Connect to JIRA', 'Select Project', 'Select Board', 'Complete'];

  useEffect(() => {
    // Check if we already have a complete configuration
    const savedConfig = storageService.loadJiraConfig();
    if (savedConfig && savedConfig.baseUrl && savedConfig.username) {
      // Check if we have authentication credentials
      const hasAuth = (savedConfig.serverType === 'cloud' && savedConfig.apiToken) ||
                     (savedConfig.serverType === 'server' && savedConfig.password);
      
      if (hasAuth) {
        setConnectionConfig(savedConfig);
        // If we also have project and board, skip to appropriate step
        if (savedConfig.selectedProject && savedConfig.selectedBoard) {
          setSelectedProject(savedConfig.selectedProject);
          setSelectedBoard(savedConfig.selectedBoard);
          setActiveStep(3);
        } else if (savedConfig.selectedProject) {
          setSelectedProject(savedConfig.selectedProject);
          setActiveStep(2);
        } else {
          setActiveStep(1);
        }
      }
    }
  }, []);

  const handleConnectionSuccess = (config) => {
    setConnectionConfig(config);
    setActiveStep(1);
    setError('');
  };

  const handleProjectSelected = (project) => {
    setSelectedProject(project);
    setActiveStep(2);
    setError('');
  };

  const handleBoardSelected = (board) => {
    setSelectedBoard(board);
    setActiveStep(3);
    
    // Save the complete configuration
    const completeConfig = {
      ...connectionConfig,
      selectedProject,
      selectedBoard: board
    };
    storageService.saveJiraConfig(completeConfig);
    storageService.saveLastBoard(board);
  };

  const handleComplete = () => {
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
              Setup Complete!
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              You're all set to start analyzing your JIRA metrics.
            </Typography>
            
            <Box sx={{ mt: 3 }}>
              <Chip 
                icon={<Cloud />} 
                label={`Project: ${selectedProject?.name || 'Selected Project'}`} 
                color="primary" 
                sx={{ mb: 1 }}
              />
              <Chip 
                icon={<Cloud />} 
                label={`Board: ${selectedBoard?.name || 'Selected Board'}`} 
                color="primary" 
                sx={{ mb: 2 }}
              />
            </Box>
            
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 3 }}>
              <Button variant="outlined" onClick={handleReset}>
                Setup New Connection
              </Button>
              <Button 
                variant="contained" 
                size="large"
                onClick={handleComplete}
                startIcon={<Cloud />}
              >
                Go to Dashboard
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
        <Typography variant="h3" component="h1" gutterBottom align="center">
          JIRA Metrics Plugin
        </Typography>
        
        <Typography variant="h6" color="text.secondary" align="center" paragraph>
          Connect your JIRA instance to start analyzing your workflow metrics
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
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
      </Box>
    </Container>
  );
};

export default SetupPage;
