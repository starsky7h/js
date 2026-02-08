/**
 * CredentialsDisplay unit tests. ТЗ: .kiro/specs/sidebar-navigation (Property 10).
 * Проверка: чувствительные данные (токен/пароль) не отображаются в открытом виде в DOM.
 * Edit/Настроить вызывают onOpenForm (модалка), не навигацию на /setup.
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import CredentialsDisplay from './CredentialsDisplay';

describe('CredentialsDisplay', () => {
  test('renders "not configured" when settings is null', () => {
    render(<CredentialsDisplay settings={null} />);
    expect(screen.getByText(/подключение к jira не настроено/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /настроить/i })).toBeInTheDocument();
  });

  test('displays URL and username for cloud', () => {
    const settings = {
      jira_url: 'https://example.atlassian.net',
      jira_type: 'cloud',
      email: 'user@example.com',
      token: 'secret-token-12345',
    };
    render(<CredentialsDisplay settings={settings} />);
    expect(screen.getByTestId('credentials-url')).toHaveTextContent('https://example.atlassian.net');
    expect(screen.getByTestId('credentials-username')).toHaveTextContent('user@example.com');
  });

  test('does not display raw token in DOM (masked)', () => {
    const settings = {
      jira_url: 'https://example.atlassian.net',
      jira_type: 'cloud',
      email: 'user@example.com',
      token: 'secret-token-12345',
    };
    render(<CredentialsDisplay settings={settings} />);
    const secretEl = screen.getByTestId('credentials-secret-masked');
    expect(secretEl).toBeInTheDocument();
    expect(secretEl.textContent).not.toBe('secret-token-12345');
    expect(secretEl.textContent.length).toBeLessThanOrEqual(20);
  });

  test('displays masked password for server type', () => {
    const settings = {
      jira_url: 'https://jira.company.com',
      jira_type: 'server',
      username: 'jira_user',
      password: 'myPassword99',
    };
    render(<CredentialsDisplay settings={settings} />);
    expect(screen.getByTestId('credentials-username')).toHaveTextContent('jira_user');
    const secretEl = screen.getByTestId('credentials-secret-masked');
    expect(secretEl.textContent).not.toBe('myPassword99');
  });

  test('Edit button calls onOpenForm when clicked', () => {
    const onOpenForm = jest.fn();
    const settings = {
      jira_url: 'https://example.com',
      jira_type: 'cloud',
      email: 'u@e.com',
      token: 'x',
    };
    render(<CredentialsDisplay settings={settings} onOpenForm={onOpenForm} />);
    const editBtn = screen.getByRole('button', { name: /редактировать/i });
    fireEvent.click(editBtn);
    expect(onOpenForm).toHaveBeenCalledTimes(1);
  });

  test('Настроить button calls onOpenForm when settings is null', () => {
    const onOpenForm = jest.fn();
    render(<CredentialsDisplay settings={null} onOpenForm={onOpenForm} />);
    const setupBtn = screen.getByRole('button', { name: /настроить/i });
    fireEvent.click(setupBtn);
    expect(onOpenForm).toHaveBeenCalledTimes(1);
  });
});
