import { describe, it, expect } from 'vitest';
import { buildYearReview, formatNames, rankAttendees } from './yearReviewData';

const service = (day, branch, ids, visitors) => ({
  id: `${day}_${branch}`, branch, date: `${day}T12:00:00.000Z`, attendees: ids.map((id) => ({ id, name: `Stored ${id}` })), visitors,
});

const members = [
  { id: 'ama', name: 'Ama', branch: 'Mallam', createdAt: '2025-02-01T00:00:00Z' },
  { id: 'kofi', name: 'Kofi', branch: 'Mallam', createdAt: '2026-02-01T00:00:00Z' },
  { id: 'esi', name: 'Esi', branch: 'Langma', createdAt: '2026-03-01T00:00:00Z' },
  { id: 'yaw', name: 'Yaw', branch: 'Kokrobetey', createdAt: '2026-03-01T00:00:00Z' },
];
const attendance = [
  service('2026-01-04', 'Mallam', ['ama', 'kofi'], { firstTime: 3, returning: 1 }),
  service('2026-01-04', 'Langma', ['esi', 'ama']),
  service('2026-01-11', 'Mallam', ['ama']),
  service('2026-01-11', 'Langma', ['esi']),
  service('2026-01-18', 'Langma', ['esi']),
  service('2026-01-18', 'Kokrobitey', ['yaw']),
  service('2025-12-28', 'Mallam', ['kofi', 'ama', 'esi', 'yaw', 'x1', 'x2', 'x3', 'x4', 'x5', 'x6', 'x7']),
  service('2027-01-03', 'Mallam', ['kofi']),
];
const transactions = [
  { type: 'contribution', amount: 1000, category: 'Mallam', date: '2026-01-04' },
  { type: 'contribution', amount: 500, category: 'Langma', date: '2026-05-03' },
  { type: 'contribution', amount: 50, category: 'Main', date: '2026-05-04' },
  { type: 'expense', amount: 200, category: 'Mallam', date: '2026-06-01' },
  { type: 'contribution', amount: 775, category: 'Mallam', date: '2025-06-01' },
  { type: 'contribution', amount: 9999, category: 'Mallam', date: '2027-01-01T00:00:00Z' },
];
const events = [
  { name: 'Convention', date: '2026-08-01' }, { name: "🎂 Ama's Birthday", date: '2026-04-01' }, { name: 'Picnic', date: '2027-02-01' },
];
const sources = { members, attendance, transactions, events };
const now = new Date('2027-01-05T12:00:00Z');
const build = (options) => buildYearReview(sources, { year: 2026, now, ...options });

describe('buildYearReview', () => {
  it('totals only the money of that year, and splits it by branch without losing any', () => {
    const { money } = build();
    expect(money).toMatchObject({ income: 1550, expense: 200, net: 1350, gifts: 3 });
    expect(money.previousIncome).toBe(775);
    expect(money.change).toBe(100);
    expect(money.bestMonth).toMatchObject({ label: 'Jan', income: 1000 });
    expect(money.byBranch).toEqual([
      { name: 'Mallam', income: 1000 }, { name: 'Langma', income: 500 },
      { name: 'Kokrobitey', income: 0 }, { name: 'Diaspora', income: 0 }, { name: 'Other', income: 50 },
    ]);
  });

  it('finds the highest attendance across branches and in each branch', () => {
    const { services } = build();
    expect(services.count).toBe(3);
    expect(services.best).toMatchObject({ day: '2026-01-04', members: 4, visitors: 4, total: 8 });
    const mallam = services.byBranch.find((b) => b.name === 'Mallam');
    expect(mallam).toMatchObject({ count: 2, best: { day: '2026-01-04', total: 6 } });
    expect(services.byBranch.find((b) => b.name === 'Diaspora').best).toBeNull();
  });

  it('names the top attendee of each branch, then of all branches together', () => {
    const { people } = build();
    const top = (name) => people.byBranch.find((b) => b.name === name);
    // Ama was at two campuses on 4 January: that is one Sunday, not two.
    expect(top('Mallam').winners).toMatchObject([{ name: 'Ama', count: 2 }]);
    expect(top('Langma').winners).toMatchObject([{ name: 'Esi', count: 3 }]);
    expect(top('Kokrobitey').winners).toMatchObject([{ name: 'Yaw', count: 1 }]);
    expect(top('Diaspora').winners).toEqual([]);
    expect(people.overall.winners).toMatchObject([{ name: 'Esi', branch: 'Langma', count: 3 }]);
  });

  it('counts growth and leaves birthday reminders out of events', () => {
    expect(build().growth).toEqual({ newMembers: 3, firstTime: 3, returning: 1, events: 1 });
  });

  it('keeps a branch leader to their own branch', () => {
    const review = build({ branch: 'Langma' });
    expect(review.branches).toEqual(['Langma']);
    expect(review.money.income).toBe(500);
    expect(review.services.best).toMatchObject({ total: 2 });
    expect(review.people.overall.winners).toMatchObject([{ name: 'Esi' }]);
    expect(JSON.stringify(review)).not.toContain('Ama');
  });

  it('knows when the year is still running and does not compare a part year', () => {
    const running = build({ now: new Date('2026-12-29T12:00:00Z') });
    expect(running.complete).toBe(false);
    expect(running.money.change).toBeNull();
    expect(build().complete).toBe(true);
  });

  it('is empty for a year without records', () => {
    expect(build({ year: 2028 }).isEmpty).toBe(true);
    expect(build().isEmpty).toBe(false);
  });
});

