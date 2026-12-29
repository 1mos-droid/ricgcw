import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ThemeProvider, createTheme } from '@mui/material';
import Members from './Members';
import { MemoryRouter } from 'react-router-dom';

// Mock AuthContext (required by sub-components like MemberDetailsDialog)
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Admin User', email: 'admin@example.com', role: 'admin' },
  }),
}));

// Mock WorkspaceContext
const mockShowConfirmation = vi.fn();
const mockShowNotification = vi.fn();

vi.mock('../context/WorkspaceContext', () => ({
  useWorkspace: () => ({
    filterData: (data) => data,
    showNotification: mockShowNotification,
    showConfirmation: mockShowConfirmation,
    userBranch: 'all',
    isBranchRestricted: false,
  }),
}));

// Mock firebase/firestore
let mockMembers = [
  { id: 'm1', memberId: 'M001', name: 'Kwame Mensah', email: 'kwame@example.com', phone: '1234567890', branch: 'Mallam', status: 'Active', createdAt: '2026-06-01T00:00:00Z', dob: '1990-01-01' },
  { id: 'm2', memberId: 'K002', name: 'Ama Osei', email: 'ama@example.com', phone: '0987654321', branch: 'Kokrobitey', status: 'Active', createdAt: '2026-06-02T00:00:00Z', dob: '1995-05-15' }
];

const mockDeleteDoc = vi.fn();

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, path) => ({ path })),
  getDocs: vi.fn((colRef) => {
    if (colRef.path === 'members') {
      return Promise.resolve({
        docs: mockMembers.map(item => ({
          id: item.id,
          data: () => item
        }))
      });
    }
    return Promise.resolve({ docs: [] });
  }),
  doc: vi.fn((db, path, id) => ({ path, id })),
  deleteDoc: vi.fn((docRef) => {
    mockDeleteDoc(docRef.id);
    return Promise.resolve();
  }),
  setDoc: vi.fn(() => Promise.resolve()),
  addDoc: vi.fn(() => Promise.resolve({ id: 'new-id' })),
  writeBatch: vi.fn(() => ({
    update: vi.fn(),
    commit: vi.fn(() => Promise.resolve())
  }))
}));

vi.mock('../firebase', () => ({
  db: {}
}));

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    text: vi.fn(),
    setFontSize: vi.fn(),
    save: vi.fn(),
  })),
}));

vi.mock('jspdf-autotable', () => ({
  default: vi.fn(),
}));

const mockSaveWorkbook = vi.fn();
vi.mock('../utils/brandedWorkbook', () => ({
  saveBrandedWorkbook: (...args) => mockSaveWorkbook(...args),
}));

vi.mock('react-qr-code', () => ({
  default: () => <div data-testid="qr-code" />
}));

