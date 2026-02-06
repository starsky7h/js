/**
 * Unit tests for AppAlert component.
 * Requirements: Filled variant, title, description, label, onClose.
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import AppAlert from './AppAlert';

describe('AppAlert', () => {
  test('renders with title and description', () => {
    render(
      <AppAlert
        severity="error"
        title="Заголовок"
        description="Описание ошибки"
      />
    );
    expect(screen.getByText('Заголовок')).toBeInTheDocument();
    expect(screen.getByText('Описание ошибки')).toBeInTheDocument();
  });

  test('renders with label when provided', () => {
    render(
      <AppAlert
        severity="error"
        title="Title"
        description="Desc"
        label="LABEL"
      />
    );
    expect(screen.getByText('LABEL')).toBeInTheDocument();
  });

  test('renders different severities', () => {
    const { rerender } = render(
      <AppAlert severity="error" title="Error" description="Err" />
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <AppAlert severity="success" title="Success" description="Ok" />
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <AppAlert severity="warning" title="Warning" description="Warn" />
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <AppAlert severity="info" title="Info" description="Info" />
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  test('calls onClose when close button clicked', () => {
    const onClose = jest.fn();
    render(
      <AppAlert
        severity="error"
        title="Title"
        description="Desc"
        onClose={onClose}
      />
    );
    const closeButton = screen.getByRole('button');
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('does not show close button when onClose not provided', () => {
    render(
      <AppAlert
        severity="error"
        title="Title"
        description="Desc"
      />
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
