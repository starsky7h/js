/**
 * SettingsSection — раздел "Настройки": только подключение к JIRA.
 *
 * Requirements:
 * - Показывать сохранённые на сервере параметры подключения к JIRA (URL/пользователь/секрет в маске).
 * - Не содержать настройку проекта/доски (они вынесены в отдельные компоненты в дашбордах).
 * - Ошибки загрузки отображать через AppAlert + resolveError.
 * - Редактирование/настройка открывают модальное окно с формой Jira (без перехода на /setup).
 * - При сохранении настроек Jira сбрасывать выбор проекта/доски в localStorage и уведомлять App о перепроверке (бэкенд уже очищает jira_project_board).
 */

import React, { useState, useEffect } from 'react';
import { Box, Typography, CircularProgress, Dialog, DialogTitle, DialogContent } from '@mui/material';
import AppAlert from '../components/AppAlert';
import { resolveError } from '../utils/errorResolver';
import CredentialsDisplay from '../components/CredentialsDisplay';
import JiraConnectionForm from '../components/JiraConnectionForm';
import apiClient from '../services/apiClient';
import { storageService } from '../services/storageService';
import { JIRA_SETTINGS_CHANGED_EVENT } from '../config/constants';

export default function SettingsSection() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState('');

  const loadSettings = async () => {
    setLoading(true);
    setError('');
    try {
      const s = await apiClient.getSettings();
      setSettings(s);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleOpenForm = () => {
    setDialogError('');
    setEditDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setEditDialogOpen(false);
    setDialogError('');
  };

  const buildInitialFormData = () => {
    if (!settings) return null;
    const base = {
      baseUrl: settings.jira_url ?? '',
      serverType: settings.jira_type === 'server' ? 'server' : 'cloud'
    };
    if (settings.jira_type === 'cloud') {
      return { ...base, username: settings.email ?? '', apiToken: '', password: '' };
    }
    return { ...base, username: settings.username ?? '', apiToken: '', password: settings.password ?? '' };
  };

  const handleConnectionSuccess = async (formData) => {
    setDialogError('');
    try {
      const settingsData = {
        jira_type: formData.serverType,
        jira_url: formData.baseUrl
      };
      if (formData.serverType === 'cloud') {
        settingsData.email = formData.username;
        settingsData.token = formData.apiToken;
      } else {
        settingsData.username = formData.username;
        settingsData.password = formData.password;
      }
      if (settings) {
        await apiClient.updateSettings(settingsData);
      } else {
        await apiClient.createSettings(settingsData);
      }
      const s = await apiClient.getSettings();
      setSettings(s);
      storageService.clearProjectBoardSelections();
      window.dispatchEvent(new CustomEvent(JIRA_SETTINGS_CHANGED_EVENT));
      handleCloseDialog();
    } catch (err) {
      setDialogError(err);
    }
  };

  if (loading) {
    return (
      <Box p={3} display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box p={2}>
      {error && (
        <AppAlert
          {...resolveError(error)}
          onClose={() => setError('')}
          floating
        />
      )}
      <CredentialsDisplay settings={settings} onOpenForm={handleOpenForm} />
      <Typography variant="body2" color="text.secondary">
        Настройки проекта и доски перенесены в дашборды.
      </Typography>

      <Dialog open={editDialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle>Подключение к JIRA</DialogTitle>
        <DialogContent>
          {dialogError && (
            <AppAlert
              {...resolveError(dialogError)}
              onClose={() => setDialogError('')}
              sx={{ mb: 2 }}
            />
          )}
          {editDialogOpen && (
            <JiraConnectionForm
              key="settings-edit"
              initialFormData={buildInitialFormData()}
              submitButtonLabel="Сохранить"
              onConnectionSuccess={handleConnectionSuccess}
            />
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
}
