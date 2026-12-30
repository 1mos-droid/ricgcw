import { describe, it, expect, vi, beforeEach } from 'vitest';
import { 
  recordAttendance, 
  getAttendanceByDate, 
  deleteAttendanceRecord,
  getAttendanceRecords,
  updateAttendanceRecord,
  validateAttendanceData,
  buildAttendanceRecordId,
  parseAttendanceRecordId,
  getVisitorCounts,
  getVisitorTotals,
  adjustVisitorTally,
  recordAnonymousVisit,
  saveAttendees,
} from './attendanceService';
import * as firestore from 'firebase/firestore';

vi.mock('../firebase', () => ({
  db: {}
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, name) => ({ path: name })),
  doc: vi.fn((db, name, id) => ({ path: `${name}/${id}`, id })),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  deleteDoc: vi.fn(),
  updateDoc: vi.fn(),
  increment: vi.fn((n) => ({ __increment: n })),
  runTransaction: vi.fn(),
}));

// Runs the transaction callback against a fake transaction.
const mockTransaction = (existing) => {
  const tx = {
    get: vi.fn().mockResolvedValue({
      exists: () => Boolean(existing),
      data: () => existing,
    }),
    update: vi.fn(),
    set: vi.fn(),
  };
  firestore.runTransaction.mockImplementationOnce((db, fn) => fn(tx));
  return tx;
};

