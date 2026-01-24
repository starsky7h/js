import React from 'react';
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Checkbox,
  ListItemText,
  OutlinedInput,
} from '@mui/material';
import { sendAnalyticsEvent } from '../../utils/google-analytics';

function CompletionColumns({ completionColumns, setCompletionColumns, columns }) {
  const handleChange = (event) => {
    const {
      target: { value },
    } = event;

    const nextValue = typeof value === 'string' ? value.split(',') : value;
    setCompletionColumns(nextValue);

    sendAnalyticsEvent('completion_columns_interacted', {
      action: 'Select',
      label: 'Completion Columns Selected',
    });
  };

  return (
    <FormControl sx={{ m: 1, width: 300 }}>
      <InputLabel id="completion-columns-label">Completion Columns</InputLabel>
      <Select
        labelId="completion-columns-label"
        id="completion-columns"
        multiple
        value={completionColumns}
        onChange={handleChange}
        input={<OutlinedInput label="Completion Columns" />}
        renderValue={(selected) => selected.join(', ')}
      >
        {columns.map((column) => (
          <MenuItem key={column.name} value={column.name}>
            <Checkbox checked={completionColumns.indexOf(column.name) > -1} />
            <ListItemText primary={column.name} />
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

export default CompletionColumns;
