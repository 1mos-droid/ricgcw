import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Users } from 'lucide-react';
import StatCard from './StatCard';
import Toolbar from './Toolbar';

describe('StatCard', () => {
  it('formats a positive delta and draws a sparkline', () => {
    const { container } = render(<StatCard label="Attendance" value="1,204" delta={8.24} deltaLabel="vs last Sunday" icon={Users} spark={[1, 3, 2, 5]} />);
    expect(screen.getByText('+8.2%').closest('.pg-delta')).toHaveAttribute('data-trend', 'up');
    expect(container.querySelector('.pg-stat-spark')).not.toBeNull();
  });

  it('treats a rise as bad when invertDelta is set', () => {
    render(<StatCard label="Expenses" value="GH₵ 900" delta={12} invertDelta />);
    expect(screen.getByText('+12%').closest('.pg-delta')).toHaveAttribute('data-trend', 'down');
  });

  it('renders as a button when clickable', () => {
    const onClick = vi.fn();
    render(<StatCard label="Members" value="10" onClick={onClick} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalled();
  });
});

describe('Toolbar', () => {
  it('passes the search string (not the event) and clears it', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Toolbar search={{ value: '', onChange, placeholder: 'Search members' }} />);
    fireEvent.change(screen.getByPlaceholderText('Search members'), { target: { value: 'Ama' } });
    expect(onChange).toHaveBeenCalledWith('Ama');
    rerender(<Toolbar search={{ value: 'Ama', onChange, placeholder: 'Search members' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});
