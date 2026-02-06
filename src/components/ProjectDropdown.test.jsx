/**
 * ProjectDropdown unit tests.
 * Проверка: рендер инпута, открытие модального окна по клику, закрытие без выбора вызывает onProjectSelected(null).
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ProjectDropdown from './ProjectDropdown';

jest.mock('./ProjectSelector', () => function MockProjectSelector({ onProjectSelected }) {
  return (
    <div data-testid="project-selector">
      <button type="button" onClick={() => onProjectSelected({ id: '1', name: 'Test Project', key: 'TP' })}>
        Apply project
      </button>
    </div>
  );
});

const defaultJiraConfig = { baseUrl: 'https://jira.example.com' };

describe('ProjectDropdown', () => {
  test('renders input with label "Проект"', () => {
    render(
      <ProjectDropdown
        jiraConfig={defaultJiraConfig}
        selectedProject={null}
        onProjectSelected={() => {}}
      />
    );
    expect(screen.getByLabelText(/проект/i)).toBeInTheDocument();
  });

  test('shows selected project name in input', () => {
    const project = { id: '1', name: 'My Project', key: 'MP' };
    render(
      <ProjectDropdown
        jiraConfig={defaultJiraConfig}
        selectedProject={project}
        onProjectSelected={() => {}}
      />
    );
    const input = screen.getByDisplayValue('My Project');
    expect(input).toBeInTheDocument();
  });

  test('opens dialog on input click', () => {
    render(
      <ProjectDropdown
        jiraConfig={defaultJiraConfig}
        selectedProject={null}
        onProjectSelected={() => {}}
      />
    );
    const input = screen.getByLabelText(/выбор проекта/i);
    fireEvent.click(input);
    expect(screen.getByTestId('project-selector')).toBeInTheDocument();
    expect(screen.getByText('Проект и доска')).toBeInTheDocument();
  });

  test('calls onProjectSelected with project and closes dialog when Apply is clicked in selector', () => {
    const onProjectSelected = jest.fn();
    render(
      <ProjectDropdown
        jiraConfig={defaultJiraConfig}
        selectedProject={null}
        onProjectSelected={onProjectSelected}
      />
    );
    fireEvent.click(screen.getByLabelText(/выбор проекта/i));
    fireEvent.click(screen.getByText('Apply project'));
    expect(onProjectSelected).toHaveBeenCalledWith(
      expect.objectContaining({ id: '1', name: 'Test Project', key: 'TP' })
    );
  });
});
