/**
 * JiraConnectionForm — форма подключения к JIRA.
 * Requirements: Validate inputs; surface errors via AppAlert + resolveError.
 * Optional: initialFormData (prefill for edit mode), submitButtonLabel (e.g. "Сохранить").
 */
import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  Typography,
  Card,
  CardContent,
  Grid,
  InputAdornment,
  Link,
  Divider
} from '@mui/material';
import { Cloud, Storage } from '@mui/icons-material';
import { fetchBoards } from '../services/jiraAPI';
import apiClient from '../services/apiClient';
import { storageService } from '../services/storageService';
import AppAlert from './AppAlert';
import { resolveError, resolveByCode } from '../utils/errorResolver';

const defaultFormData = {
  baseUrl: '',
  username: '',
  apiToken: '',
  password: '',
  serverType: 'cloud'
};

function buildFormDataFromInitial(initial) {
  if (!initial || typeof initial !== 'object') return defaultFormData;
  return {
    baseUrl: initial.baseUrl ?? '',
    username: initial.username ?? '',
    apiToken: initial.apiToken ?? '',
    password: initial.password ?? '',
    serverType: initial.serverType === 'server' ? 'server' : 'cloud'
  };
}

const JiraConnectionForm = function JiraConnectionForm({
  onConnectionSuccess,
  onError,
  initialFormData,
  submitButtonLabel = 'Connect & Continue'
}) {
  const [formData, setFormData] = useState(() => buildFormDataFromInitial(initialFormData));
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [testSuccess, setTestSuccess] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleInputChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
    setTestSuccess(false);
  };

  const validateForm = () => {
    if (!formData.baseUrl) {
      setError({ code: 'JIRA_URL_REQUIRED' });
      return false;
    }
    if (!formData.username) {
      setError({ code: 'USERNAME_REQUIRED' });
      return false;
    }
    if (formData.serverType === 'cloud' && !formData.apiToken) {
      setError({ code: 'API_TOKEN_REQUIRED' });
      return false;
    }
    if (formData.serverType === 'server' && !formData.password) {
      setError({ code: 'PASSWORD_REQUIRED' });
      return false;
    }
    return true;
  };

  const testConnection = async () => {
    if (!validateForm()) return;

    setTesting(true);
    setError('');
    setTestSuccess(false);

    try {
      await apiClient.testJiraConnection(formData);
      setTestSuccess(true);
      setTesting(false);
      return true;
    } catch (err) {
      setError(err);
      setTestSuccess(false);
      setTesting(false);
      return false;
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    
    if (!validateForm()) return;
    
    setLoading(true);
    setError('');
    
    try {
      const connectionValid = await testConnection();
      if (connectionValid) {
        // DO NOT save credentials to localStorage - they will be saved to backend
        // Only pass the connection data to parent component
        onConnectionSuccess(formData);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
      setTesting(false);
    }
  };

  const isCloud = formData.serverType === 'cloud';

  return (
    <Card maxWidth="md" sx={{ m: 2 }}>
      <CardContent>
        <Typography variant="h5" gutterBottom>
          Connect to JIRA
        </Typography>
        
        <Typography variant="body2" color="text.secondary" paragraph>
          Configure your JIRA connection to start analyzing metrics
        </Typography>

        {error && (
          <AppAlert
            {...resolveError(error)}
            onClose={() => setError('')}
            sx={{ mb: 2 }}
          />
        )}
        {testSuccess && !error && (
          <AppAlert
            {...resolveByCode('CONNECTION_TEST_SUCCESS')}
            onClose={() => setTestSuccess(false)}
            sx={{ mb: 2 }}
          />
        )}

        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControl component="fieldset">
                <Typography variant="subtitle1" gutterBottom>
                  JIRA Type
                </Typography>
                <RadioGroup
                  row
                  value={formData.serverType}
                  onChange={handleInputChange('serverType')}
                >
                  <FormControlLabel 
                    value="cloud" 
                    control={<Radio />} 
                    label={
                      <Box display="flex" alignItems="center">
                        <Cloud sx={{ mr: 1 }} />
                        JIRA Cloud
                      </Box>
                    } 
                  />
                  <FormControlLabel 
                    value="server" 
                    control={<Radio />} 
                    label={
                      <Box display="flex" alignItems="center">
                        <Storage sx={{ mr: 1 }} />
                        JIRA Server
                      </Box>
                    } 
                  />
                </RadioGroup>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="JIRA URL"
                placeholder={isCloud ? "https://your-domain.atlassian.net" : "http://your-jira-server.com:8080"}
                value={formData.baseUrl}
                onChange={handleInputChange('baseUrl')}
                required
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Storage />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label={isCloud ? "Email" : "Username"}
                placeholder={isCloud ? "your-email@example.com" : "your-username"}
                value={formData.username}
                onChange={handleInputChange('username')}
                required
              />
            </Grid>

            {isCloud ? (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="API Token"
                  type="password"
                  placeholder="Your JIRA API Token"
                  value={formData.apiToken}
                  onChange={handleInputChange('apiToken')}
                  required
                  helperText={
                    <Link 
                      href="https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/" 
                      target="_blank" 
                      rel="noopener noreferrer"
                    >
                      Create API Token
                    </Link>
                  }
                />
              </Grid>
            ) : (
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Password"
                  type="password"
                  placeholder="Your JIRA password"
                  value={formData.password}
                  onChange={handleInputChange('password')}
                  required
                />
              </Grid>
            )}

            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Box display="flex" gap={2}>
                <Button
                  variant="outlined"
                  onClick={testConnection}
                  disabled={testing || loading}
                  startIcon={<Storage />}
                >
                  {testing ? 'Testing...' : 'Test Connection'}
                </Button>
                
                <Button
                  type="submit"
                  variant="contained"
                  color="primary"
                  disabled={loading || testing}
                  startIcon={<Cloud />}
                >
                  {loading ? 'Connecting...' : submitButtonLabel}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </CardContent>
    </Card>
  );
};

export default JiraConnectionForm;
