/**
 * GlobalSettingsContext — глобальные настройки приложения и фильтров.
 * ТЗ sidebar-navigation: добавлены activeTab ('reports'|'settings') и isMobileMenuOpen для боковой навигации.
 * По умолчанию Filtering Mode = Completion, Completion Columns = последний статус (последняя колонка).
 */
// contexts/GlobalSettingsContext.jsx
import { createContext, useContext, useState, useEffect, useMemo } from 'react';

const GlobalSettingsContext = createContext();

export const useGlobalSettings = () => useContext(GlobalSettingsContext);

const getStorageKey = (jiraDomain, rapidView) => `settings-${jiraDomain}-${rapidView}`;

const today = new Date();
const defTimeframeFrom = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
const defTimeframeTo = new Date(today.getFullYear(), today.getMonth(), today.getDate());

const initialSettings = {
  dateFormat: 'default',
  selectedTimeframe: 'past_month',
  timeframeFrom: defTimeframeFrom.toISOString().split('T')[0],
  timeframeTo: defTimeframeTo.toISOString().split('T')[0],
  resolution: 'day',
  selectedColumns: [],
  filters: [],
  activeSwimlanes: [],
  percentileSelections: [30, 50, 70, 85, 95],
  filteringMode: 'completion',
  completionColumns: [],
  dataSourceOrigin: 'server',
};

