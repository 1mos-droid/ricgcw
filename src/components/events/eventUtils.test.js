import { describe, it, expect } from 'vitest';
import {
  filterEvents, findEventConflicts, formatEventTime, getEventCategory, getRosterSummary, groupEventsByMonth, isUpcomingEvent,
} from './eventUtils';

const events = [
  { id: 'a', name: 'Sunday service', date: '2027-01-03T00:00:00.000Z', time: '09:00', location: 'Main Auditorium', category: 'Service' },
  { id: 'b', name: 'Youth night', date: '2027-01-03T00:00:00.000Z', time: '18:00', location: 'Main Auditorium', category: 'Youth' },
  { id: 'c', name: 'Prayer call', date: '2027-02-01T00:00:00.000Z', time: '05:30', location: 'Zoom', isOnline: true },
  { id: 'd', name: '🎂 Ama birthday', date: '2027-02-02T00:00:00.000Z' },
];

describe('eventUtils', () => {
  it('keeps the original upcoming rule', () => {
    const now = new Date('2027-01-03T10:00:00');
    expect(isUpcomingEvent(events[0], now)).toBe(false);
    expect(isUpcomingEvent(events[1], now)).toBe(true);
    expect(isUpcomingEvent({ name: 'x' }, now)).toBe(false);
  });

  it('resolves categories with birthday and general fallbacks', () => {
    expect(getEventCategory(events[0])).toEqual({ label: 'Service', tone: 'brand' });
    expect(getEventCategory(events[3]).label).toBe('Birthday');
    expect(getEventCategory(events[2]).label).toBe('General');
  });

  it('formats HH:mm times', () => {
    expect(formatEventTime('18:00')).toBe('6:00 PM');
    expect(formatEventTime('10:00 AM')).toBe('10:00 AM');
    expect(formatEventTime('')).toBe('');
  });

  it('summarises roster slots', () => {
    expect(getRosterSummary(events[0])).toBeNull();
    const roster = getRosterSummary({ volunteerSlots: [{ role: 'Usher', assignedName: 'Kofi' }, { role: 'AV', assignedName: 'Unassigned' }] });
    expect(roster).toEqual({ total: 2, filled: 1, roles: ['Usher', 'AV'] });
  });

  it('flags a same-venue overlap but not a later slot', () => {
    const draft = { date: '2027-01-03', time: '10:00', location: 'main auditorium' };
    const { clash, sameDay } = findEventConflicts(draft, events);
    expect(clash?.id).toBe('a');
    expect(sameDay).toHaveLength(2);
    expect(findEventConflicts({ ...draft, time: '13:00' }, events).clash).toBeNull();
    expect(findEventConflicts({ ...draft, isOnline: true }, events).clash).toBeNull();
    expect(findEventConflicts(draft, events, 'a').clash).toBeNull();
  });

  it('filters by query, category and format', () => {
    expect(filterEvents(events, { query: 'youth' }).map((e) => e.id)).toEqual(['b']);
    expect(filterEvents(events, { category: 'Birthday' }).map((e) => e.id)).toEqual(['d']);
    expect(filterEvents(events, { mode: 'online' }).map((e) => e.id)).toEqual(['c']);
    expect(filterEvents(events, { mode: 'in_person' })).toHaveLength(3);
  });

  it('groups by month', () => {
    const groups = groupEventsByMonth(events);
    expect(groups.map((g) => [g.key, g.events.length])).toEqual([['2027-01', 2], ['2027-02', 2]]);
  });
});
