import { useMemo } from 'react';

const useTasksInLastColumn = (activeColumns, displayedTasks) => {
  const filteredAndProcessedTasks = useMemo(() => {
    return displayedTasks;
  }, [activeColumns, displayedTasks]);

  return filteredAndProcessedTasks;
};

export default useTasksInLastColumn;
