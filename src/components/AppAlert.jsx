/**
 * Unified Alert component for error, warning, info, and success notifications.
 * Requirements: Filled variant per design; Title + Description + optional Label;
 * severity: error | warning | info | success.
 * floating: if true, renders fixed in top-right corner, overlays UI without affecting layout.
 */
import React from 'react';
import { Alert, AlertTitle, Box, Typography } from '@mui/material';

export default function AppAlert({
  severity = 'error',
  title,
  description,
  label,
  onClose,
  floating = false,
  sx = {},
}) {
  const alertContent = (
    <Alert
      variant="filled"
      severity={severity}
      onClose={onClose}
      sx={{
        display: 'flex',
        alignItems: 'flex-start',
        '& .MuiAlert-message': {
          flex: 1,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          width: '100%',
        },
        ...sx,
      }}
    >
      <div>
        {title && <AlertTitle>{title}</AlertTitle>}
        {description && (
          <Typography component="span" variant="body2" sx={{ display: 'block' }}>
            {description}
          </Typography>
        )}
      </div>
      {label && (
        <Typography
          component="span"
          variant="caption"
          sx={{
            fontWeight: 600,
            letterSpacing: '0.5px',
            flexShrink: 0,
          }}
        >
          {label}
        </Typography>
      )}
    </Alert>
  );

  if (floating) {
    return (
      <Box
        sx={{
          position: 'fixed',
          top: 16,
          right: 16,
          zIndex: 1400,
          maxWidth: 480,
          ...sx,
        }}
      >
        {alertContent}
      </Box>
    );
  }

  return alertContent;
}
