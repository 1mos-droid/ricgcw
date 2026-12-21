import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import SidebarNav from './SidebarNav';
import { ThemeProvider, createTheme } from '@mui/material';

describe('SidebarNav Collapsible Tree Navigation', () => {
  const mockNavItems = [
    { text: 'Dashboard', icon: <span>D</span>, path: '/' },
    { text: 'Members', icon: <span>M</span>, path: '/members' },
    { text: 'Attendance', icon: <span>A</span>, path: '/attendance' },
    { text: 'Financials', icon: <span>F</span>, path: '/financials' },
    { text: 'Events', icon: <span>E</span>, path: '/events' },
    { text: 'Settings', icon: <span>S</span>, path: '/settings' },
  ];

  const theme = createTheme();

  const renderSidebar = (currentPath = '/') => {
    return render(
      <MemoryRouter initialEntries={[currentPath]}>
        <ThemeProvider theme={theme}>
          <SidebarNav
            navItems={mockNavItems}
            user={{ name: 'Test User', email: 'test@example.com' }}
            userRole="admin"
            onProfileClick={vi.fn()}
          />
        </ThemeProvider>
      </MemoryRouter>
    );
  };

  it('renders all functional grouping categories', () => {
    renderSidebar();
    expect(screen.getByText('Operations')).toBeInTheDocument();
    expect(screen.getByText('Ministry')).toBeInTheDocument();
    // Settings is pinned to the footer rather than grouped
    expect(screen.getByRole('link', { name: /Settings/ })).toBeInTheDocument();
  });

  it('marks the current page link', () => {
    renderSidebar('/members');
    expect(screen.getByRole('link', { name: /Members/ })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /Dashboard/ })).not.toHaveAttribute('aria-current');
  });

  it('collapses and expands groups when clicked', () => {
    renderSidebar();

    const toggle = screen.getByRole('button', { name: 'Operations' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: /Members/ })).not.toBeInTheDocument();
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });
});
