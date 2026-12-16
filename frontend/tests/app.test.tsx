import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { I18nextProvider } from 'react-i18next';
import i18n from '../src/i18n';
import { SettingsProvider } from '../src/context/SettingsContext';
import { HomePage } from '../src/pages/public/HomePage';
import { StatusBadge } from '../src/components/common/StatusBadge';
import { availableComplaintActions } from '../src/utils/workflow';

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <SettingsProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </SettingsProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
}

describe('CampusOne AI Light Edition UI & Workflow', () => {
  it('renders light-themed homepage hero and SVG fallback when WebGL is unavailable', () => {
    renderWithProviders(<HomePage />);
    expect(screen.getByRole('heading', { level: 1, name: /Your Campus\./i })).toBeInTheDocument();
    expect(screen.getByText(/Report problems, track resolutions/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Conceptual smart campus/i })).toBeInTheDocument();
  });

  it('defaults SettingsProvider to light theme', () => {
    window.localStorage.clear();
    renderWithProviders(<StatusBadge status="AWAITING_VERIFICATION" />);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByText(/AWAITING VERIFICATION/i)).toBeInTheDocument();
  });

  it('enforces role-based complaint workflow transitions', () => {
    expect(availableComplaintActions('IN_PROGRESS', 'DEPARTMENT_STAFF', false)).toContain('AWAITING_VERIFICATION');
    expect(availableComplaintActions('RESOLVED', 'STUDENT', true)).toEqual(['CLOSED', 'REOPENED']);
    expect(availableComplaintActions('SUBMITTED', 'STUDENT', true)).toEqual([]);
  });
});
