import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ThemeProvider, createTheme } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';
import UserManagement from './UserManagement';

const mockUpdateDoc = vi.fn(() => Promise.resolve());
const mockNotify = vi.fn();
let mockUsers = [];

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { role: 'branch_admin', email: 'b@example.com' } }) }));
vi.mock('../context/WorkspaceContext', () => ({ useWorkspace: () => ({ showNotification: mockNotify, showConfirmation: vi.fn() }) }));
vi.mock('../firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, path) => ({ path })),
  doc: vi.fn((db, path, id) => ({ path, id })),
  getDocs: vi.fn(() => Promise.resolve({ docs: mockUsers.map((u) => ({ id: u.id, data: () => u })) })),
  updateDoc: (...args) => mockUpdateDoc(...args),
  deleteDoc: vi.fn(() => Promise.resolve()),
  setDoc: vi.fn(() => Promise.resolve()),
}));

const renderPage = () => render(
  <ThemeProvider theme={createTheme()}><MemoryRouter><UserManagement /></MemoryRouter></ThemeProvider>
);

describe('UserManagement', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUsers = [
      { id: 'new@example.com', name: 'New Pastor', email: 'new@example.com', role: 'guest', status: 'Pending', requestedRole: 'admin', requestedBranch: 'Mallam' },
      { id: 'staff@example.com', name: 'Existing Staff', email: 'staff@example.com', role: 'branch_admin', status: 'Active', firebaseUid: 'u1', branch: 'Mallam' },
    ];
  });

  it('surfaces pending accounts first and approves them (admin request downgraded for a branch admin)', async () => {
    renderPage();
    await screen.findByText(/Awaiting approval · 1/);
    expect(screen.getByText(/so approving gives branch admin/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Approve as branch admin/ }));
    await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalled());
    expect(mockUpdateDoc.mock.calls[0][1]).toEqual({ role: 'branch_admin', status: 'Active', branch: 'Mallam' });
  });

  it('rejects a pending account by leaving it as a viewer', async () => {
    renderPage();
    await screen.findByText(/Awaiting approval · 1/);
    fireEvent.click(screen.getByRole('button', { name: 'Reject' }));
    await waitFor(() => expect(mockUpdateDoc).toHaveBeenCalled());
    expect(mockUpdateDoc.mock.calls[0][1]).toMatchObject({ role: 'guest', status: 'Active' });
  });

  it('lists other accounts with role chips and a permissions summary', async () => {
    renderPage();
    await screen.findByText('Existing Staff');
    expect(screen.getAllByText('Branch admin').length).toBeGreaterThan(0);
    expect(screen.getByText('What each role can do')).toBeInTheDocument();
  });
});
