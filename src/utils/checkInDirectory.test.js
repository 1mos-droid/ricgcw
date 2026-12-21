import { describe, it, expect, vi } from 'vitest';
import { toDirectoryEntries, isVisitorRecord } from './checkInDirectory';

vi.mock('../firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}));

describe('checkInDirectory', () => {
  it('flags legacy visitor records case-insensitively', () => {
    expect(isVisitorRecord({ membershipType: 'Visitor' })).toBe(true);
    expect(isVisitorRecord({ membershipType: ' visitor ' })).toBe(true);
    expect(isVisitorRecord({ membershipType: 'VISITOR' })).toBe(true);
    expect(isVisitorRecord({ membershipType: 'Member' })).toBe(false);
    expect(isVisitorRecord({})).toBe(false);
    expect(isVisitorRecord(null)).toBe(false);
  });

  it('keeps members and drops visitors and unnamed records', () => {
    const entries = toDirectoryEntries([
      { id: 'm1', name: ' Ama Mensah ', memberId: 'RIC-1', branch: 'Main', department: 'Choir', phone: '024' },
      { id: 'v1', name: 'Kofi Visitor', membershipType: 'Visitor' },
      { id: 'v2', name: 'Esi Visitor', membershipType: 'visitor' },
      { id: 'm2', name: '   ' },
      { name: 'No Id' },
      null,
      { id: 'm3', name: 'Yaw Boateng', membershipType: 'Member' },
    ]);
    expect(entries).toEqual([
      { id: 'm1', name: 'Ama Mensah', memberId: 'RIC-1', branch: 'Main', department: 'Choir' },
      { id: 'm3', name: 'Yaw Boateng', memberId: '', branch: '', department: '' },
    ]);
  });

  it('handles a missing list', () => {
    expect(toDirectoryEntries(undefined)).toEqual([]);
  });
});