describe('attendanceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validateAttendanceData', () => {
    it('rejects null or non-object payloads', () => {
      expect(validateAttendanceData(null).valid).toBe(false);
      expect(validateAttendanceData('2026-09-21').valid).toBe(false);
    });

    it('rejects payload missing date', () => {
      expect(validateAttendanceData({ serviceType: 'sunday' }).valid).toBe(false);
    });

    it('accepts valid payload with date', () => {
      expect(validateAttendanceData({ date: '2026-09-21' }).valid).toBe(true);
    });
  });

  describe('saveAttendees', () => {
    const [ama, kofi, esi] = ['ama', 'kofi', 'esi'].map((id) => ({ id, name: id }));

    it('keeps people who checked themselves in after the page was opened', async () => {
      const tx = mockTransaction({ branch: 'Mallam', attendees: [ama, kofi, esi] });
      // The page knew about Ama and Kofi; the usher unticked Kofi and never saw Esi.
      const result = await saveAttendees('2026-01-04_Mallam', { branch: 'Mallam', attendees: [ama] }, ['ama', 'kofi']);
      expect(result.success).toBe(true);
      const [, saved, options] = tx.set.mock.calls[0];
      expect(saved).toMatchObject({ attendees: [ama, esi], count: 2 });
      expect(options).toEqual({ merge: true });
    });

    it('starts a record that does not exist yet', async () => {
      const tx = mockTransaction(null);
      await saveAttendees('2026-01-04_Mallam', { date: '2026-01-04T12:00:00.000Z', attendees: [ama] }, []);
      expect(tx.set.mock.calls[0][1]).toMatchObject({ attendees: [ama], count: 1, serviceType: 'main' });
      expect(tx.set.mock.calls[0][1].createdAt).toBeTruthy();
    });

    it('reports a failure instead of throwing', async () => {
      firestore.runTransaction.mockRejectedValueOnce(new Error('offline'));
      expect(await saveAttendees('2026-01-04_Mallam', { attendees: [ama] }, [])).toEqual({ success: false, error: 'offline' });
    });
  });

  describe('recordAttendance', () => {
    it('creates a new attendance record if none exists', async () => {
      firestore.getDoc.mockResolvedValueOnce({
        exists: () => false
      });
      firestore.setDoc.mockResolvedValueOnce();

      const result = await recordAttendance({
        date: '2026-09-21',
        serviceType: 'Sunday Service',
        attendees: [{ id: 'm1', name: 'John Doe' }]
      });

      expect(result.success).toBe(true);
      expect(result.data.date).toBe('2026-09-21');
      expect(result.data.count).toBe(1);
      expect(firestore.setDoc).toHaveBeenCalled();
    });

    it('appends attendee if document exists and attendee is not duplicated', async () => {
      firestore.getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          date: '2026-09-21',
          attendees: [{ id: 'm1', name: 'John Doe' }]
        })
      });
      firestore.setDoc.mockResolvedValueOnce();

      const result = await recordAttendance({
        date: '2026-09-21',
        serviceType: 'Sunday Service',
        newAttendee: { id: 'm2', name: 'Jane Doe' }
      });

      expect(result.success).toBe(true);
      expect(result.data.attendees).toHaveLength(2);
      expect(result.data.count).toBe(2);
    });

    it('rejects duplicate check-in for the same attendee on the same date', async () => {
      firestore.getDoc.mockResolvedValueOnce({
        exists: () => true,
        data: () => ({
          date: '2026-09-21',
          attendees: [{ id: 'm1', name: 'John Doe' }]
        })
      });

      const result = await recordAttendance({
        date: '2026-09-21',
        serviceType: 'Sunday Service',
        newAttendee: { id: 'm1', name: 'John Doe' }
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain('already checked in');
      expect(firestore.setDoc).not.toHaveBeenCalled();
    });

    it('catches firestore exceptions gracefully', async () => {
      firestore.getDoc.mockRejectedValueOnce(new Error('Firestore connection timeout'));

      const result = await recordAttendance({ date: '2026-09-21' });
      expect(result.success).toBe(false);
      expect(result.error).toBe('Firestore connection timeout');
    });
  });

  describe('getAttendanceByDate', () => {
    it('returns filtered records matching date', async () => {
      firestore.getDocs.mockResolvedValueOnce({
        docs: [
          { id: 'rec-1', data: () => ({ date: '2026-09-21', count: 45 }) },
          { id: 'rec-2', data: () => ({ date: '2026-09-20', count: 30 }) }
        ]
      });

      const result = await getAttendanceByDate('2026-09-21');
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('rec-1');
    });

    it('returns failure if date is omitted', async () => {
      const result = await getAttendanceByDate('');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Date is required');
    });
  });

  describe('deleteAttendanceRecord', () => {
    it('deletes document and returns success', async () => {
      firestore.deleteDoc.mockResolvedValueOnce();

      const result = await deleteAttendanceRecord('rec-1');
      expect(result.success).toBe(true);
      expect(result.data.id).toBe('rec-1');
      expect(firestore.deleteDoc).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'rec-1' })
      );
    });

    it('returns failure if recordId is missing', async () => {
      const result = await deleteAttendanceRecord(null);
      expect(result.success).toBe(false);
    });
  });

  describe('getAttendanceRecords', () => {
    it('returns all attendance documents from collection', async () => {
      firestore.getDocs.mockResolvedValueOnce({
        docs: [
          { id: 'rec-1', data: () => ({ date: '2026-09-21', count: 10 }) },
          { id: 'rec-2', data: () => ({ date: '2026-09-20', count: 15 }) }
        ]
      });

      const result = await getAttendanceRecords();
      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data[0].id).toBe('rec-1');
    });

    it('handles errors gracefully', async () => {
      firestore.getDocs.mockRejectedValueOnce(new Error('Fetch failed'));
      const result = await getAttendanceRecords();
      expect(result.success).toBe(false);
      expect(result.error).toBe('Fetch failed');
    });
  });

  describe('updateAttendanceRecord', () => {
    it('updates record and recalculates count if attendees passed', async () => {
      firestore.setDoc.mockResolvedValueOnce();

      const result = await updateAttendanceRecord('rec-1', {
        attendees: [{ id: 'm1', name: 'John' }, { id: 'm2', name: 'Jane' }]
      });

      expect(result.success).toBe(true);
      expect(result.data.count).toBe(2);
      expect(firestore.setDoc).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'rec-1' }),
        expect.objectContaining({ count: 2 }),
        { merge: true }
      );
    });

    it('returns error if recordId is missing', async () => {
      const result = await updateAttendanceRecord(null, {});
      expect(result.success).toBe(false);
      expect(result.error).toContain('Record ID is required');
    });
  });

  describe('visitor tally helpers', () => {
    it('builds and parses record ids', () => {
      expect(buildAttendanceRecordId('2026-12-20', 'Main')).toBe('2026-12-20_Main');
      expect(buildAttendanceRecordId('2026-12-20')).toBe('2026-12-20_All');
      expect(parseAttendanceRecordId('2026-12-20_East Legon')).toEqual({ day: '2026-12-20', branch: 'East Legon' });
      expect(parseAttendanceRecordId('2026-12-20')).toBeNull();
      expect(parseAttendanceRecordId('bad_id')).toBeNull();
    });

    it('reads counts with safe defaults', () => {
      expect(getVisitorCounts({})).toEqual({ firstTime: 0, returning: 0 });
      expect(getVisitorCounts(null)).toEqual({ firstTime: 0, returning: 0 });
      expect(getVisitorCounts({ visitors: { firstTime: 3, returning: -2 } })).toEqual({ firstTime: 3, returning: 0 });
      expect(getVisitorCounts({ visitors: { firstTime: 'x', returning: '4' } })).toEqual({ firstTime: 0, returning: 4 });
    });

    it('sums totals across records', () => {
      expect(getVisitorTotals([
        { visitors: { firstTime: 2, returning: 1 } },
        { visitors: { firstTime: 1 } },
        { attendees: [] },
      ])).toEqual({ firstTime: 3, returning: 1, total: 4 });
      expect(getVisitorTotals()).toEqual({ firstTime: 0, returning: 0, total: 0 });
    });
  });

  describe('adjustVisitorTally', () => {
    it('rejects bad input without touching Firestore', async () => {
      expect((await adjustVisitorTally('nope', 'firstTime', 1)).success).toBe(false);
      expect((await adjustVisitorTally('2026-12-20_All', 'guests', 1)).success).toBe(false);
      expect((await adjustVisitorTally('2026-12-20_All', 'firstTime', 0)).success).toBe(false);
      expect((await adjustVisitorTally('2026-12-20_All', 'firstTime', 1.5)).success).toBe(false);
      expect(firestore.runTransaction).not.toHaveBeenCalled();
    });

    it('updates one counter on an existing record', async () => {
      const tx = mockTransaction({ attendees: [{ id: 'm1' }], visitors: { firstTime: 2, returning: 1 } });
      const result = await adjustVisitorTally('2026-12-20_Main', 'returning', 1);
      expect(result).toEqual({ success: true, data: { id: '2026-12-20_Main', visitors: { firstTime: 2, returning: 2 } } });
      expect(tx.update).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'attendance/2026-12-20_Main' }),
        expect.objectContaining({ 'visitors.returning': 2 }),
      );
      expect(tx.set).not.toHaveBeenCalled();
    });

    it('clamps at zero and skips the write when nothing changes', async () => {
      const tx = mockTransaction({ visitors: { firstTime: 0, returning: 1 } });
      const result = await adjustVisitorTally('2026-12-20_Main', 'firstTime', -1);
      expect(result.data.visitors).toEqual({ firstTime: 0, returning: 1 });
      expect(tx.update).not.toHaveBeenCalled();
    });

    it('creates the record when it does not exist', async () => {
      const tx = mockTransaction(null);
      const result = await adjustVisitorTally('2026-12-20_Main', 'firstTime', 1);
      expect(result.data.visitors).toEqual({ firstTime: 1, returning: 0 });
      expect(tx.set).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'attendance/2026-12-20_Main' }),
        expect.objectContaining({
          date: '2026-12-20T12:00:00.000Z',
          branch: 'Main',
          attendees: [],
          count: 0,
          visitors: { firstTime: 1, returning: 0 },
        }),
      );
    });

    it('returns an error response when the transaction fails', async () => {
      firestore.runTransaction.mockRejectedValueOnce(new Error('denied'));
      const result = await adjustVisitorTally('2026-12-20_Main', 'firstTime', 1);
      expect(result).toEqual({ success: false, error: 'denied' });
    });
  });

  describe('recordAnonymousVisit', () => {
    it('increments in place when the record exists', async () => {
      firestore.updateDoc.mockResolvedValueOnce();
      const result = await recordAnonymousVisit('2026-12-20_All', 'firstTime');
      expect(result.success).toBe(true);
      expect(firestore.updateDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'attendance/2026-12-20_All' }),
        { 'visitors.firstTime': { __increment: 1 } },
      );
      expect(firestore.setDoc).not.toHaveBeenCalled();
    });

    it('creates the record in the exact shape the rules accept', async () => {
      firestore.updateDoc.mockRejectedValueOnce(new Error('not-found'));
      firestore.setDoc.mockResolvedValueOnce();
      const result = await recordAnonymousVisit('2026-12-20_All', 'returning');
      expect(result.success).toBe(true);
      const [, payload, options] = firestore.setDoc.mock.calls[0];
      expect(options).toBeUndefined();
      expect(Object.keys(payload).sort()).toEqual(['attendees', 'branch', 'createdAt', 'date', 'visitors']);
      expect(payload).toMatchObject({
        date: '2026-12-20T12:00:00.000Z',
        branch: 'All',
        attendees: [],
        visitors: { firstTime: 0, returning: 1 },
      });
      expect(typeof payload.createdAt).toBe('string');
    });

    it('increments again if the record appeared in between', async () => {
      firestore.updateDoc.mockRejectedValueOnce(new Error('not-found')).mockResolvedValueOnce();
      firestore.setDoc.mockRejectedValueOnce(new Error('permission-denied'));
      const result = await recordAnonymousVisit('2026-12-20_All', 'firstTime');
      expect(result.success).toBe(true);
      expect(firestore.updateDoc).toHaveBeenCalledTimes(2);
    });

    it('reports failure when every attempt fails', async () => {
      vi.spyOn(console, 'error').mockImplementationOnce(() => {});
      firestore.updateDoc.mockRejectedValue(new Error('denied'));
      firestore.setDoc.mockRejectedValueOnce(new Error('denied'));
      const result = await recordAnonymousVisit('2026-12-20_All', 'firstTime');
      expect(result.success).toBe(false);
      firestore.updateDoc.mockReset();
    });

    it('rejects malformed input', async () => {
      expect((await recordAnonymousVisit('', 'firstTime')).success).toBe(false);
      expect((await recordAnonymousVisit('2026-12-20_All', 'vip')).success).toBe(false);
      expect(firestore.updateDoc).not.toHaveBeenCalled();
    });
  });
});
