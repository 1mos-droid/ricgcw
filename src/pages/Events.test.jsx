import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { MemoryRouter } from 'react-router-dom';
import Events from './Events';

const auth = { role: 'admin' };
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ hasRole: (roles) => roles.includes(auth.role) }),
}));

const workspace = {
  filterData: (rows) => rows,
  showNotification: vi.fn(),
  showConfirmation: vi.fn(),
  userBranch: 'Mallam',
  isBranchRestricted: false,
};
vi.mock('../context/WorkspaceContext', () => ({ useWorkspace: () => workspace }));

vi.mock('../firebase', () => ({ db: {} }));
vi.mock('../utils/huggingFaceApi', () => ({ uploadToHuggingFace: vi.fn() }));

const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
const past = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
const docs = [
  { id: 'e1', data: () => ({ name: 'Harvest thanksgiving', date: future.toISOString(), time: '09:00', location: 'Main Auditorium', category: 'Service', volunteerSlots: [{ role: 'Usher', assignedName: 'Kofi' }, { role: 'AV' }] }) },
  { id: 'e2', data: () => ({ name: 'Old rehearsal', date: past.toISOString(), time: '09:00' }) },
];

vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDocs: vi.fn(() => Promise.resolve({ docs })),
  addDoc: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
}));

const renderPage = (path = '/events') => render(
  <MemoryRouter initialEntries={[path]}>
    <ThemeProvider theme={createTheme()}><Events /></ThemeProvider>
  </MemoryRouter>,
);

describe('Events page', () => {
  it('shows the next event, hides past ones and switches to the agenda', async () => {
    auth.role = 'admin';
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Harvest thanksgiving' })).toBeInTheDocument();
    expect(screen.queryByText('Old rehearsal')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Agenda view' }));
    expect(screen.getAllByText('Harvest thanksgiving').length).toBeGreaterThan(1);
    expect(screen.getByText(/roles filled/)).toBeInTheDocument();
  });

  it('opens the new event dialog from ?action=new for staff', async () => {
    auth.role = 'admin';
    renderPage('/events?action=new');
    expect(await screen.findByRole('heading', { name: 'New event' })).toBeInTheDocument();
  });

  it('ignores ?action=new and hides editing for members', async () => {
    auth.role = 'member';
    renderPage('/events?action=new');
    expect(await screen.findByRole('heading', { name: 'Harvest thanksgiving' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'New event' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'New event' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
  });
});
