/**
 * CredentialsDisplay — отображение креденшалов JIRA с маскировкой токена/пароля.
 * ТЗ: .kiro/specs/sidebar-navigation (Requirements 4.1, 4.2). Чувствительные данные не отображаются в открытом виде.
 * Requirements: onOpenForm callback opens settings form (e.g. modal); no navigation to /setup.
 */

import React from 'react';
import { Paper, Typography, Box, Button } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';

const MASKED_PLACEHOLDER = '••••••••';

function maskSecret(value) {
  if (!value || typeof value !== 'string') return MASKED_PLACEHOLDER;
  if (value.length <= 4) return MASKED_PLACEHOLDER;
  return value.slice(0, 2) + '••••••••' + value.slice(-2);
}

export default function CredentialsDisplay({ settings, onOpenForm }) {
  const handleOpen = () => {
    if (onOpenForm) onOpenForm();
  };

  if (!settings) {
    return (
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography color="text.secondary">Подключение к JIRA не настроено.</Typography>
        <Button startIcon={<EditIcon />} onClick={handleOpen} sx={{ mt: 1 }}>
          Настроить
        </Button>
      </Paper>
    );
  }

  const username = settings.jira_type === 'cloud' ? settings.email : settings.username;
  const secretMasked =
    settings.jira_type === 'cloud'
      ? maskSecret(settings.token)
      : maskSecret(settings.password);

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography variant="subtitle2" color="text.secondary">
        Подключение к JIRA
      </Typography>
      <Box sx={{ mt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          URL
        </Typography>
        <Typography variant="body1" data-testid="credentials-url">
          {settings.jira_url || '—'}
        </Typography>
      </Box>
      <Box sx={{ mt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Пользователь
        </Typography>
        <Typography variant="body1" data-testid="credentials-username">
          {username || '—'}
        </Typography>
      </Box>
      <Box sx={{ mt: 1 }}>
        <Typography variant="body2" color="text.secondary">
          {settings.jira_type === 'cloud' ? 'Токен' : 'Пароль'}
        </Typography>
        <Typography variant="body1" data-testid="credentials-secret-masked">
          {secretMasked}
        </Typography>
      </Box>
      <Button
        startIcon={<EditIcon />}
        onClick={handleOpen}
        sx={{ mt: 2 }}
        variant="outlined"
      >
        Редактировать
      </Button>
    </Paper>
  );
}
