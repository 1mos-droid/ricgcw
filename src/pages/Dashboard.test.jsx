import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material';
import Dashboard from './Dashboard';

// Mock contexts with mutable values to switch role in tests
let currentRole = 'admin';
let currentUser = { name: 'Admin User', email: 'admin@example.com', role: 'admin', branch: 'all' };

vi.mock('../context/WorkspaceContext', () => ({
  useWorkspace: () => ({
    workspace: 'main',
    filterData: (data) => data,
    showNotification: vi.fn(),
    userRole: currentRole,
  })
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: currentUser
  })
}));

// Mock firebase/firestore
const mockMembers = [
  { id: 'm1', name: 'Kwame Mensah', email: 'kwame@example.com', role: 'member', dob: '1990-01-01', createdAt: '2026-01-01', branch: 'Mallam' },
  { id: 'm2', name: 'Ama Osei', email: 'ama@example.com', role: 'member', dob: '1985-05-05', createdAt: '2026-01-02', branch: 'Kokrobitey' }
];

const mockTransactions = [
  { id: 't1', amount: 500, type: 'contribution', category: 'Tithe', date: '2026-05-01T12:00:00Z', memberId: 'm1', branch: 'Mallam' },
  { id: 't2', amount: 1500, type: 'contribution', category: 'Offering', date: '2026-05-02T12:00:00Z', memberId: 'm2', branch: 'Kokrobitey' },
  { id: 't3', amount: 200, type: 'expense', category: 'Logistics', date: '2026-05-03T12:00:00Z', branch: 'Mallam' }
];

const mockEvents = [
  { id: 'e1', name: 'Youth Summit', date: '2026-06-10T00:00:00Z', time: '10:00', location: 'Main Auditorium', branch: 'Mallam' }
];

// A record for this week's service Sunday, carrying anonymous visitor counts.
const serviceSunday = new Date();
serviceSunday.setDate(serviceSunday.getDate() - serviceSunday.getDay());
const sundayKey = `${serviceSunday.getFullYear()}-${String(serviceSunday.getMonth() + 1).padStart(2, '0')}-${String(serviceSunday.getDate()).padStart(2, '0')}`;

const mockAttendance = [
  { id: '2026-05-24_Mallam', date: '2026-05-24T12:00:00Z', branch: 'Mallam', attendees: [{ id: 'm1' }] },
  { id: `${sundayKey}_Mallam`, date: `${sundayKey}T12:00:00.000Z`, branch: 'Mallam', attendees: [{ id: 'm1' }, { id: 'm2' }], visitors: { firstTime: 2, returning: 1 } }
];

vi.mock('firebase/firestore', () => {
  return {
    collection: vi.fn((db, path) => ({ path })),
    query: vi.fn((colRef) => colRef),
    where: vi.fn(),
    getDocs: vi.fn((colRef) => {
      let data = [];
      if (colRef.path === 'members') data = mockMembers;
      else if (colRef.path === 'transactions') data = mockTransactions;
      else if (colRef.path === 'events') data = mockEvents;
      else if (colRef.path === 'attendance') data = mockAttendance;
      const docs = data.map(item => ({
        id: item.id,
        data: () => item
      }));
      return Promise.resolve({
        docs,
        forEach: (callback) => docs.forEach(callback)
      });
    }),
    addDoc: vi.fn(() => Promise.resolve({ id: 'new-id' })),
    doc: vi.fn((db, path, id) => ({ path, id })),
    writeBatch: vi.fn(() => ({
      update: vi.fn(),
      commit: vi.fn(() => Promise.resolve())
    }))
  };
});

vi.mock('../firebase', () => ({
  db: {}
}));

// Mock Recharts to avoid rendering sizing issue
vi.mock('recharts', () => {
  return {
    ResponsiveContainer: ({ children }) => <div className="responsive-container">{children}</div>,
    AreaChart: ({ children }) => <div className="area-chart">{children}</div>,
    ComposedChart: ({ children }) => <div className="composed-chart">{children}</div>,
    Line: () => <div className="line" />,
    Area: () => <div className="area" />,
    CartesianGrid: () => <div className="cartesian-grid" />,
    XAxis: () => <div className="x-axis" />,
    YAxis: () => <div className="y-axis" />,
    Tooltip: () => <div className="tooltip" />,
    PieChart: ({ children }) => <div className="pie-chart">{children}</div>,
    Pie: ({ children }) => <div className="pie">{children}</div>,
    Cell: () => <div className="cell" />,
    Legend: () => <div className="legend" />,
    BarChart: ({ children }) => <div className="bar-chart">{children}</div>,
    Bar: () => <div className="bar" />
  };
});

describe('Dashboard Component TDD Checks', () => {
  const theme = createTheme();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('renders the member home for a member role', async () => {
    currentRole = 'member';
    currentUser = { name: 'Kwame Mensah', email: 'kwame@example.com', role: 'member' };

    render(
      <MemoryRouter>
        <ThemeProvider theme={theme}>
          <Dashboard />
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/My giving history/i)).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { level: 1, name: /Good (morning|afternoon|evening), Kwame/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Prayer request' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Give online/i }).length).toBeGreaterThan(0);
    // Staff-only widgets never render for members
    expect(screen.queryByText(/Needs attention/i)).not.toBeInTheDocument();
  }, 15000);

  it('renders the staff bento for an admin role', async () => {
    currentRole = 'admin';
    currentUser = { name: 'Admin User', email: 'admin@example.com', role: 'admin' };

    render(
      <MemoryRouter>
        <ThemeProvider theme={theme}>
          <Dashboard />
        </ThemeProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Giving this month')).toBeInTheDocument();
    });

    expect(screen.getByRole('heading', { level: 1, name: /Good (morning|afternoon|evening), Admin/i })).toBeInTheDocument();

    // KPI cards
    expect(screen.getByText('Giving this month')).toBeInTheDocument();
    expect(screen.getByText('Expenses this month')).toBeInTheDocument();

    // Quick actions
    ['Check in', 'Add member', 'Record giving', 'New event'].forEach((label) => {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    });

    // This Sunday strip shows visitors as anonymous counts only
    // KPI labels render while data is still loading, so wait for the strip's
    // figures themselves rather than assuming they arrived with the labels.
    const sunday = screen.getByRole('region', { name: 'This Sunday' });
    expect(sunday).toHaveTextContent('Visitors');
    await waitFor(() => expect(sunday).toHaveTextContent('2 first time · 1 returning'));

    // Bento widgets, all on one screen (no tabs)
    expect(screen.getByText('Attendance trend')).toBeInTheDocument();
    expect(screen.getByText('Upcoming events')).toBeInTheDocument();
    expect(screen.getByText('Birthdays this week')).toBeInTheDocument();
    expect(screen.getByText('Recent activity')).toBeInTheDocument();
    expect(screen.getByText('Needs attention')).toBeInTheDocument();
    expect(screen.getByText(/Child safety check-ins/i)).toBeInTheDocument();
    expect(screen.getByText('Deposit audit')).toBeInTheDocument();
    expect(screen.getByText('Volunteer roster')).toBeInTheDocument();
    expect(screen.getByText('Campuses')).toBeInTheDocument();

    // Campus card switches between members and giving
    fireEvent.click(screen.getByRole('button', { name: 'Giving' }));
    expect(screen.getByText(/^Giving by branch in \d{4}$/)).toBeInTheDocument();
  }, 15000);
});
