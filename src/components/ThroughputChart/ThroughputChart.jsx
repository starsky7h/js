import React, { useEffect, useMemo, useState } from 'react';
import {
  ComposedChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
} from 'recharts';
import { Box, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { useJiraDataContext } from '../../contexts/JiraDataContext';
import { useChartDataContext } from '../../contexts/ChartDataContext';
import { useGlobalSettings } from '../../contexts/GlobalSettingsContext';
import { calculateThroughputData } from '../../utils/utils';
import Filters from '../Filters/Filters';
import ThroughputReportTable from './ThroughputReportTable';

function ThroughputChart() {
  const [showTable, setShowTable] = useState(false);

  const { cfdData, jiraBaseUrl } = useJiraDataContext();
  const { tasks, displayedTasks } = useChartDataContext();
  const {
    timeframeFrom,
    timeframeTo,
    resolution,
    completionColumns,
    dateFormat,
    filteringMode,
    setFilteringMode,
  } = useGlobalSettings();

  useEffect(() => {
    if (filteringMode !== 'completion') {
      setFilteringMode('completion');
    }
  }, [filteringMode, setFilteringMode]);

  const throughput = useMemo(() => {
    const columns = cfdData ? cfdData.columns : [];
    return calculateThroughputData(
      tasks,
      columns,
      timeframeFrom,
      timeframeTo,
      resolution,
      completionColumns
    );
  }, [tasks, cfdData, timeframeFrom, timeframeTo, resolution, completionColumns]);

  const data = throughput?.data || [];
  const totalThroughput = throughput?.totalThroughput || 0;
  const averageThroughput = throughput?.averageThroughput || 0;

  return (
    <div>
      <h3>Throughput</h3>

      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="period" />
          <YAxis yAxisId="left" allowDecimals={false} />
          <YAxis yAxisId="right" orientation="right" />
          <Tooltip />
          <Bar yAxisId="left" dataKey="count" name="Number of Issues" fill="#8884d8" />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="accumulatedAverage"
            name="Accumulated Average"
            stroke="#ff7300"
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <br />

      <Filters showColumns={false} showFilteringMode={false} showCompletionColumns />

      <Box sx={{ display: 'flex', justifyContent: 'flex-start', mt: 2 }}>
        <TableContainer component={Paper} sx={{ maxWidth: 400 }}>
          <Table aria-label="throughput statistics table">
            <TableHead>
              <TableRow>
                <TableCell>Statistic</TableCell>
                <TableCell align="right">Value</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow>
                <TableCell component="th" scope="row">
                  Total Throughput
                </TableCell>
                <TableCell align="right">{totalThroughput}</TableCell>
              </TableRow>
              <TableRow>
                <TableCell component="th" scope="row">
                  Average Throughput
                </TableCell>
                <TableCell align="right">{Number(averageThroughput).toFixed(2)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      <br />

      <label htmlFor="showTable">
        <input
          id="showTable"
          type="checkbox"
          checked={showTable}
          onChange={(e) => setShowTable(e.target.checked)}
        />
        Show report as table
      </label>

      {showTable && jiraBaseUrl ? (
        <ThroughputReportTable
          data={data}
          jiraBaseUrl={jiraBaseUrl}
          displayedTasks={displayedTasks}
          columns={cfdData?.columns}
          dateFormat={dateFormat}
        />
      ) : null}
    </div>
  );
}

export default ThroughputChart;
