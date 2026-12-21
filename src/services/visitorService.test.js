import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as firestore from 'firebase/firestore';
import {
  validateConnectCard,
  buildConnectCardPayload,
  submitConnectCard,
  listConnectCards,
  markFollowedUp,
  deleteConnectCard,
  toDate,
  CONNECT_CARD_RETENTION_DAYS,
} from './visitorService';

vi.mock('../firebase', () => ({ db: {} }));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, name) => ({ path: name })),
  doc: vi.fn((db, name, id) => ({ path: `${name}/${id}`, id })),
  addDoc: vi.fn(),
  getDocs: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
  query: vi.fn((ref, ...constraints) => ({ ref, constraints })),
  orderBy: vi.fn((field, dir) => ({ orderBy: field, dir })),
  limit: vi.fn((n) => ({ limit: n })),
  serverTimestamp: vi.fn(() => '__serverTimestamp__'),
  Timestamp: { fromMillis: vi.fn((ms) => ({ __millis: ms })) },
}));

const base = { visitType: 'first', consent: true };

describe('visitorService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('validateConnectCard', () => {
    it('accepts the minimum card: visit type and consent', () => {
      expect(validateConnectCard(base)).toEqual({ success: true });
    });

    it('requires consent to be exactly true', () => {
      expect(validateConnectCard({ ...base, consent: false }).field).toBe('consent');
      expect(validateConnectCard({ ...base, consent: 'yes' }).field).toBe('consent');
      expect(validateConnectCard(null).field).toBe('consent');
    });

    it('requires a known visit type', () => {
      expect(validateConnectCard({ ...base, visitType: 'vip' }).field).toBe('visitType');
      expect(validateConnectCard({ consent: true }).field).toBe('visitType');
    });

    it('enforces the length limits from the rules', () => {
      expect(validateConnectCard({ ...base, firstName: 'a'.repeat(40) }).success).toBe(true);
      expect(validateConnectCard({ ...base, firstName: 'a'.repeat(41) }).field).toBe('firstName');
      expect(validateConnectCard({ ...base, contact: 'a'.repeat(121) }).field).toBe('contact');
      expect(validateConnectCard({ ...base, prayerRequest: 'a'.repeat(1001) }).field).toBe('prayerRequest');
    });

    it('accepts only listed interests, at most six, no duplicates', () => {
      expect(validateConnectCard({ ...base, interests: ['prayer', 'groups'] }).success).toBe(true);
      expect(validateConnectCard({ ...base, interests: ['karaoke'] }).field).toBe('interests');
      expect(validateConnectCard({ ...base, interests: ['prayer', 'prayer'] }).field).toBe('interests');
      expect(validateConnectCard({ ...base, interests: 'prayer' }).field).toBe('interests');
    });

    it('accepts only listed contact preferences', () => {
      expect(validateConnectCard({ ...base, contactPreference: 'whatsapp' }).success).toBe(true);
      expect(validateConnectCard({ ...base, contactPreference: 'fax' }).field).toBe('contactPreference');
    });
  });

  describe('buildConnectCardPayload', () => {
    it('stores only what was given, trimmed, with retention dates', () => {
      const now = new Date('2026-12-20T10:00:00Z');
      const payload = buildConnectCardPayload({
        ...base,
        firstName: '  Ama ',
        contact: '   ',
        contactPreference: 'call',
        prayerRequest: '',
        interests: [],
      }, now);
      expect(payload).toEqual({
        visitType: 'first',
        consent: true,
        status: 'new',
        firstName: 'Ama',
        createdAt: '__serverTimestamp__',
        expiresAt: { __millis: now.getTime() + CONNECT_CARD_RETENTION_DAYS * 86400000 },
      });
    });

    it('keeps contact preference only alongside contact details', () => {
      const payload = buildConnectCardPayload({
        ...base,
        contact: '024 000 0000',
        contactPreference: 'text',
        interests: ['pastor'],
        prayerRequest: 'For my family',
      });
      expect(payload).toMatchObject({
        contact: '024 000 0000',
        contactPreference: 'text',
        interests: ['pastor'],
        prayerRequest: 'For my family',
      });
    });
  });

  describe('submitConnectCard', () => {
    it('does not write an invalid card', async () => {
      const result = await submitConnectCard({ visitType: 'first' });
      expect(result.success).toBe(false);
      expect(result.field).toBe('consent');
      expect(firestore.addDoc).not.toHaveBeenCalled();
    });

    it('writes a valid card to visitor_connections', async () => {
      firestore.addDoc.mockResolvedValueOnce({ id: 'card-1' });
      const result = await submitConnectCard({ ...base, firstName: 'Kofi' });
      expect(result).toEqual({ success: true, data: { id: 'card-1' } });
      expect(firestore.addDoc).toHaveBeenCalledWith(
        { path: 'visitor_connections' },
        expect.objectContaining({ firstName: 'Kofi', status: 'new' }),
      );
    });

    it('returns a friendly error when the write fails', async () => {
      vi.spyOn(console, 'error').mockImplementationOnce(() => {});
      firestore.addDoc.mockRejectedValueOnce(new Error('permission-denied'));
      const result = await submitConnectCard(base);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/try again/);
    });
  });

  describe('staff operations', () => {
    it('lists cards newest first', async () => {
      firestore.getDocs.mockResolvedValueOnce({
        docs: [{ id: 'c1', data: () => ({ firstName: 'Ama' }) }],
      });
      const result = await listConnectCards();
      expect(result).toEqual({ success: true, data: [{ id: 'c1', firstName: 'Ama' }] });
      expect(firestore.orderBy).toHaveBeenCalledWith('createdAt', 'desc');
      expect(firestore.limit).toHaveBeenCalledWith(200);
    });

    it('marks a card followed up with only the allowed fields', async () => {
      firestore.updateDoc.mockResolvedValueOnce();
      const result = await markFollowedUp('c1', 'usher@example.com');
      expect(result.success).toBe(true);
      expect(firestore.updateDoc).toHaveBeenCalledWith(
        { path: 'visitor_connections/c1', id: 'c1' },
        { status: 'followed_up', followedUpBy: 'usher@example.com', followedUpAt: '__serverTimestamp__' },
      );
    });

    it('deletes a card', async () => {
      firestore.deleteDoc.mockResolvedValueOnce();
      expect(await deleteConnectCard('c1')).toEqual({ success: true, data: { id: 'c1' } });
    });

    it('requires an id', async () => {
      expect((await markFollowedUp('', 'x')).success).toBe(false);
      expect((await deleteConnectCard()).success).toBe(false);
    });
  });

  describe('toDate', () => {
    it('converts timestamps, dates and strings', () => {
      const d = new Date('2026-12-20T10:00:00Z');
      expect(toDate({ toDate: () => d })).toBe(d);
      expect(toDate(d)).toBe(d);
      expect(toDate('2026-12-20T10:00:00Z').getTime()).toBe(d.getTime());
      expect(toDate('nope')).toBeNull();
      expect(toDate(null)).toBeNull();
    });
  });
});
