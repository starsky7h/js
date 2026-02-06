/**
 * ProjectDropdown — выбор проекта в виде поля, похожего на autocomplete.
 * При клике открывается модальное окно с поиском и выбором проекта.
 * Требования: инпут с названием проекта; очистка/клик по полю снова открывают окно;
 * закрытие окна без выбора → onProjectSelected(null), графики пустые.
 */

import React, { useState } from 'react';
import {
  TextField,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
} from '@mui/material';
import ClearIcon from '@mui/icons-material/Clear';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import ProjectSelector from './ProjectSelector';

const PROJECT_DROPDOWN_WIDTH = 280;

export default function ProjectDropdown({ jiraConfig, selectedProject, onProjectSelected, onError }) {
  const [open, setOpen] = useState(false);

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = (event, reason) => {
    setOpen(false);
    if (reason === 'backdropClick' || reason === 'escapeKeyDown') {
      onProjectSelected(null);
    }
  };

  const handleProjectSelected = (project) => {
    onProjectSelected(project);
    setOpen(false);
  };

  const handleClearClick = (e) => {
    e.stopPropagation();
    handleOpen();
  };

  return (
    <>
      <TextField
        className="project-dropdown"
        label="Проект"
        value={selectedProject?.name ?? ''}
        onClick={handleOpen}
        onFocus={(e) => e.target.blur()}
        readOnly
        size="small"
        sx={{ width: PROJECT_DROPDOWN_WIDTH }}
        InputProps={{
          readOnly: true,
          endAdornment: (
            <>
              {selectedProject && (
                <InputAdornment position="end">
                  <IconButton size="small" onClick={handleClearClick} aria-label="Открыть выбор проекта">
                    <ClearIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              )}
              <InputAdornment position="end">
                <ArrowDropDownIcon />
              </InputAdornment>
            </>
          ),
        }}
        inputProps={{
          'aria-label': 'Выбор проекта',
        }}
      />
      <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
        <DialogTitle>Проект и доска</DialogTitle>
        <DialogContent>
          <ProjectSelector
            jiraConfig={jiraConfig}
            onProjectSelected={handleProjectSelected}
            onError={onError}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
