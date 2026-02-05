/**
 * Requirements:
 * - Validate JIRA connection inputs before any request.
 * - Surface connection errors in the UI with user-friendly messages.
 * - Keep connection state (loading/testing) consistent for all outcomes.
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
  Alert,
  Card,
  CardContent,
  Grid,
  InputAdornment,
  Link,
  Divider
} from '@mui/material';
import { Cloud, Storage } from '@mui/icons-material';
import { fetchBoards } from '../services/jiraAPI';
import { storageService } from '../services/storageService';

const JiraConnectionForm = function JiraConnectionForm({ onConnectionSuccess, onError }) {
  const [formData, setFormData] = useState({
    baseUrl: '',
    username: '',
    apiToken: '',
    password: '',
    serverType: 'cloud'
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [testing, setTesting] = useState(false);

  const handleInputChange = (field) => (event) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }));
    setError('');
  };

  const validateForm = () => {
    if (!formData.baseUrl) {
      setError('JIRA URL is required');
      return false;
    }
    
    if (!formData.username) {
      setError('Username/Email is required');
      return false;
    }
    
    if (formData.serverType === 'cloud' && !formData.apiToken) {
      setError('API Token is required for JIRA Cloud');
      return false;
    }
    
    if (formData.serverType === 'server' && !formData.password) {
      setError('Password is required for JIRA Server');
      return false;
    }
    
    return true;
  };

  const testConnection = async () => {
    if (!validateForm()) return;
    
    setTesting(true);
    setError('');
    
    try {
      // Test connection with current form data
      await fetchBoards(formData.baseUrl, formData);
      
      setTesting(false);
      return true;
    } catch (err) {
      setError(err.message || 'Connection test failed');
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
        // Save to localStorage using storage service
        const success = storageService.saveJiraConfig(formData);
        if (success) {
          onConnectionSuccess(formData);
        } else {
          setError('Failed to save configuration');
        }
      }
    } catch (err) {
      setError(err.message || 'Connection failed');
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
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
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
                  {loading ? 'Connecting...' : 'Connect & Continue'}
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
