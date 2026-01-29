import React, { useState, useMemo } from 'react';
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import { durationToReadableFormat, debugLog, calculatePercentile } from '../../utils/utils';

const styles = {
  status: {
    display: 'inline-block',
    width: '150px',
    textAlign: 'left',
  },
  leadTime: {
    display: 'inline-block',
    textAlign: 'left',
  },
  row: {
    marginBottom: '10px',
  },
};

function CustomTooltip({ active, payload }) {
  if (active && payload && payload.length) {
    const task = payload[0].payload;
    const cycleTimeDays = Math.round(task.leadTime);

    return (
      <Paper style={{ padding: '10px', minWidth: '150px' }}>
        <Typography variant="body2" style={{ marginBottom: '4px' }}>
          {task.startDate}
        </Typography>
        <Typography variant="body2">
          Default Dataset: <strong>{cycleTimeDays}d</strong>
        </Typography>
      </Paper>
    );
  }

  return null;
}

// Форматирование числовых значений оси X обратно в строки дат
const formatDateFromAxisValue = (value) => {
  const date = new Date(value);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0'); // Месяцы начинаются с 0
  const year = date.getFullYear().toString().slice(-2); // Получение последних двух цифр года
  return `${day}.${month}.${year}`; // Формат DD.MM.YY
};

const generateIntervalLabels = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = end.getTime() - start.getTime();
  const diffDays = diffTime / (1000 * 3600 * 24);

  let interval;
  if (diffDays <= 30) {
    // Если разница меньше или равна 30 дням, выбираем интервал в 5 дней
    interval = { days: 2 };
    debugLog('generateIntervalLabels', 'days: 2');
  } else if (diffDays <= 183) {
    interval = { days: 7 };
    debugLog('generateIntervalLabels', 'days: 7');
  } else if (diffDays <= 480) {
    // Если разница меньше или равна полугоду, выбираем интервал в 1 месяц
    interval = { months: 1 };
    debugLog('generateIntervalLabels', 'months: 1');
  } else {
    // Если разница больше, выбираем интервал в 3 месяца
    interval = { months: 3 };
    debugLog('generateIntervalLabels', 'months: 3 ');
  }

  const labels = [];
  const current = new Date(start.getTime());
  while (current <= end) {
    labels.push(current.toISOString().split('T')[0]);

    if (interval.days) {
      current.setDate(current.getDate() + interval.days);
    } else if (interval.months) {
      current.setMonth(current.getMonth() + interval.months);
    }
  }

  return labels.map((dateStr) => {
    const [y, m, d] = dateStr.split('-');
    return `${d}.${m}.${y}`; // Преобразование в формат DD.MM.YYYY
  });
};