describe('counting people fairly', () => {
  const both = [
    service('2026-02-01', 'All', ['kofi']),
    service('2026-02-08', 'All', ['kofi']),
    service('2026-02-08', 'Mallam', ['ama']),
  ];
  const review = (extra, options) => buildYearReview({ ...sources, attendance: both, ...extra }, { year: 2026, now, ...options });

  it('gives a branch leader the same counts as the all-branches recap', () => {
    const { people } = review({}, { branch: 'Mallam' });
    expect(people.overall.winners).toMatchObject([{ name: 'Kofi', count: 2 }]);
    expect(people.serviceDays).toBe(2);
    expect(people.byBranch[0].ranked.map((p) => [p.name, p.count])).toEqual([['Kofi', 2], ['Ama', 1]]);
  });

  it('lists people without a branch instead of leaving them off every board', () => {
    const { people } = review({ members: [{ id: 'kofi', name: 'Kofi' }, { id: 'ama', name: 'Ama', branch: 'Main' }] });
    expect(people.noBranch.ranked).toMatchObject([{ name: 'Kofi', count: 2 }]);
    expect(people.byBranch.find((b) => b.name === 'Mallam').ranked).toMatchObject([{ name: 'Ama', count: 1 }]);
  });
});

describe('rankAttendees', () => {
  it('shares first place on a tie and keeps people who left the registry', () => {
    const records = [service('2026-01-04', 'Mallam', ['ama', 'gone']), service('2026-01-11', 'Mallam', ['ama', 'gone', 'kofi'])];
    const ranked = rankAttendees(records, members);
    expect(ranked.map((p) => [p.name, p.count, p.rank])).toEqual([['Ama', 2, 1], ['Stored gone', 2, 1], ['Kofi', 1, 3]]);
    expect(ranked[1].branch).toBe('Mallam');
  });

  it('treats a member code and a record id as the same person', () => {
    const registry = [{ id: 'k1', memberId: 'RIC-7', name: 'Kojo', branch: 'Mallam' }];
    const records = [
      { id: '2026-01-04_Mallam', attendees: [{ id: 'k1' }] },
      { id: '2026-01-11_Mallam', attendees: [{ memberId: 'RIC-7', name: 'Kojo' }, null, {}] },
    ];
    expect(rankAttendees(records, registry)).toMatchObject([{ id: 'k1', count: 2 }]);
  });
});

describe('formatNames', () => {
  it('reads naturally for one, two and many winners', () => {
    const people = ['Ama', 'Kofi', 'Esi', 'Yaw'].map((name) => ({ name }));
    expect(formatNames(people.slice(0, 1))).toBe('Ama');
    expect(formatNames(people.slice(0, 2))).toBe('Ama and Kofi');
    expect(formatNames(people.slice(0, 3))).toBe('Ama, Kofi and Esi');
    expect(formatNames(people)).toBe('Ama, Kofi and 2 others');
  });
});
