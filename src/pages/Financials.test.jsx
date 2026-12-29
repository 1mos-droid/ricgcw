import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import Financials from './Financials';

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (roles) => roles.includes('admin') }),
}));

const showNotification = vi.fn();

const workspace = {
  filterData: (rows) => rows,
  showNotification,
  showConfirmation: vi.fn(),
  userBranch: 'Mallam',
  isBranchRestricted: false,
};
vi.mock('../context/WorkspaceContext', () => ({ useWorkspace: () => workspace }));

vi.mock('../firebase', () => ({ storage: {}, db: {} }));
vi.mock('firebase/storage', () => ({ ref: vi.fn(), uploadBytes: vi.fn(), getDownloadURL: vi.fn() }));
vi.mock('../components/FinancialChart', () => ({ default: () => <div data-testid="chart" /> }));

const now = new Date().toISOString();
const getTransactions = vi.fn();
vi.mock('../services/financialService', () => ({
  getTransactions: (...args) => getTransactions(...args),
  recordTransaction: vi.fn(),
  updateTransaction: vi.fn(),
  deleteTransaction: vi.fn(),
}));

const renderPage = (path = '/financials') => render(
  <MemoryRouter initialEntries={[path]}>
    <ThemeProvider theme={createTheme()}><Financials /></ThemeProvider>
  </MemoryRouter>,
);

describe('Financials page', () => {
  beforeEach(() => {
    getTransactions.mockResolvedValue({
      success: true,
      data: [
        { id: 't1', type: 'contribution', amount: 500, description: 'Sunday offering', category: 'Mallam', date: now },
        { id: 't2', type: 'expense', amount: 120, description: 'Generator fuel', category: 'Mallam', date: now },
        { id: 'b1', type: 'batch_deposit', amount: 300, description: 'December batch', entries: [{ amount: 300 }], signedUsers: ['treasurer@x.org'], date: now },
      ],
    });
  });

  it('renders KPIs, the ledger and the dual-custody queue', async () => {
    renderPage();
    expect(await screen.findAllByText('Sunday offering')).not.toHaveLength(0);
    expect(screen.getByText('Generator fuel')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Needs your signature' })).toBeInTheDocument();
    expect(screen.getByText('Needs second signature')).toBeInTheDocument();
    expect(screen.getByText('treasurer@x.org')).toBeInTheDocument();
    expect(screen.getByText('Awaiting signature')).toBeInTheDocument();
    expect(screen.getByText('GHC 380')).toBeInTheDocument();
  });

  it('counts only the current year and opens an earlier year from the period select', async () => {
    const year = new Date().getUTCFullYear();
    getTransactions.mockResolvedValue({
      success: true,
      data: [
        { id: 'new', type: 'contribution', amount: 90, description: 'This year gift', category: 'Mallam', date: `${year}-01-01` },
        { id: 'old', type: 'contribution', amount: 640, description: 'Last year gift', category: 'Mallam', date: `${year - 1}-12-31` },
      ],
    });
    renderPage();
    expect(await screen.findAllByText('This year gift')).not.toHaveLength(0);
    expect(screen.queryByText('Last year gift')).not.toBeInTheDocument();
    expect(screen.getAllByText('GHC 90').length).toBeGreaterThan(0);

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Period' }));
    fireEvent.click(within(screen.getByRole('listbox')).getByText(String(year - 1)));
    expect(await screen.findAllByText('Last year gift')).not.toHaveLength(0);
    expect(screen.queryByText('This year gift')).not.toBeInTheDocument();
    expect(screen.getAllByText('GHC 640').length).toBeGreaterThan(0);
  });

  it('does not measure a new January against last December', async () => {
    vi.useFakeTimers({ now: new Date('2027-01-02T10:00:00Z'), toFake: ['Date'] });
    try {
      getTransactions.mockResolvedValue({
        success: true,
        data: [{ id: 'dec', type: 'contribution', amount: 640, description: 'December gift', category: 'Mallam', date: '2026-12-20' }],
      });
      renderPage();
      expect(await screen.findAllByText('Nothing recorded in 2027 yet')).not.toHaveLength(0);
      expect(screen.queryByText('-100%')).not.toBeInTheDocument();
      expect(screen.queryByText('this month')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('opens the record dialog from ?action=new', async () => {
    renderPage('/financials?action=new');
    expect(await screen.findByRole('heading', { name: 'Record a transaction' })).toBeInTheDocument();
  });
});
