/**
 * SettingsSection unit tests.
 * Проверка: при клике «Редактировать» открывается диалог с формой подключения к JIRA.
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import SettingsSection from './SettingsSection';

jest.mock('../services/apiClient', () => ({
  getSettings: jest.fn(),
  createSettings: jest.fn(),
}));

import apiClient from '../services/apiClient';

describe('SettingsSection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('opens dialog with Jira form when Edit is clicked', async () => {
    apiClient.getSettings.mockResolvedValue({
      jira_url: 'https://example.atlassian.net',
      jira_type: 'cloud',
      email: 'user@example.com',
      token: 'masked',
    });

    render(<SettingsSection />);

    await screen.findByText(/подключение к jira/i);
    const editBtn = screen.getByRole('button', { name: /редактировать/i });
    fireEvent.click(editBtn);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/подключение к jira/i)).toBeInTheDocument();
    expect(screen.getByText(/JIRA Type/i)).toBeInTheDocument();
  });
});
