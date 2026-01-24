import React, { useMemo } from 'react';
import {
  Box,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import TaskDetailsDialog from '../TaskDetailsDialog/TaskDetailsDialog';
import { durationToReadableFormat } from '../../utils/utils';

function ThroughputReportTable({ data, jiraBaseUrl, displayedTasks, columns, dateFormat }) {
  const jiraDomain = new URL(jiraBaseUrl).origin;

  const sortedData = useMemo(() => [...(data || [])].sort((a, b) => b.dateMs - a.dateMs), [data]);
  const filteredData = useMemo(() => sortedData.filter((item) => item.count > 0), [sortedData]);

  return (
    <TableContainer component={Paper} sx={{ mt: 1 }}>
      <Table size="small" aria-label="throughput report table">
        <TableHead>
          <TableRow sx={{ bgcolor: '#f5f5f5' }}>
            <TableCell sx={{ fontWeight: 600 }}>Interval</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Number of Tasks</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Completed Tasks</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Jira Search</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {filteredData.map((item, index) => {
            const tasks = Array.isArray(item.tasks) ? item.tasks : [];
            const jql = tasks.length ? `key in (${tasks.join(',')})` : '';
            const issuesUrl = jql
              ? `${jiraDomain}/issues/?jql=${encodeURIComponent(jql)}`
              : `${jiraDomain}/issues/`;

            return (
              <TableRow
                key={item.dateMs}
                sx={{ bgcolor: index % 2 === 0 ? '#ffffff' : '#fafafa' }}
              >
                <TableCell>{item.period}</TableCell>
                <TableCell>{item.count}</TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {tasks.map((taskKey, taskIndex) => (
                      <React.Fragment key={taskKey}>
                        {taskIndex > 0 ? <span>, </span> : null}
                        <TaskDetailsDialog
                          taskKey={taskKey}
                          task={displayedTasks?.[taskKey]}
                          columns={columns}
                          jiraDomain={jiraDomain}
                          durationToReadableFormat={durationToReadableFormat}
                          dateFormat={dateFormat}
                          triggerTooltip={taskKey}
                          triggerIcon="visibility"
                          triggerAsLink
                        />
                      </React.Fragment>
                    ))}
                  </Box>
                </TableCell>
                <TableCell>
                  <Link
                    href={issuesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    underline="hover"
                  >
                    issues{' '}
                    <OpenInNewIcon
                      sx={{ fontSize: 14, verticalAlign: 'text-bottom', ml: 0.25 }}
                    />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default ThroughputReportTable;
