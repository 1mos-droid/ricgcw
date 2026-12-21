import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TopAppBar from './TopAppBar';
import { ThemeProvider, createTheme } from '@mui/material';
import { MemoryRouter } from 'react-router-dom';

// Mock contexts
vi.mock('../../context/WorkspaceContext', () => ({
  useWorkspace: () => ({
    workspace: 'main',
    currentDepartment: 'Sanctuary',
    userBranch: 'all',
    userRole: 'admin',
    mimicData: null,
    startMimicking: vi.fn(),
    stopMimicking: vi.fn(),
  }),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Test User', email: 'test@example.com', role: 'admin', branch: 'all' },
  }),
}));

const mockToggleColorMode = vi.fn();
vi.mock('../../theme', () => ({
  useColorMode: () => ({
    mode: 'light',
    toggleColorMode: mockToggleColorMode,
  }),
}));

describe('TopAppBar Upgrades', () => {
  const theme = createTheme();

  const renderTopAppBar = (props = {}) => {
    return render(
      <MemoryRouter>
        <ThemeProvider theme={theme}>
          <TopAppBar
            open={true}
            isMobile={false}
            workspace="main"
            currentDepartment="Sanctuary"
            user={{ name: 'Test User', email: 'test@example.com', role: 'admin', branch: 'all' }}
            onProfileClick={vi.fn()}
            {...props}
          />
        </ThemeProvider>
      </MemoryRouter>
    );
  };

  it('renders the workspace breadcrumb', () => {
    renderTopAppBar();
    expect(screen.getByText('Main Sanctuary')).toBeInTheDocument();
  });

  it('does not render decorative status chips', () => {
    renderTopAppBar();
    expect(screen.queryByText(/Church workspace|System/i)).not.toBeInTheDocument();
  });

  it('renders campus switcher dropdown and handles change', () => {
    renderTopAppBar();
    
    // Check if campus switcher button exists
    const switcher = screen.getByLabelText(/Select Campus/i);
    expect(switcher).toBeInTheDocument();

    // Click to open selection
    fireEvent.mouseDown(switcher);
    
    // Check for campus names in dropdown options
    expect(screen.getByText('Kokrobitey')).toBeInTheDocument();
    expect(screen.getByText('Mallam')).toBeInTheDocument();
    expect(screen.getByText('Langma')).toBeInTheDocument();
  });

  it('renders search icon button on mobile screen', () => {
    renderTopAppBar({ isMobile: true });
    const searchButton = screen.getByRole('button', { name: /open search/i });
    expect(searchButton).toBeInTheDocument();
  });

  it('moves secondary controls into an overflow menu on mobile', () => {
    renderTopAppBar({ isMobile: true });
    expect(screen.queryByRole('button', { name: /toggle theme mode/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open account menu' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More header actions' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Toggle theme mode' }));
    expect(mockToggleColorMode).toHaveBeenCalled();
  });

  it('keeps the mobile header a single row with the campus switch in the overflow menu', () => {
    const { container } = renderTopAppBar({ isMobile: true });
    expect(container.querySelector('.mobile-header-campus')).toBeNull();
    expect(screen.queryByLabelText('Select Campus')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'More header actions' }));
    expect(screen.getByRole('menuitemradio', { name: 'Campus Mallam' })).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Campus All campuses' })).toHaveAttribute('aria-checked', 'true');
  });

  it('does not render search icon button on desktop screen', () => {
    renderTopAppBar({ isMobile: false });
    const searchButton = screen.queryByRole('button', { name: /open search/i });
    expect(searchButton).not.toBeInTheDocument();
  });

  it('does not render system health text on mobile screen', () => {
    renderTopAppBar({ isMobile: true });
    expect(screen.queryByText(/Church workspace/i)).not.toBeInTheDocument();
  });

  it('opens search command palette from the sidebar search event', () => {
    renderTopAppBar();
    fireEvent(window, new CustomEvent('ricgcw:open-search'));
    expect(screen.getByPlaceholderText(/Type a command or search.../i)).toBeInTheDocument();
  });

  it('opens search command palette on Cmd+K keyboard shortcut', () => {
    renderTopAppBar();
    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    expect(screen.getByPlaceholderText(/Type a command or search.../i)).toBeInTheDocument();
  });

  it('renders theme mode icon button and handles click to toggle', () => {
    renderTopAppBar();
    const toggleButton = screen.getByRole('button', { name: /toggle theme mode/i });
    expect(toggleButton).toBeInTheDocument();

    fireEvent.click(toggleButton);
    expect(mockToggleColorMode).toHaveBeenCalled();
  });
});