export const GlobalSettingsProvider = ({ children }) => {
  const [jiraBaseUrl, setJiraBaseUrl] = useState('');
  const [rapidView, setRapidView] = useState('');
  const [activeTab, setActiveTab] = useState('reports');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [dateFormat, setDateFormat] = useState(initialSettings.dateFormat);
  const [selectedTimeframe, setSelectedTimeframe] = useState(initialSettings.selectedTimeframe);
  const [timeframeFrom, setTimeframeFrom] = useState(initialSettings.timeframeFrom);
  const [timeframeTo, setTimeframeTo] = useState(initialSettings.timeframeTo);
  const [resolution, setResolution] = useState(initialSettings.resolution);
  const [selectedColumns, setSelectedColumns] = useState(initialSettings.selectedColumns); // @TODO rename active
  const [allColumns, setAllColumns] = useState([]);
  const [activeColumns, setActiveColumns] = useState([]);
  const [filters, setFilters] = useState(initialSettings.filters);
  const [activeSwimlanes, setActiveSwimlanes] = useState(initialSettings.activeSwimlanes);
  const [percentileSelections, setPercentileSelections] = useState(
    initialSettings.percentileSelections
  );
  const [filteringMode, setFilteringMode] = useState(initialSettings.filteringMode);
  const [completionColumns, setCompletionColumns] = useState(initialSettings.completionColumns);
  const [dataSourceOrigin, setDataSourceOrigin] = useState(initialSettings.dataSourceOrigin);

  const loadSettings = (jiraDomain, rapidView) => {
    const storageKey = getStorageKey(jiraDomain, rapidView);
    const savedSettings = JSON.parse(localStorage.getItem(storageKey) || '{}');
    setDateFormat(savedSettings.dateFormat || initialSettings.dateFormat);
    setSelectedTimeframe(savedSettings.selectedTimeframe || initialSettings.selectedTimeframe);
    setTimeframeFrom(savedSettings.timeframeFrom || initialSettings.timeframeFrom);
    setTimeframeTo(savedSettings.timeframeTo || initialSettings.timeframeTo);
    setResolution(savedSettings.resolution || initialSettings.resolution);
    setSelectedColumns(savedSettings.selectedColumns || initialSettings.selectedColumns);
    setFilters(savedSettings.filters || initialSettings.filters);
    setActiveSwimlanes(savedSettings.activeSwimlanes || initialSettings.activeSwimlanes);
    setPercentileSelections(
      savedSettings.percentileSelections || initialSettings.percentileSelections
    );
    setFilteringMode(savedSettings.filteringMode || initialSettings.filteringMode);
    setCompletionColumns(savedSettings.completionColumns || initialSettings.completionColumns);
    setDataSourceOrigin(savedSettings.dataSourceOrigin || initialSettings.dataSourceOrigin);
  };

  const saveSettings = (jiraDomain, rapidView) => {
    const storageKey = getStorageKey(jiraDomain, rapidView);
    const settingsToSave = {
      dateFormat,
      selectedTimeframe,
      timeframeFrom,
      timeframeTo,
      resolution,
      selectedColumns,
      filters,
      activeSwimlanes,
      percentileSelections,
      filteringMode,
      completionColumns,
    };
    localStorage.setItem(storageKey, JSON.stringify(settingsToSave));
  };

  useEffect(() => {
    if (jiraBaseUrl && rapidView) {
      const jiraDomain = new URL(jiraBaseUrl).hostname;
      loadSettings(jiraDomain, rapidView);
    }
  }, [jiraBaseUrl, rapidView]);

  useEffect(() => {
    if (jiraBaseUrl && rapidView) {
      const jiraDomain = new URL(jiraBaseUrl).hostname;
      saveSettings(jiraDomain, rapidView);
    }
  }, [
    dateFormat,
    selectedTimeframe,
    timeframeFrom,
    timeframeTo,
    resolution,
    selectedColumns,
    filters,
    activeSwimlanes,
    percentileSelections,
    filteringMode,
    completionColumns,
  ]);

  // Обновление activeColumns на основе selectedColumns
  useEffect(() => {
    const updateActiveColumns = () => {
      if (allColumns && allColumns.length > 0) {
        const newActiveColumns = allColumns
          .filter((column) => selectedColumns.includes(column.name))
          .map((column) => ({ name: column.name, index: allColumns.indexOf(column) }));

        setActiveColumns(newActiveColumns);
      }
    };
    updateActiveColumns();
  }, [selectedColumns, allColumns]);

  // По умолчанию Completion Columns = последний статус (последняя колонка), когда режим Completion и список пуст
  useEffect(() => {
    if (
      filteringMode === 'completion' &&
      allColumns?.length > 0 &&
      (!completionColumns || completionColumns.length === 0)
    ) {
      const lastColumnName = allColumns[allColumns.length - 1].name;
      setCompletionColumns([lastColumnName]);
    }
  }, [filteringMode, allColumns, completionColumns]);

  const contextValue = useMemo(
    () => ({
      dateFormat,
      setDateFormat,
      selectedTimeframe,
      setSelectedTimeframe,
      timeframeFrom,
      setTimeframeFrom,
      timeframeTo,
      setTimeframeTo,
      jiraBaseUrl,
      setJiraBaseUrl,
      rapidView,
      setRapidView,
      resolution,
      setResolution,
      selectedColumns,
      setSelectedColumns,
      allColumns,
      setAllColumns,
      activeColumns,
      setActiveColumns,
      filters,
      setFilters,
      activeSwimlanes,
      setActiveSwimlanes,
      percentileSelections,
      setPercentileSelections,
      filteringMode,
      setFilteringMode,
      completionColumns,
      setCompletionColumns,
      dataSourceOrigin,
      setDataSourceOrigin,
      activeTab,
      setActiveTab,
      isMobileMenuOpen,
      setIsMobileMenuOpen,
    }),
    [
      dateFormat,
      setDateFormat,
      selectedTimeframe,
      setSelectedTimeframe,
      timeframeFrom,
      setTimeframeFrom,
      timeframeTo,
      setTimeframeTo,
      jiraBaseUrl,
      setJiraBaseUrl,
      rapidView,
      setRapidView,
      resolution,
      setResolution,
      selectedColumns,
      setSelectedColumns,
      allColumns,
      setAllColumns,
      activeColumns,
      setActiveColumns,
      filters,
      setFilters,
      activeSwimlanes,
      setActiveSwimlanes,
      percentileSelections,
      setPercentileSelections,
      filteringMode,
      setFilteringMode,
      completionColumns,
      setCompletionColumns,
      dataSourceOrigin,
      setDataSourceOrigin,
      activeTab,
      setActiveTab,
      isMobileMenuOpen,
      setIsMobileMenuOpen,
    ]
  );

  return (
    <GlobalSettingsContext.Provider value={contextValue}>{children}</GlobalSettingsContext.Provider>
  );
}
