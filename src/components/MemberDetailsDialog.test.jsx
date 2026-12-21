import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import MemberDetailsDialog from './MemberDetailsDialog';
import { ThemeProvider, createTheme } from '@mui/material';

// Mock contexts
vi.mock('../context/WorkspaceContext', () => ({
  useWorkspace: () => ({
    showNotification: vi.fn(),
  }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Admin User', email: 'admin@example.com', role: 'admin' },
  }),
}));

describe('MemberDetailsDialog Multi-Tab Profile View', () => {
  const theme = createTheme();

  const mockMember = {
    id: '123',
    name: 'Brother Kwesi',
    email: 'kwesi@example.com',
    phone: '0241112222',
    address: '123 Accra St',
    dob: '1995-05-15',
    status: 'active',
    branch: 'Mallam',
    department: 'Youth',
    baptismDate: '2020-04-12',
    salvationStory: 'Accepted Christ during Easter convention.',
    customFields: { tShirtSize: 'L', preferredService: 'First Service' },
    timeline: [
      { date: '2024-03-01', event: 'Joined Church' },
      { date: '2024-05-10', event: 'Assigned to Youth Group' }
    ],
    completedClasses: ['New Members Class', 'Baptismal Class'],
    volunteerRoles: ['Youth Usher'],
    spiritualGifts: ['Exhortation', 'Giving'],
    family: {
      unitId: 'fam-777',
      primaryContact: 'Brother Kwesi',
      spouse: 'Sister Efua',
      children: ['Kojo Kwesi'],
      emergencyPickups: ['Sister Efua', 'Grandma Mercy']
    }
  };

  const renderDialog = (props = {}) => {
    return render(
      <ThemeProvider theme={theme}>
        <MemberDetailsDialog
          open={true}
          onClose={vi.fn()}
          member={mockMember}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          directory={[]}
          {...props}
        />
      </ThemeProvider>
    );
  };

  it('opens on the Overview tab and keeps the salvation story under Notes', () => {
    renderDialog();
    expect(screen.getByRole('heading', { name: 'Brother Kwesi' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Overview', selected: true })).toBeInTheDocument();
    expect(screen.getByText('0241112222')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    expect(screen.getByText('Salvation story')).toBeInTheDocument();
    expect(screen.getByText(/Accepted Christ during Easter convention/i)).toBeInTheDocument();
    expect(screen.getByText('preferredService')).toBeInTheDocument();
  }, 15000);

  it('edits the profile and saves the form through onEdit', () => {
    const onEdit = vi.fn();
    renderDialog({ onEdit });
    fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
    const name = screen.getByRole('textbox', { name: /Full name/ });
    fireEvent.change(name, { target: { value: 'Brother Kwesi Mensah' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onEdit).toHaveBeenCalledWith('123', expect.objectContaining({ name: 'Brother Kwesi Mensah', branch: 'Mallam' }));
  });

  it('shows a neutral chip on legacy visitor records', () => {
    renderDialog({ member: { ...mockMember, membershipType: 'visitor' } });
    expect(screen.getByText('Legacy visitor record')).toBeInTheDocument();
  });

  it('removes a member from the actions menu', () => {
    const onDelete = vi.fn();
    renderDialog({ onDelete });
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    fireEvent.click(screen.getByText('Remove member'));
    expect(onDelete).toHaveBeenCalledWith('123');
  });

  it('renders Milestones tab and displays the journey audit trail', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('tab', { name: 'Milestones' }));

    expect(screen.getByText('Joined Church')).toBeInTheDocument();
    expect(screen.getByText('Assigned to Youth Group')).toBeInTheDocument();
  });

  it('renders the journey timeline with Firestore Timestamp format date safely', () => {
    const timestampMember = {
      ...mockMember,
      timeline: [
        { date: { toDate: () => new Date('2024-03-01T12:00:00Z') }, event: 'Joined Church via Timestamp' }
      ]
    };
    render(
      <ThemeProvider theme={theme}>
        <MemberDetailsDialog
          open={true}
          onClose={vi.fn()}
          member={timestampMember}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
          directory={[]}
        />
      </ThemeProvider>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Milestones' }));

    expect(screen.getByText('Joined Church via Timestamp')).toBeInTheDocument();
    expect(screen.getByText('March 01, 2024')).toBeInTheDocument();
  });

  it('renders Milestones tab with completed classes and gifts', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('tab', { name: 'Milestones' }));

    expect(screen.getByText('New Members Class')).toBeInTheDocument();
    expect(screen.getByText('Exhortation')).toBeInTheDocument();
    expect(screen.getByText('Youth Usher')).toBeInTheDocument();
  });

  it('renders Family Tab and displays household relationships', () => {
    renderDialog();
    fireEvent.click(screen.getByRole('tab', { name: 'Family' }));

    expect(screen.getAllByText('Sister Efua').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Kojo Kwesi')).toBeInTheDocument();
    expect(screen.getByText(/Emergency Pick-up/i)).toBeInTheDocument();
  });
});
