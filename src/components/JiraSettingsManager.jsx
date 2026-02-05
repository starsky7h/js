/**
 * JIRA Settings Manager Component
 * 
 * Manages JIRA settings with backend integration.
 * Provides save, load, and delete functionality for JIRA configurations.
 * 
 * Requirements: 4.1, 4.2, 5.1, 5.3, 6.1, 7.1
 */

import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Typography,
  Chip,
} from '@mui/material';
import { Save, CloudDownload, Delete, CloudOff } from '@mui/icons-material';
import apiClient from '../services/apiClient';
import { useAuth } from '../contexts/AuthContext';

/**
 * JiraSettingsManager Component
 * 
 * @param {object} props - Component props
 * @param {object} props.currentSettings - Current JIRA settings from form
 * @param {function} props.onSettingsLoaded - Callback when settings are loaded
 * @param {boolean} props.hasChanges - Whether form has unsaved changes
 */
function JiraSettingsManager({ currentSettings, onSettingsLoaded, hasChanges = false }) {
  const { logout } = useAuth();
  const [savedSettings, setSavedSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  /**
   * Load saved settings from backend on mount
   */
  useEffect(() => {
    loadSettings();
  }, []);

  /**
   * Load settings from backend
   */
  const loadSettings = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const settings = await apiClient.getSettings();
      setSavedSettings(settings);
      
      // Populate form with loaded settings
      if (settings && onSettingsLoaded) {
        const loadedConfig = {
          baseUrl: settings.jira_url,
          serverType: settings.jira_type,
        };

        // Add type-specific fields
        if (settings.jira_type === 'cloud') {
          loadedConfig.username = settings.email;
          loadedConfig.apiToken = settings.token;
        } else {
          loadedConfig.username = settings.username;
          loadedConfig.password = settings.password;
        }

        onSettingsLoaded(loadedConfig);
      }
    } catch (err) {
      // Handle 404 (no settings) silently - this is expected for new users
      if (err.status === 404 || err.name === 'NotFoundError') {
        console.log('No saved settings found - this is normal for new users');
        setSavedSettings(null);
      } else if (err.name === 'UnauthorizedError') {
        // Token expired, logout
        setError('Сессия истекла. Пожалуйста, войдите снова.');
        setTimeout(() => logout(), 2000);
      } else {
        // Only show error for unexpected errors
        console.error('Error loading settings:', err);
        setError('Ошибка загрузки настроек: ' + (err.message || 'Неизвестная ошибка'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Save settings to backend
   */
  const handleSave = async () => {
    console.log('JiraSettingsManager - handleSave called');
    console.log('Current settings:', currentSettings);
    console.log('Saved settings:', savedSettings);
    
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    // Validate settings
    if (!currentSettings.baseUrl || !currentSettings.username) {
      setError('Заполните все обязательные поля');
      setIsSaving(false);
      return;
    }

    try {
      const settingsData = {
        jira_type: currentSettings.serverType || 'cloud',
        jira_url: currentSettings.baseUrl,
      };

      // Add type-specific fields
      if (settingsData.jira_type === 'cloud') {
        if (!currentSettings.apiToken) {
          setError('API Token обязателен для JIRA Cloud');
          setIsSaving(false);
          return;
        }
        settingsData.email = currentSettings.username;
        settingsData.token = currentSettings.apiToken;
      } else {
        if (!currentSettings.password) {
          setError('Пароль обязателен для JIRA Server');
          setIsSaving(false);
          return;
        }
        settingsData.username = currentSettings.username;
        settingsData.password = currentSettings.password;
      }

      console.log('Settings data to save:', settingsData);

      let result;
      if (savedSettings && savedSettings.id) {
        // Update existing settings
        console.log('Updating existing settings with ID:', savedSettings.id);
        result = await apiClient.updateSettings(savedSettings.id, settingsData);
      } else {
        // Create new settings
        console.log('Creating new settings');
        result = await apiClient.createSettings(settingsData);
      }

      console.log('Save result:', result);
      setSavedSettings(result);
      setSuccess('Настройки успешно сохранены');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Error saving settings:', err);
      if (err.name === 'UnauthorizedError') {
        setError('Сессия истекла. Пожалуйста, войдите снова.');
        setTimeout(() => logout(), 2000);
      } else {
        setError(err.message || 'Ошибка сохранения настроек');
      }
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Delete settings from backend
   */
  const handleDelete = async () => {
    if (!savedSettings || !savedSettings.id) {
      return;
    }

    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      await apiClient.deleteSettings(savedSettings.id);
      setSavedSettings(null);
      setSuccess('Настройки успешно удалены');
      setDeleteDialogOpen(false);
      
      // Clear form
      if (onSettingsLoaded) {
        onSettingsLoaded({
          baseUrl: '',
          username: '',
          apiToken: '',
          boardId: '',
        });
      }

      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      if (err.name === 'UnauthorizedError') {
        setError('Сессия истекла. Пожалуйста, войдите снова.');
        setTimeout(() => logout(), 2000);
      } else {
        setError(err.message || 'Ошибка удаления настроек');
      }
      setDeleteDialogOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Box sx={{ mt: 2, mb: 2 }}>
      {/* Status Messages */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess(null)}>
          {success}
        </Alert>
      )}

      {/* Settings Status */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Статус настроек:
        </Typography>
        {isLoading ? (
          <CircularProgress size={20} />
        ) : savedSettings ? (
          <Chip
            icon={<CloudDownload />}
            label="Сохранены на сервере"
            color="success"
            size="small"
          />
        ) : (
          <Chip icon={<CloudOff />} label="Не сохранены" color="default" size="small" />
        )}
      </Box>

      {/* Action Buttons */}
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          startIcon={isSaving ? <CircularProgress size={20} /> : <Save />}
          onClick={handleSave}
          disabled={isSaving || isLoading || !hasChanges}
        >
          {savedSettings ? 'Обновить настройки' : 'Сохранить настройки'}
        </Button>

        <Button
          variant="outlined"
          startIcon={isLoading ? <CircularProgress size={20} /> : <CloudDownload />}
          onClick={loadSettings}
          disabled={isSaving || isLoading}
        >
          Загрузить настройки
        </Button>

        {savedSettings && (
          <Button
            variant="outlined"
            color="error"
            startIcon={<Delete />}
            onClick={() => setDeleteDialogOpen(true)}
            disabled={isSaving || isLoading}
          >
            Удалить настройки
          </Button>
        )}
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Подтверждение удаления</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Вы уверены, что хотите удалить сохраненные настройки JIRA? Это действие нельзя
            отменить.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Отмена</Button>
          <Button onClick={handleDelete} color="error" autoFocus>
            Удалить
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default JiraSettingsManager;
