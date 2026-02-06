/**
 * Sidebar unit tests. ТЗ: .kiro/specs/sidebar-navigation (Properties 1, 4).
 * Проверка: две вкладки с иконками и подписями, выделение активной вкладки.
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Sidebar from './Sidebar';

const mockSetActiveTab = jest.fn();

jest.mock('../../contexts/GlobalSettingsContext', () => ({
  useGlobalSettings: () => ({
    activeTab: 'reports',
    setActiveTab: mockSetActiveTab,
  }),
}));

function renderSidebar(initialPath = '/reports') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Sidebar />
    </MemoryRouter>
  );
}

describe('Sidebar', () => {
  beforeEach(() => {
    mockSetActiveTab.mockClear();
  });

  test('renders app header with title Jira Metrics and logo', () => {
    renderSidebar();
    expect(screen.getByText('Jira Metrics')).toBeInTheDocument();
    expect(document.querySelector('.sidebar-logo')).toBeInTheDocument();
  });

  test('renders both nav items with labels', () => {
    renderSidebar();
    expect(screen.getByRole('button', { name: /отчеты/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /настройки/i })).toBeInTheDocument();
  });

  test('reports tab has Assessment icon (aria-hidden)', () => {
    renderSidebar();
    const reportsBtn = screen.getByRole('button', { name: /отчеты/i });
    const icon = reportsBtn.querySelector('.sidebar-nav-icon');
    expect(icon).toBeInTheDocument();
  });

  test('settings tab has Settings icon', () => {
    renderSidebar();
    const settingsBtn = screen.getByRole('button', { name: /настройки/i });
    const icon = settingsBtn.querySelector('.sidebar-nav-icon');
    expect(icon).toBeInTheDocument();
  });

  test('active tab has active class when path is /reports', () => {
    renderSidebar('/reports');
    const reportsBtn = screen.getByRole('button', { name: /отчеты/i });
    expect(reportsBtn).toHaveClass('active');
  });

  test('active tab has active class when path is /settings', () => {
    renderSidebar('/settings');
    const settingsBtn = screen.getByRole('button', { name: /настройки/i });
    expect(settingsBtn).toHaveClass('active');
  });

  test('clicking Reports calls setActiveTab', () => {
    renderSidebar('/settings');
    fireEvent.click(screen.getByRole('button', { name: /отчеты/i }));
    expect(mockSetActiveTab).toHaveBeenCalledWith('reports');
  });

  test('clicking Settings calls setActiveTab', () => {
    renderSidebar('/reports');
    fireEvent.click(screen.getByRole('button', { name: /настройки/i }));
    expect(mockSetActiveTab).toHaveBeenCalledWith('settings');
  });
});
