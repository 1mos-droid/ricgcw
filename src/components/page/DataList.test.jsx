import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useMediaQuery } from '@mui/material';
import DataList from './DataList';

vi.mock('@mui/material', async (importOriginal) => ({ ...(await importOriginal()), useMediaQuery: vi.fn(() => false) }));

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'phone', label: 'Phone', mobile: 'subtitle' },
  { key: 'amount', label: 'Amount', align: 'right', render: (row) => `GH₵ ${row.amount}` },
];
const rows = [{ id: 'a', name: 'Ama', phone: '024', amount: 20 }, { id: 'b', name: 'Kofi', phone: '055', amount: 5 }];

describe('DataList', () => {
  it('renders a table on desktop and opens rows from the keyboard', () => {
    vi.mocked(useMediaQuery).mockReturnValue(false);
    const open = vi.fn();
    render(<DataList columns={columns} rows={rows} onRowClick={open} />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('GH₵ 20')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByText('Kofi').closest('tr'), { key: 'Enter' });
    expect(open).toHaveBeenCalledWith(rows[1]);
  });

  it('renders cards below md with title and subtitle', () => {
    vi.mocked(useMediaQuery).mockReturnValue(true);
    render(<DataList columns={columns} rows={rows} />);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('Ama').className).toContain('pg-card-title');
    expect(screen.getByText('024').className).toContain('pg-card-subtitle');
  });

  it('keeps row actions from triggering the row click', () => {
    vi.mocked(useMediaQuery).mockReturnValue(false);
    const open = vi.fn();
    render(<DataList columns={columns} rows={rows} onRowClick={open} rowActions={(row) => <button type="button">Edit {row.name}</button>} />);
    fireEvent.click(screen.getByText('Edit Ama'));
    expect(open).not.toHaveBeenCalled();
  });

  it('shows the empty node when there are no rows', () => {
    render(<DataList columns={columns} rows={[]} empty={<p>No members</p>} />);
    expect(screen.getByText('No members')).toBeInTheDocument();
  });
});
