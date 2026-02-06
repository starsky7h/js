/**
 * ReportsSection — раздел "Отчеты": выбор проекта (инпут + модальное окно) и доски (выпадающий список) + дашборды.
 * ТЗ: .kiro/specs/sidebar-navigation (Requirements 3). Восстановление выбранной доски из контекста/backend.
 * Закрытие окна выбора проекта без выбора → графики пустые.
 */

import React, { useState, useEffect } from 'react';
import { Box, Typography } from '@mui/material';
import AppAlert from '../components/AppAlert';
import { resolveError } from '../utils/errorResolver';
import ProjectDropdown from '../components/ProjectDropdown';
import BoardDropdown from '../components/BoardDropdown';
import ReportsEmptyState from '../components/ReportsEmptyState';
import DashboardContent from '../components/DashboardContent/DashboardContent';
import '../components/DashboardContent/DashboardContent.css';
import { useGlobalSettings } from '../contexts/GlobalSettingsContext';
import { storageService } from '../services/storageService';
import apiClient from '../services/apiClient';
import { logger } from '../utils/logger';

export default function ReportsSection() {
  const { setRapidView } = useGlobalSettings();
  const [connectionConfig, setConnectionConfig] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedBoard, setSelectedBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadConfig = async () => {
      setLoading(true);
      try {
        const settings = await apiClient.getSettings();
        if (settings) {
          const config = {
            baseUrl: settings.jira_url,
            serverType: settings.jira_type,
          };
          if (settings.jira_type === 'cloud') {
            config.username = settings.email;
            config.apiToken = settings.token;
          } else {
            config.username = settings.username;
            config.password = settings.password;
          }
          setConnectionConfig(config);
        }
        const projectBoard = await apiClient.getProjectBoard();
        if (projectBoard?.project_data && projectBoard?.board_data) {
          setSelectedProject(projectBoard.project_data);
          setSelectedBoard(projectBoard.board_data);
          setRapidView(projectBoard.board_data.id);
        } else {
          const savedConfig = storageService.loadJiraConfig();
          if (savedConfig?.selectedProject && savedConfig?.selectedBoard) {
            setSelectedProject(savedConfig.selectedProject);
            setSelectedBoard(savedConfig.selectedBoard);
            setRapidView(savedConfig.selectedBoard.id);
          }
        }
      } catch (err) {
        if (err.status === 422) {
          logger.error('Credentials decryption failed');
        }
        const savedConfig = storageService.loadJiraConfig();
        if (savedConfig?.selectedProject && savedConfig?.selectedBoard) {
          setSelectedProject(savedConfig.selectedProject);
          setSelectedBoard(savedConfig.selectedBoard);
          setRapidView(savedConfig.selectedBoard.id);
        }
      } finally {
        setLoading(false);
      }
    };
    loadConfig();
  }, [setRapidView]);

  const handleProjectSelected = (project) => {
    setSelectedProject(project);
    setSelectedBoard(null);
    setRapidView(null);
    if (!project) return;
    const saveSelections = async () => {
      try {
        await apiClient.saveProjectBoard({
          selected_project: project,
          selected_board: null,
        });
        storageService.saveJiraSelections({ selectedProject: project, selectedBoard: null });
      } catch (err) {
        logger.error('Error saving project', err);
        storageService.saveJiraSelections({ selectedProject: project, selectedBoard: null });
      }
    };
    saveSelections();
  };

  const handleBoardSelected = (board) => {
    setSelectedBoard(board);
    setRapidView(board?.id ?? null);
    if (!board) return;
    const saveSelections = async () => {
      try {
        await apiClient.saveProjectBoard({
          selected_project: selectedProject,
          selected_board: board,
        });
        storageService.saveJiraSelections({ selectedProject, selectedBoard: board });
        storageService.saveLastBoard(board);
      } catch (err) {
        logger.error('Error saving project/board', err);
        storageService.saveJiraSelections({ selectedProject, selectedBoard: board });
        storageService.saveLastBoard(board);
      }
    };
    saveSelections();
  };

  if (loading) {
    return (
      <Box p={3} display="flex" justifyContent="center" alignItems="center" minHeight="200px">
        <Typography color="text.secondary">Загрузка...</Typography>
      </Box>
    );
  }

  if (!connectionConfig) {
    return (
      <Box p={3}>
        <Typography color="text.secondary">
          Выберите проект и доску в разделе «Настройки».
        </Typography>
      </Box>
    );
  }

  return (
    <Box p={2} className="reports-page-wrap">
      <div className="reports-top-bar">
        {error && (
          <AppAlert
            {...resolveError(error)}
            onClose={() => setError(null)}
            floating
          />
        )}
        <ProjectDropdown
          jiraConfig={connectionConfig}
          selectedProject={selectedProject}
          onProjectSelected={handleProjectSelected}
          onError={(err) => { logger.error('ProjectDropdown', err); setError(err); }}
        />
        {selectedProject && (
          <BoardDropdown
            jiraConfig={connectionConfig}
            project={selectedProject}
            selectedBoard={selectedBoard}
            onBoardSelected={handleBoardSelected}
            onError={(err) => { logger.error('BoardDropdown', err); setError(err); }}
          />
        )}
      </div>
      {selectedBoard ? <DashboardContent /> : <ReportsEmptyState />}
    </Box>
  );
}
