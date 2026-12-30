import { describe, expect, it } from 'vitest';
import { createAttendeeResolver, getMemberServiceDays } from './attendeeCounts';
import { rankAttendees } from '../components/yearReview/yearReviewData';

const ama = { id: 'a', name: 'Ama', memberId: 'M001', branch: 'Mallam' };
const kofi = { id: 'k', name: 'Kofi', memberId: 'M002', branch: 'Mallam' };
const record = (day, branch, attendees) => ({ id: `${day}_${branch}`, date: `${day}T12:00:00.000Z`, branch, attendees });

describe('createAttendeeResolver', () => {
  it('trusts the registry id over a member code that now belongs to someone else', () => {
    const resolve = createAttendeeResolver([ama, kofi]);
    expect(resolve({ id: 'a', name: 'Ama', memberId: 'M002' })).toBe(ama);
  });

  it('does not give a deleted person\'s check-ins to whoever got their code', () => {
    const resolve = createAttendeeResolver([ama, kofi]);
    expect(resolve({ id: 'gone', name: 'Yaw', memberId: 'M002' })).toBeNull();
  });

  it('keeps the services of someone who was removed and registered again', () => {
    const resolve = createAttendeeResolver([ama, kofi]);
    expect(resolve({ id: 'old-kofi', name: 'Kofi', memberId: 'M077' })).toBe(kofi);
    expect(createAttendeeResolver([kofi, { ...kofi, id: 'k2', memberId: 'M009' }])({ id: 'x', name: 'Kofi', memberId: 'M077' })).toBeNull();
  });

  it('still matches a code when the name agrees, or when it is all there is', () => {
    const resolve = createAttendeeResolver([ama, kofi]);
    expect(resolve({ id: 'old-kofi', name: ' kofi ', memberId: 'M002' })).toBe(kofi);
    expect(resolve({ memberId: 'M002' })).toBe(kofi);
    expect(createAttendeeResolver([ama, { ...kofi, memberId: 'M001' }])({ memberId: 'M001' })).toBeNull();
  });
});

describe('getMemberServiceDays', () => {
  it('counts a day once however many records it was saved in', () => {
    const records = [record('2026-01-04', 'All', [kofi]), record('2026-01-04', 'Mallam', [kofi]), record('2026-01-11', 'Mallam', [kofi, ama])];
    const days = getMemberServiceDays(records, kofi, [ama, kofi]);
    expect(days.map((d) => [d.day, d.records.length])).toEqual([['2026-01-11', 1], ['2026-01-04', 2]]);
  });

  it('always agrees with the year in review ranking', () => {
    const registry = [ama, kofi, { id: 'e', name: 'Esi', memberId: 'M002', branch: 'Langma' }];
    const records = [
      record('2026-01-04', 'All', [{ ...ama, memberId: 'M002' }, kofi]),
      record('2026-01-04', 'Mallam', [kofi]),
      record('2026-01-11', 'Mallam', [{ ...ama, memberId: 'M002' }, { id: 'gone', name: 'Yaw', memberId: 'M001' }]),
      record('2026-01-18', 'Langma', [{ memberId: 'M002', name: 'Esi' }, null, {}]),
    ];
    const ranked = Object.fromEntries(rankAttendees(records, registry).map((p) => [p.name, p.count]));
    expect(ranked).toEqual({ Ama: 2, Kofi: 1, Esi: 1, Yaw: 1 });
    registry.forEach((member) => expect(getMemberServiceDays(records, member, registry)).toHaveLength(ranked[member.name]));
  });
});
