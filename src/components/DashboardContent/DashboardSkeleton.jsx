/**
 * DashboardSkeleton — скелетон дашборда при загрузке данных.
 * Требование: пока данные не готовы для рендеринга, показывать плейсхолдер в виде вкладок и области графика.
 */

import React from 'react';
import { Skeleton } from '@mui/material';
import './DashboardSkeleton.css';

export default function DashboardSkeleton() {
  const tabCount = 7;
  return (
    <div className="dashboard-skeleton-wrap">
      <div className="dashboard-skeleton-tabs">
        {Array.from({ length: tabCount }).map((_, i) => (
          <Skeleton
            key={i}
            variant="text"
            width={i === 0 ? 72 : 64}
            height={24}
            className="dashboard-skeleton-tab"
            animation="wave"
          />
        ))}
      </div>
      <div className="dashboard-skeleton-chart">
        <Skeleton variant="text" width={180} height={28} className="dashboard-skeleton-title" animation="wave" />
        <Skeleton variant="rounded" height={320} className="dashboard-skeleton-chart-area" animation="wave" />
      </div>
    </div>
  );
}
