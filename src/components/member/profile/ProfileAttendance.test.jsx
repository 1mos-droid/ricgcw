import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ProfileAttendance from './ProfileAttendance';
import { getCurrentYear } from '../../../utils/yearUtils';

const store = vi.hoisted(() => ({ records: [] }));
vi.mock('../../../firebase', () => ({ db: {} }));
vi.mock('../../../services/attendanceService', async (original) => ({
  ...(await original()),
  getAttendanceRecords: async () => ({ success: true, data: store.records }),
}));

describe('ProfileAttendance', () => {
  it('counts days, and leaves out check-ins of someone who used to hold the code', async () => {
    const year = getCurrentYear();
    const kofi = { id: 'k', name: 'Kofi', memberId: 'M002' };
    const ama = { id: 'a', name: 'Ama', memberId: 'M001' };
    store.records = [
      { id: `${year}-01-04_All`, branch: '', attendees: [kofi] },
      { id: `${year}-01-04_Mallam`, branch: 'Mallam', attendees: [kofi] },
      { id: `${year}-01-11_Mallam`, branch: 'Mallam', attendees: [{ ...ama, memberId: 'M002' }] },
    ];
    render(<ProfileAttendance member={kofi} directory={[kofi, ama]} />);
    const label = await screen.findByText(`Service days in ${year}`);
    expect(label.nextSibling).toHaveTextContent(/^1$/);
    expect(screen.getAllByText('Mallam')).toHaveLength(1);
  });
});
