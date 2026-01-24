import React from 'react';
import TaskDetailsDialog from '../TaskDetailsDialog/TaskDetailsDialog';
import { durationToReadableFormat } from '../../utils/utils';

function ReportTable({ histogramData, jiraBaseUrl, displayedTasks, cfdData, dateFormat }) {
  const jiraDomain = new URL(jiraBaseUrl).origin;

  // Сортировка данных по убыванию лидтайма
  const sortedData = [...histogramData].sort((a, b) => b.leadTime - a.leadTime);

  return (
    <table>
      <thead>
        <tr>
          <th>Cycle Time</th>
          <th>Number of Issues</th>
          <th>Backlog Issues</th>
        </tr>
      </thead>
      <tbody>
        {sortedData.map((item) => (
          <tr key={item.leadTime}>
            <td>{item.leadTime}</td>
            <td>{item.count}</td>
            <td>
              {item.tasks.map((task, taskIndex) => (
                <React.Fragment key={task}>
                  {taskIndex > 0 ? ', ' : ''}
                  <TaskDetailsDialog
                    taskKey={task}
                    task={displayedTasks?.[task]}
                    columns={cfdData?.columns}
                    jiraDomain={jiraDomain}
                    durationToReadableFormat={durationToReadableFormat}
                    dateFormat={dateFormat}
                    triggerTooltip={task}
                    triggerIcon="visibility"
                    triggerAsLink
                  />
                </React.Fragment>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default ReportTable;