describe('Members Page - directory, profile, selection and deletion', () => {
  const theme = createTheme();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    mockMembers = [
      { id: 'm1', memberId: 'M001', name: 'Kwame Mensah', email: 'kwame@example.com', phone: '1234567890', branch: 'Mallam', status: 'Active', createdAt: '2026-06-01T00:00:00Z', dob: '1990-01-01' },
      { id: 'm2', memberId: 'K002', name: 'Ama Osei', email: 'ama@example.com', phone: '0987654321', branch: 'Kokrobitey', status: 'Active', createdAt: '2026-06-02T00:00:00Z', dob: '1995-05-15' }
    ];
  });

  const renderPage = () => render(
    <ThemeProvider theme={theme}>
      <MemoryRouter><Members /></MemoryRouter>
    </ThemeProvider>
  );

  const rowOf = (name) => screen.getByText(name).closest('tr');

  it('shows every member in A–Z order without list pagination', async () => {
    mockMembers = Array.from({ length: 30 }, (_, index) => ({ id: `m${index}`, name: `Member ${String(30 - index).padStart(2, '0')}`, status: 'Active' }));
    renderPage();
    await screen.findByText('Member 01');
    expect(screen.getByText('Member 30')).toBeInTheDocument();
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(31);
    expect(rows[1]).toHaveTextContent('Member 01');
    expect(rows[30]).toHaveTextContent('Member 30');
    expect(screen.queryByRole('button', { name: /Show \d+ more/ })).not.toBeInTheDocument();
  }, 20000);

  it('keeps all members visible in grid mode, filters by search and remembers the choice', async () => {
    mockMembers = Array.from({ length: 26 }, (_, index) => ({ id: `m${index}`, name: `Member ${String(index + 1).padStart(2, '0')}`, branch: 'Mallam', status: 'Active' }));
    renderPage();
    await screen.findByText('Member 01');
    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
    expect(screen.getAllByRole('button', { name: /^View Member/ })).toHaveLength(26);
    expect(localStorage.setItem).toHaveBeenCalledWith('ricgcw.members.view', 'grid');
    fireEvent.change(screen.getByPlaceholderText('Search name, phone, email or ID'), { target: { value: 'Member 26' } });
    expect(screen.getAllByRole('button', { name: /^View Member/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'List view' }));
    expect(screen.getAllByRole('row')).toHaveLength(2);
  }, 20000);

  it('opens a profile and keeps selection independent in grid view', async () => {
    renderPage();
    await screen.findByText('Ama Osei');
    fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
    fireEvent.click(screen.getByLabelText('Select Ama Osei'));
    expect(screen.getByRole('button', { name: /Delete \(1\)/ })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View Ama Osei' }));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('Ama Osei'));
  }, 15000);

  it('renders the list view with CRM columns by default on desktop', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Phone' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Branch' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Status' })).toBeInTheDocument();
    expect(screen.getByText('2 total')).toBeInTheDocument();
  }, 15000);

  it('row click opens the member profile drawer with its tabs', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    fireEvent.click(screen.getByText('Kwame Mensah'));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Kwame Mensah');
    expect(dialog).toHaveTextContent('M001');
    ['Overview', 'Attendance', 'Milestones', 'Family', 'Notes'].forEach((name) => {
      expect(screen.getByRole('tab', { name })).toBeInTheDocument();
    });
  }, 15000);

  it('checking a checkbox toggles selection without opening the profile', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    fireEvent.click(rowOf('Kwame Mensah').querySelector('input[type="checkbox"]'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('1 selected')).toBeInTheDocument();
  }, 15000);

  it('selecting members shows the bulk Delete button and allows bulk deletion', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    fireEvent.click(rowOf('Kwame Mensah').querySelector('input[type="checkbox"]'));
    const deleteBtn = await screen.findByRole('button', { name: /Delete \(1\)/i });
    mockShowConfirmation.mockImplementationOnce(({ onConfirm }) => onConfirm());
    fireEvent.click(deleteBtn);
    expect(mockShowConfirmation).toHaveBeenCalled();
    await waitFor(() => expect(mockDeleteDoc).toHaveBeenCalledWith('m1'));
  }, 15000);

  it('row action menu allows View Details and Delete', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    const actionBtn = screen.getByRole('button', { name: 'Actions for Kwame Mensah' });
    fireEvent.click(actionBtn);
    fireEvent.click(await screen.findByText('View Details'));
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('M001'));
    expect(screen.getByRole('tab', { name: 'Overview' })).toBeInTheDocument();

    fireEvent.click(actionBtn);
    const deleteOption = await screen.findByText('Delete');
    mockShowConfirmation.mockImplementationOnce(({ onConfirm }) => onConfirm());
    fireEvent.click(deleteOption);
    expect(mockShowConfirmation).toHaveBeenCalled();
    await waitFor(() => expect(mockDeleteDoc).toHaveBeenCalledWith('m1'));
  }, 15000);

  it('labels legacy Visitor records neutrally and lets them be filtered without changing them', async () => {
    mockMembers = [
      ...mockMembers,
      { id: 'm3', memberId: 'M003', name: 'Old Visitor', branch: 'Mallam', status: 'active', membershipType: 'VISITOR' },
    ];
    renderPage();
    await screen.findByText('Old Visitor');
    expect(screen.getAllByText('Legacy visitor record')).toHaveLength(1);
    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Record type' }));
    fireEvent.click(await screen.findByRole('option', { name: /Legacy visitor records \(1\)/ }));
    await waitFor(() => expect(screen.queryByText('Kwame Mensah')).not.toBeInTheDocument());
    expect(screen.getByText('Old Visitor')).toBeInTheDocument();
    expect(mockDeleteDoc).not.toHaveBeenCalled();
  }, 15000);

  it('exports the directory to a branded Excel file', async () => {
    renderPage();
    await screen.findByText('Kwame Mensah');
    fireEvent.click(screen.getByRole('button', { name: 'Export' }));
    fireEvent.click(await screen.findByText('Export as Excel'));
    await waitFor(() => expect(mockShowNotification).toHaveBeenCalledWith('Member directory exported as Excel'));
    const [{ title, sheets }] = mockSaveWorkbook.mock.calls[0];
    expect(title).toBe('Member directory');
    expect(sheets[0].rows).toEqual(expect.arrayContaining([expect.objectContaining({ Name: 'Kwame Mensah' })]));
  }, 15000);
});