function ControlChart({ displayedTasks, cfdData, selectedColumns, timeframeFrom, timeframeTo }) {
  const [activeTask, setActiveTask] = useState(null);

  // Расчет перцентилей
  const percentiles = useMemo(() => {
    const leadTimes = Object.values(displayedTasks).map(
      (task) => task.leadTime / 86400000
    ); // конвертация в дни

    if (leadTimes.length === 0) {
      return { p50: 0, p85: 0 };
    }

    return {
      p50: calculatePercentile(leadTimes, 50),
      p85: calculatePercentile(leadTimes, 85),
    };
  }, [displayedTasks]);

  const transformedData = useMemo(() => {
    let earliestDate = new Date(timeframeTo).getTime();

    const filteredTasks = Object.entries(displayedTasks).map(([taskId, taskData]) => {
      const relevantStarts = Object.entries(taskData.starts)
        .filter(([columnId]) => selectedColumns.includes(cfdData.columns[columnId].name))
        .map(([, dates]) => Math.max(...dates));

      const latestStart = Math.max(...relevantStarts);
      earliestDate = Math.min(earliestDate, latestStart);

      return {
        taskId,
        startDate: new Date(latestStart).toISOString().split('T')[0],
        startDateValue: latestStart,
        leadTime: taskData.leadTime / 86400000, // конвертация в дни для оси Y
        leadTimeMs: taskData.leadTime, // храним для tooltip
        durations: taskData.durations,
      };
    });

    return filteredTasks.filter((task) => task !== null);
  }, [displayedTasks, selectedColumns, cfdData.columns, timeframeTo]);

  // Генерация лейблов для оси X
  const xLabels = useMemo(
    () => generateIntervalLabels(timeframeFrom, timeframeTo),
    [timeframeFrom, timeframeTo]
  );

  // Преобразуем сгенерированные лейблы обратно в числовые значения для ticks
  const tickValues = xLabels.map((label) =>
    new Date(label.split('.').reverse().join('-')).getTime()
  );

  const handleScatterClick = (data) => {
    setActiveTask(data);
  };

  const handleChartClick = () => {
    // setActiveTask(null);
  };

  return (
    <>
      <ResponsiveContainer width="100%" height={600}>
        <ScatterChart
          margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          onClick={handleChartClick}
        >
          <CartesianGrid horizontal vertical={false} />
          <XAxis
            type="number"
            dataKey="startDateValue"
            domain={['dataMin', 'dataMax']}
            tickFormatter={formatDateFromAxisValue}
            ticks={tickValues}
          />
          <YAxis
            type="number"
            dataKey="leadTime"
            label={{ value: 'Cycle Time (days)', angle: -90, position: 'insideLeft' }}
          />
          <Tooltip
            content={<CustomTooltip active={!!activeTask} payload={activeTask ? [activeTask] : []} />}
            active={!!activeTask}
          />
          {/* Линия 50-го перцентиля */}
          <ReferenceLine
            y={percentiles.p50}
            stroke="#8884d8"
            strokeDasharray="5 5"
            strokeWidth={2}
            label={{
              value: `50th Percentile: ${Math.round(percentiles.p50 * 10) / 10}d`,
              position: 'right',
              fill: '#8884d8',
              fontSize: 12,
            }}
          />
          {/* Линия 85-го перцентиля */}
          <ReferenceLine
            y={percentiles.p85}
            stroke="#ff4444"
            strokeDasharray="5 5"
            strokeWidth={2}
            label={{
              value: `85th Percentile: ${Math.round(percentiles.p85 * 10) / 10}d`,
              position: 'right',
              fill: '#ff4444',
              fontSize: 12,
            }}
          />
          <Scatter name="Tasks" data={transformedData} fill="#8884d8" onClick={handleScatterClick} />
        </ScatterChart>
      </ResponsiveContainer>

      {/* Легенда перцентилей */}
      <Box display="flex" justifyContent="center" gap={4} mt={2}>
        <Box display="flex" alignItems="center">
          <Box
            width={30}
            height={3}
            bgcolor="#8884d8"
            mr={1}
            sx={{ borderStyle: 'dashed', borderWidth: '1px 0', borderColor: '#8884d8' }}
          />
          <Typography variant="body2">
            50th Percentile: {Math.round(percentiles.p50 * 10) / 10}d (
            {Math.round(percentiles.p50 * 24 * 10) / 10}h {Math.round(percentiles.p50 * 24 * 60) % 60}
            m)
          </Typography>
        </Box>
        <Box display="flex" alignItems="center">
          <Box
            width={30}
            height={3}
            bgcolor="#ff4444"
            mr={1}
            sx={{ borderStyle: 'dashed', borderWidth: '1px 0', borderColor: '#ff4444' }}
          />
          <Typography variant="body2">
            85th Percentile: {Math.round(percentiles.p85 * 10) / 10}d (
            {Math.round(percentiles.p85 * 24 * 10) / 10}h {Math.round(percentiles.p85 * 24 * 60) % 60}
            m)
          </Typography>
        </Box>
      </Box>
    </>
  );
}

export default ControlChart;
