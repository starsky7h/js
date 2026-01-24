import { useMemo } from 'react';
import { isTaskInCurrentColumn } from '../utils/utils'; // Убедитесь, что функция правильно импортирована

const useWipData = (cfdData, activeColumns, tasks) => {
  const wipData = useMemo(
    () =>
      activeColumns.map((activeColumn, index) => {
        const taskDots = Object.values(tasks).filter((task) =>
          isTaskInCurrentColumn(task, activeColumn.index, cfdData.columns)
        );
        const label = `WIP: ${taskDots.length}`;

        return {
          x: index,
          y: 0,
          label,
        };
      }),
    [cfdData.columns, activeColumns, tasks]
  );

  return wipData;
};

export default useWipData;
