/**
 * ControlChartTable - Таблица задач для Control Chart дашборда
 * 
 * Требования:
 * - Отображает список задач с cycle time
 * - Колонки: Задача, Время цикла (дни), Дата завершения
 * - Сортировка по убыванию cycle time
 * - В режиме completion берет дату из completion columns
 */

import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Paper,
} from '@mui/material';
import { convertTimeToResolution, getColumnIndexByName } from '../../utils/utils';

function ControlChartTable({ tasks, cfdData, completionColumns, filteringMode }) {
  // Сортируем задачи по cycle time в порядке убывания
  const sortedTasks = Object.entries(tasks).sort(([, a], [, b]) => b.leadTime - a.leadTime);

  // Получаем дату завершения в зависимости от режима фильтрации
  const getCompletionDate = (taskData) => {
    // Если режим completion и есть completion columns, берем дату из них
    if (filteringMode === 'completion' && completionColumns && completionColumns.length > 0) {
      const completionColumnIndices = completionColumns
        .map((columnName) => getColumnIndexByName(cfdData.columns, columnName))
        .filter((idx) => idx >= 0);

      let latestCompletionTimestamp = null;

      completionColumnIndices.forEach((columnIndex) => {
        const startTimes = taskData.starts[columnIndex] || [];
        startTimes.forEach((ts) => {
          const timestamp = Number(ts);
          if (latestCompletionTimestamp === null || timestamp > latestCompletionTimestamp) {
            latestCompletionTimestamp = timestamp;
          }
        });
      });

      if (latestCompletionTimestamp) {
        return new Date(latestCompletionTimestamp).toISOString().split('T')[0];
      }
    }

    // Иначе берем дату из последней колонки, где была задача
    const lastColumnIndex = cfdData.columns.length - 1;
    const completionColumnStarts = taskData.starts[lastColumnIndex];
    
    if (!completionColumnStarts || completionColumnStarts.length === 0) {
      // Если нет данных в последней колонке, ищем последнюю известную дату
      const allStarts = Object.values(taskData.starts).flat();
      if (allStarts.length > 0) {
        const latestTimestamp = Math.max(...allStarts);
        return new Date(latestTimestamp).toISOString().split('T')[0];
      }
      return 'N/A';
    }
    
    const latestStart = Math.max(...completionColumnStarts);
    return new Date(latestStart).toISOString().split('T')[0];
  };

  return (
    <TableContainer component={Paper} sx={{ marginTop: 2 }}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>
              <strong>Задача</strong>
            </TableCell>
            <TableCell align="right">
              <strong>Время цикла (дни)</strong>
            </TableCell>
            <TableCell align="right">
              <strong>Дата завершения</strong>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sortedTasks.map(([taskKey, taskData]) => {
            const cycleTimeDays = convertTimeToResolution(taskData.leadTime, 'day');
            const completionDate = getCompletionDate(taskData);
            
            return (
              <TableRow key={taskKey}>
                <TableCell>{taskKey}</TableCell>
                <TableCell align="right">{Math.round(cycleTimeDays * 100) / 100}</TableCell>
                <TableCell align="right">{completionDate}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

export default ControlChartTable;
