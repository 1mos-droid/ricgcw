import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import YearInReview from './YearInReview';
import RecapBanner from '../components/yearReview/RecapBanner';

const workspace = { showNotification: vi.fn(), isBranchRestricted: false, userBranch: 'all' };
vi.mock('../context/WorkspaceContext', () => ({ useWorkspace: () => workspace }));
vi.mock('../firebase', () => ({ db: {} }));
vi.mock('../components/FinancialChart', () => ({ default: () => <div data-testid="chart" /> }));

const sources = {
  members: [{ id: 'ama', name: 'Ama Mensah', branch: 'Mallam', createdAt: '2026-02-01' }, { id: 'esi', name: 'Esi Owusu', branch: 'Langma', createdAt: '2025-02-01' }],
  transactions: [{ id: 't', type: 'contribution', amount: 1250, category: 'Mallam', date: '2026-03-01' }],
  attendance: [
    { id: '2026-03-01_Mallam', branch: 'Mallam', date: '2026-03-01T12:00:00Z', attendees: [{ id: 'ama' }] },
    { id: '2026-03-08_Mallam', branch: 'Mallam', date: '2026-03-08T12:00:00Z', attendees: [{ id: 'ama' }], visitors: { firstTime: 2, returning: 0 } },
    { id: '2026-03-08_Langma', branch: 'Langma', date: '2026-03-08T12:00:00Z', attendees: [{ id: 'esi' }] },
  ],
  events: [],
};
vi.mock('../components/reports/useReportSources', () => ({ default: () => ({ sources, loading: false }) }));

const renderPage = (path) => render(
  <MemoryRouter initialEntries={[path]}>
    <ThemeProvider theme={createTheme()}><YearInReview /></ThemeProvider>
  </MemoryRouter>,
);

describe('Year in review page', () => {
  beforeEach(() => { Object.assign(workspace, { isBranchRestricted: false, userBranch: 'all' }); });

  it('keeps the results of the chosen year on the page', () => {
    renderPage('/year-in-review?year=2026');
    expect(screen.getByRole('heading', { name: '2026 in review' })).toBeInTheDocument();
    expect(screen.getAllByText('Ama Mensah').length).toBeGreaterThan(1);
    expect(screen.getByText('2 of 2 service days, Mallam')).toBeInTheDocument();
    expect(screen.getAllByText('Sunday 8 March').length).toBeGreaterThan(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('plays the story by tap and arrow keys and closes back to the page', async () => {
    renderPage('/year-in-review?year=2026&play=1');
    const story = screen.getByRole('dialog', { name: '2026 in review' });
    expect(screen.getByRole('button', { name: 'Previous card' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next card' }));
    expect(screen.getByRole('heading', { name: /GHC 1,250/ })).toBeInTheDocument();
    for (let i = 0; i < 12; i += 1) fireEvent.keyDown(story, { key: 'ArrowRight' });
    expect(screen.getByRole('button', { name: 'Save as image' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next card' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Close recap' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows a branch leader only their own branch', () => {
    Object.assign(workspace, { isBranchRestricted: true, userBranch: 'Langma' });
    renderPage('/year-in-review?year=2026');
    expect(screen.getAllByText('Esi Owusu').length).toBeGreaterThan(0);
    expect(screen.queryByText('Ama Mensah')).not.toBeInTheDocument();
    expect(screen.queryByText('Mallam')).not.toBeInTheDocument();
  });

  it('points to an earlier year when the chosen one is empty', () => {
    renderPage('/year-in-review?year=2030');
    expect(screen.getByText('Nothing recorded in 2030')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play recap' })).toBeDisabled();
  });
});

describe('RecapBanner', () => {
  afterEach(() => { vi.useRealTimers(); });
  const at = (iso) => {
    vi.useFakeTimers({ now: new Date(iso) });
    return render(<MemoryRouter><RecapBanner /></MemoryRouter>);
  };

  it('invites leaders in January to the year just finished', () => {
    at('2027-01-01T08:00:00Z');
    expect(screen.getByRole('link')).toHaveAttribute('href', '/year-in-review?year=2026&play=1');
    expect(screen.getByText('2026 in review is ready')).toBeInTheDocument();
  });

  it('stays away outside the season', () => {
    at('2027-06-01T08:00:00Z');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
