/**
 * ControlChartPage - Control Chart дашборд с фильтрами и таблицей
 * 
 * Требования:
 * - Отображает Control Chart с scatter-графиком cycle time задач
 * - Показывает линии 50-го и 85-го перцентилей
 * - Интегрирует фильтры для выбора временного диапазона, колонок и режима фильтрации
 * - Опциональная таблица с задачами (показ/скрытие через чекбокс)
 */

import React, { useState } from 'react';
import { useJiraDataContext } from '../../contexts/JiraDataContext';
import { useChartDataContext } from '../../contexts/ChartDataContext';
import { useGlobalSettings } from '../../contexts/GlobalSettingsContext';
import ControlChart from './ControlChart';
import Filters from '../Filters/Filters';
import ControlChartTable from './ControlChartTable';
import { sendAnalyticsEvent } from '../../utils/google-analytics';

function ControlChartPage() {
  const [showTable, setShowTable] = useState(false);

  const { cfdData } = useJiraDataContext();
  const { displayedTasks } = useChartDataContext();
  const { selectedColumns, timeframeFrom, timeframeTo, completionColumns, filteringMode } =
    useGlobalSettings();

  const handleTableChange = (event) => {
    setShowTable(event.target.checked);

    sendAnalyticsEvent('control_chart_table_interacted', {
      action: 'Toggle',
      label: 'Control Chart Table Toggled',
    });
  };

  if (!cfdData || !cfdData.columns) {
    return <p>Loading...</p>;
  }

  return (
    <div>
      <ControlChart
        displayedTasks={displayedTasks}
        cfdData={cfdData}
        selectedColumns={selectedColumns}
        timeframeFrom={timeframeFrom}
        timeframeTo={timeframeTo}
      />
      <br />
      <Filters />
      <br />
      <label htmlFor="showTable">
        <input
          id="showTable"
          type="checkbox"
          checked={showTable}
          onChange={handleTableChange}
        />
        Показать отчет как таблицу
      </label>
      {showTable && (
        <ControlChartTable
          tasks={displayedTasks}
          cfdData={cfdData}
          completionColumns={completionColumns}
          filteringMode={filteringMode}
        />
      )}
    </div>
  );
}

export default ControlChartPage;
