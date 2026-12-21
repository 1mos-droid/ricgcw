import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import VisitorTally from './VisitorTally';
import { adjustVisitorTally } from '../../services/attendanceService';

vi.mock('../../services/attendanceService', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, adjustVisitorTally: vi.fn() };
});
vi.mock('../../firebase', () => ({ db: {} }));

describe('VisitorTally', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the current counts and total', () => {
    render(<VisitorTally recordId="2026-12-20_All" visitors={{ firstTime: 2, returning: 3 }} />);
    expect(screen.getByLabelText('First time visitors')).toHaveTextContent('2');
    expect(screen.getByLabelText('Returning visitors')).toHaveTextContent('3');
    expect(screen.getByText('5 total')).toBeInTheDocument();
  });

  it('adds one and reports the saved counts', async () => {
    adjustVisitorTally.mockResolvedValueOnce({ success: true, data: { id: '2026-12-20_All', visitors: { firstTime: 3, returning: 3 } } });
    const onChange = vi.fn();
    render(<VisitorTally recordId="2026-12-20_All" visitors={{ firstTime: 2, returning: 3 }} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add one first time visitor' }));
    await waitFor(() => expect(screen.getByLabelText('First time visitors')).toHaveTextContent('3'));
    expect(adjustVisitorTally).toHaveBeenCalledWith('2026-12-20_All', 'firstTime', 1);
    expect(onChange).toHaveBeenCalledWith({ firstTime: 3, returning: 3 });
  });

  it('cannot go below zero and is disabled without a record', () => {
    const { rerender } = render(<VisitorTally recordId="2026-12-20_All" visitors={{ firstTime: 0 }} />);
    expect(screen.getByRole('button', { name: 'Remove one first time visitor' })).toBeDisabled();
    rerender(<VisitorTally recordId={null} />);
    expect(screen.getByRole('button', { name: 'Add one returning visitor' })).toBeDisabled();
  });

  it('shows the error inline when saving fails', async () => {
    adjustVisitorTally.mockResolvedValueOnce({ success: false, error: 'Missing permissions' });
    render(<VisitorTally recordId="2026-12-20_All" visitors={{ returning: 1 }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove one returning visitor' }));
    expect(await screen.findByText('Missing permissions')).toBeInTheDocument();
    expect(screen.getByLabelText('Returning visitors')).toHaveTextContent('1');
  });
});
