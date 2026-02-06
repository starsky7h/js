/**
 * ReportsEmptyState — экран-заглушка, когда проект или доска не выбраны.
 * Требования: белый фон, крупный логотип 2GIS, название Jira Metrics, подсказка для пользователя.
 * Логотип из public/ (не импорт из src), чтобы не проходить через SVGR — SVG с <style>/CDATA ломает сборку.
 */

import React from 'react';
import { Typography } from '@mui/material';
import './ReportsEmptyState.css';

const LOGO_2GIS_URL = `${process.env.PUBLIC_URL || ''}/2GIS_logo.svg`;

export default function ReportsEmptyState() {
  return (
    <div className="reports-empty-state">
      <div className="reports-empty-state__logo">
        <img src={LOGO_2GIS_URL} alt="" aria-hidden />
      </div>
      <Typography component="h2" variant="h4" className="reports-empty-state__title">
        Jira Metrics
      </Typography>
      <Typography variant="body1" color="text.secondary" className="reports-empty-state__hint">
        Выберите проект и доску выше, чтобы увидеть отчёты и графики
      </Typography>
    </div>
  );
}
