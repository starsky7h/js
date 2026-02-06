/**
 * SettingsSection — раздел "Настройки": только подключение к JIRA.
 *
 * Requirements:
 * - Показывать сохранённые на сервере параметры подключения к JIRA (URL/пользователь/секрет в маске).
 * - Не содержать настройку проекта/доски (они вынесены в отдельные компоненты в дашбордах).
 * - Ошибки загрузки отображать через AppAlert + resolveError.
 */

import React, { useState, useEffect } from 'react';
import { Box, Typography, CircularProgress } from '@mui/material';
import AppAlert from '../components/AppAlert';
import { resolveError } from '../utils/errorResolver';
import CredentialsDisplay from '../components/CredentialsDisplay';
import apiClient from '../services/apiClient';

export default function SettingsSection() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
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
    load();
  }, []);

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
      <CredentialsDisplay settings={settings} />
      <Typography variant="body2" color="text.secondary">
        Настройки проекта и доски перенесены в дашборды.
      </Typography>
    </Box>
  );
}
