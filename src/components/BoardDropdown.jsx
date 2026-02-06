/**
 * BoardDropdown — выпадающий список досок выбранного проекта для дашборда.
 * Требования: UI как single-value select — лейбл, поле, стрелка; без очистки; ширина 250–300px.
 *
 * Стили (подстрой под UI):
 * - Ширина: константа BOARD_DROPDOWN_WIDTH выше или sx={{ width: ... }}.
 * - Локально: sx у Autocomplete/TextField, или проп className="board-dropdown" + CSS в App.css / отдельном .css.
 * - Глобально: theme overrides для MuiAutocomplete / MuiTextField в ThemeProvider.
 */

import React, { useState, useEffect } from 'react';
import { Autocomplete, TextField, CircularProgress } from '@mui/material';
import { fetchProjectBoards } from '../services/jiraAPI';

const BOARD_DROPDOWN_WIDTH = 280; // px, подстрой под UI (250–300)

export default function BoardDropdown({ jiraConfig, project, selectedBoard, onBoardSelected, onError }) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadBoards = async () => {
    if (!project?.key || !jiraConfig) return;
    setLoading(true);
    try {
      const response = await fetchProjectBoards(jiraConfig.baseUrl, project.key, jiraConfig);
      setBoards(response?.values ?? []);
    } catch (err) {
      setBoards([]);
      onError?.(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (project) loadBoards();
  }, [project?.key, jiraConfig]);

  const handleChange = (_, newValue) => {
    onBoardSelected(newValue);
  };

  return (
    <Autocomplete
      value={selectedBoard ?? null}
      onChange={handleChange}
      options={boards}
      getOptionLabel={(board) => board?.name ?? ''}
      isOptionEqualToValue={(option, value) => option?.id === value?.id}
      disableClearable
      loading={loading}
      disabled={loading}
      className="board-dropdown"
      sx={{ width: BOARD_DROPDOWN_WIDTH }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Доска"
          size="small"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading ? <CircularProgress color="inherit" size={20} /> : null}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
        />
      )}
    />
  );
}
