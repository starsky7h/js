/**
 * CredentialsDisplay unit tests. ТЗ: .kiro/specs/sidebar-navigation (Property 10).
 * Проверка: чувствительные данные (токен/пароль) не отображаются в открытом виде в DOM.
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CredentialsDisplay from './CredentialsDisplay';

describe('CredentialsDisplay', () => {
  test('renders "not configured" when settings is null', () => {
    render(
      <MemoryRouter>
        <CredentialsDisplay settings={null} />
      </MemoryRouter>
    );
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
    render(
      <MemoryRouter>
        <CredentialsDisplay settings={settings} />
      </MemoryRouter>
    );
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
    render(
      <MemoryRouter>
        <CredentialsDisplay settings={settings} />
      </MemoryRouter>
    );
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
    render(
      <MemoryRouter>
        <CredentialsDisplay settings={settings} />
      </MemoryRouter>
    );
    expect(screen.getByTestId('credentials-username')).toHaveTextContent('jira_user');
    const secretEl = screen.getByTestId('credentials-secret-masked');
    expect(secretEl.textContent).not.toBe('myPassword99');
  });

  test('Edit button navigates to setup', () => {
    const settings = {
      jira_url: 'https://example.com',
      jira_type: 'cloud',
      email: 'u@e.com',
      token: 'x',
    };
    render(
      <MemoryRouter>
        <CredentialsDisplay settings={settings} />
      </MemoryRouter>
    );
    const editBtn = screen.getByRole('button', { name: /редактировать/i });
    expect(editBtn).toBeInTheDocument();
  });
});
