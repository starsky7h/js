import React from 'react';
import Box from '@mui/material/Box';
import { useGlobalSettings } from '../../contexts/GlobalSettingsContext';
import { useJiraDataContext } from '../../contexts/JiraDataContext';
import { useChartDataContext } from '../../contexts/ChartDataContext';
import Resolution from './Resolution';
import DateRangePicker from './DateRangePicker';
import SelectColumns from './SelectColumns';
import SelectSwimlanes from './SelectSwimlanes';
import FilterButton from './FilterButton';
import FilteringMode from './FilteringMode';
import CompletionColumns from './CompletionColumns';

function Filters({
  showResolution = true,
  showTimeframe = true,
  showSwimlanes = true,
  showColumns = true,
  showFilters = true,
  showCompletionColumns = true,
  showFilteringMode = true,
}) {
  const {
    selectedTimeframe,
    setSelectedTimeframe,
    timeframeFrom,
    setTimeframeFrom,
    timeframeTo,
    setTimeframeTo,
    resolution,
    setResolution,
    filters,
    filteringMode,
    setFilteringMode,
    completionColumns,
    setCompletionColumns,
  } = useGlobalSettings();

  const { cfdData, allSwimlanes, activeSwimlanes, updateActiveSwimlanes } = useJiraDataContext();

  const { selectedColumns, setSelectedColumns, allFilters, toggleFilter } = useChartDataContext();

  const columns = cfdData ? cfdData.columns : [];

  return (
    <div>
      {showFilters && (
        <Box style={{ marginBottom: '10px' }}>
          <div className="filters-wrapper">
            {allFilters.map((filter) => (
              <FilterButton
                key={filter.id}
                filter={filter}
                isActive={filters.includes(filter.id)}
                toggleFilter={toggleFilter}
              />
            ))}
          </div>
        </Box>
      )}

      <Box display="flex" alignItems="center" justifyContent="start" flexWrap="wrap">
        {showResolution && <Resolution setResolution={setResolution} resolution={resolution} />}

        {showTimeframe && (
          <DateRangePicker
            timeframeFrom={timeframeFrom}
            setTimeframeFrom={setTimeframeFrom}
            timeframeTo={timeframeTo}
            setTimeframeTo={setTimeframeTo}
            selectedTimeframe={selectedTimeframe}
            setSelectedTimeframe={setSelectedTimeframe}
          />
        )}

        {showSwimlanes && (
          <SelectSwimlanes
            allSwimlanes={allSwimlanes}
            activeSwimlanes={activeSwimlanes}
            updateActiveSwimlanes={updateActiveSwimlanes}
          />
        )}

        {showColumns && (
          <SelectColumns
            selectedColumns={selectedColumns}
            setSelectedColumns={setSelectedColumns}
            columns={columns}
          />
        )}

        {showFilteringMode && (
          <FilteringMode
            filteringMode={filteringMode}
            setFilteringMode={setFilteringMode}
          />
        )}

        {showCompletionColumns && filteringMode === 'completion' && (
          <CompletionColumns
            completionColumns={completionColumns}
            setCompletionColumns={setCompletionColumns}
            columns={columns}
          />
        )}
      </Box>
    </div>
  );
}

export default Filters;
