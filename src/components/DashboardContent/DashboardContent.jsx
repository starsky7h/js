/**
 * DashboardContent — вкладки отчётов (Lead Time, Throughput, CFD и т.д.).
 * Стиль референса: горизонтальные вкладки в uppercase, активная — синий текст и нижняя граница.
 * Пока данные не готовы для рендеринга (нет cfdData) отображается скелетон загрузки.
 */

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Tabs, Tab, Box, IconButton } from '@mui/material';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { useJiraDataContext } from '../../contexts/JiraDataContext';
import { ChartDataProvider } from '../../contexts/ChartDataContext';
import LeadTimeChart from '../LeadTimeChart/LeadTimeChart';
import FullScreenLoader from '../FullScreenLoader';
import DashboardSkeleton from './DashboardSkeleton';
import PredictabilityChart from '../PredictabilityChart/PredictabilityChart';
import TasksTable from '../TasksTable/TasksTable';
import CumulativeDiagram from '../CumulativeDiagram/CumulativeDiagram';
import AgingChart from '../AgingChart/AgingChart';
import ThroughputChart from '../ThroughputChart/ThroughputChart';
import ControlChartPage from '../ControlChart/ControlChartPage';
import { sendPageViewEvent } from '../../utils/google-analytics';
import './DashboardContent.css';

function TabPanel(props) {
  const { children, value, index } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
    >
      {value === index && <Box pt={1}>{children}</Box>}
    </div>
  );
}

export default function DashboardContent() {
  const { isLoading, boardConfig, cfdData, updateUserFilters } = useJiraDataContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabNames = ['cycleTime', 'throughput', 'agingChart', 'cfd', 'controlChart', 'predictability', 'tasks'];
  const tabParam = searchParams.get('tab');
  const [value, setValue] = useState(Math.max(tabNames.indexOf(tabParam), 0));

  useEffect(() => {
    const newSearchParams = new URLSearchParams();
    newSearchParams.set('tab', tabNames[value]);
    searchParams.forEach((val, key) => {
      if (key !== 'tab') newSearchParams.set(key, val);
    });
    setSearchParams(newSearchParams, { replace: true });
  }, [value, searchParams, setSearchParams]);

  const handleChange = async (event, newValue) => {
    setValue(newValue);
    switch (newValue) {
      case 0:
        await sendPageViewEvent('Lead Time Histogram', 'leadTime');
        break;
      case 1:
        await sendPageViewEvent('Throughput', 'throughput');
        break;
      case 2:
        await sendPageViewEvent('Aging Chart', 'agingChart');
        break;
      case 3:
        await sendPageViewEvent('Cumulative Flow Diagram', 'cfd');
        break;
      case 4:
        await sendPageViewEvent('Control Chart', 'controlChart');
        break;
      case 5:
        await sendPageViewEvent('Predictability Chart', 'predictability');
        break;
      case 6:
        await sendPageViewEvent('Tasks Table', 'tasks');
        break;
      default:
        break;
    }
  };

  if (!cfdData || !cfdData.columns) {
    return <DashboardSkeleton />;
  }

  return (
    <ChartDataProvider
      boardConfig={boardConfig}
      cfdData={cfdData}
      updateUserFilters={updateUserFilters}
    >
      <FullScreenLoader isLoading={isLoading} />
      <div className="dashboard-report-wrap">
        <div className="dashboard-tabs-bar">
          <Tabs value={value} onChange={handleChange} textColor="inherit" indicatorColor="primary">
            <Tab label="Lead Time" />
            <Tab label="Throughput" />
            <Tab label="Aging Chart" />
            <Tab label="CFD" />
            <Tab label="Control Chart" />
            <Tab label="Predictability" />
            <Tab label="Table View" />
          </Tabs>
          <IconButton
            href="https://github.com/anvarKhakimov/jira-metrics-plugin/wiki"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="documentation"
            sx={{
              '& .MuiSvgIcon-root': { color: '#757575', transition: 'color 0.2s' },
              '&:hover .MuiSvgIcon-root': { color: '#424242' },
            }}
          >
            <HelpOutlineIcon />
          </IconButton>
        </div>
        <div className="dashboard-chart-area">
          <TabPanel value={value} index={0}><LeadTimeChart /></TabPanel>
          <TabPanel value={value} index={1}><ThroughputChart /></TabPanel>
          <TabPanel value={value} index={2}><AgingChart /></TabPanel>
          <TabPanel value={value} index={3}><CumulativeDiagram /></TabPanel>
          <TabPanel value={value} index={4}><ControlChartPage /></TabPanel>
          <TabPanel value={value} index={5}><PredictabilityChart /></TabPanel>
          <TabPanel value={value} index={6}><TasksTable /></TabPanel>
        </div>
      </div>
    </ChartDataProvider>
  );
}
