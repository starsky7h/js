/**
 * Login Page Component
 * 
 * User interface for authentication.
 * Provides form for username and password input with error handling.
 * 
 * Based on Material-UI and React best practices from Context7 documentation.
 * 
 * Requirements: 2.1, 2.2, 2.4, 2.5
 */

import React, { useState } from 'react';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Container,
  TextField,
  Button,
  Typography,
  Alert,
  Link,
  Paper,
  CircularProgress,
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../services/apiClient';
import { APP_ROUTES } from '../config/constants';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  // Form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Get return URL from location state or default to main page
  const from = location.state?.from?.pathname || '/';

  /**
   * Handle form submission
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password);
      
      // Check if user has project and board saved
      try {
        const projectBoard = await apiClient.getProjectBoard();
        if (projectBoard) {
          // User has project and board - go to main page
          console.log('Project and board found, redirecting to main page');
          navigate(APP_ROUTES.MAIN, { replace: true });
          return;
        }
      } catch (err) {
        console.log('No project and board found:', err.message);
        // Fall through to setup page
      }
      
      // No project and board - go to setup page
      console.log('No project and board, redirecting to setup page');
      navigate(APP_ROUTES.SETUP, { replace: true });
    } catch (err) {
      // Display error message
      const errorMessage = err.message || 'Ошибка входа. Проверьте учетные данные.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container component="main" maxWidth="xs">
      <Box
        sx={{
          marginTop: 8,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper
          elevation={3}
          sx={{
            padding: 4,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
          }}
        >
          <Typography component="h1" variant="h4" gutterBottom>
            Вход в систему
          </Typography>

          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            JIRA Metrics Web Application
          </Typography>

          {error && (
            <Alert severity="error" sx={{ width: '100%', mb: 2 }} onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              variant="outlined"
            />

            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Пароль"
              type="password"
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              variant="outlined"
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
              disabled={isLoading || !email || !password}
            >
              {isLoading ? <CircularProgress size={24} /> : 'Войти'}
            </Button>

            <Box sx={{ textAlign: 'center' }}>
              <Link
                component={RouterLink}
                to="/register"
                variant="body2"
                sx={{ textDecoration: 'none' }}
              >
                Нет аккаунта? Зарегистрироваться
              </Link>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}

export default LoginPage;
