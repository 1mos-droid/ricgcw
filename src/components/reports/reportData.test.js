import { describe, it, expect } from 'vitest';
import { buildReport, resolveRange, filterByBranch } from './reportData';

const collections = {
  members: [
    { id: 'm1', name: 'Ama', branch: 'Mallam', createdAt: '2026-03-05T10:00:00Z' },
    { id: 'm2', name: 'Kofi', branch: 'Langma', createdAt: '2026-01-05T10:00:00Z' },
  ],
  transactions: [
    { id: 't1', type: 'contribution', amount: 500, branch: 'Mallam', date: '2026-03-08T12:00:00Z' },
    { id: 't2', type: 'expense', amount: 120, branch: 'Mallam', date: '2026-03-09T12:00:00Z' },
  ],
  attendance: [
    {
      id: '2026-03-08_Mallam', branch: 'Mallam', date: '2026-03-08T12:00:00.000Z',
      attendees: [{ id: 'm1' }, { id: 'm2' }], visitors: { firstTime: 2, returning: 1 },
    },
    { id: '2026-02-01_Langma', branch: 'Langma', date: '2026-02-01T12:00:00.000Z', attendees: [{ id: 'm2' }] },
  ],
  events: [],
};

describe('reportData', () => {
  it('includes anonymous visitor counts in attendance reports', () => {
    const report = buildReport(collections, { type: 'attendance', branch: 'all', range: { preset: 'all' } });
    expect(report.summary.services).toBe(2);
    expect(report.summary.checkedIn).toBe(3);
    expect(report.summary.visitors).toEqual({ firstTime: 2, returning: 1, total: 3 });
    expect(report.attendanceRows[0]).toMatchObject({ checkedIn: 2, firstTime: 2, returning: 1, total: 5 });
  });

  it('scopes by branch and by month', () => {
    const range = { preset: 'month', month: 2, year: 2026 };
    const report = buildReport(collections, { type: 'general', branch: 'Mallam', range });
    expect(report.summary.income).toBe(500);
    expect(report.summary.expenses).toBe(120);
    expect(report.summary.net).toBe(380);
    expect(report.summary.members).toBe(1);
    expect(report.summary.services).toBe(1);
    expect(report.isEmpty).toBe(false);
  });

  it('covers one calendar year at a time', () => {
    const withNextYear = {
      ...collections,
      transactions: [...collections.transactions, { id: 't3', type: 'contribution', amount: 75, branch: 'Mallam', date: '2027-01-01T00:00:00Z' }],
    };
    const now = new Date('2027-01-04T12:00:00Z');
    const fresh = buildReport(withNextYear, { type: 'general', branch: 'all', range: { preset: 'this_year' }, now });
    expect(fresh.summary).toMatchObject({ income: 75, expenses: 0, services: 0 });
    expect(fresh.bounds.label).toBe('2027');
    const last = buildReport(withNextYear, { type: 'general', branch: 'all', range: { preset: 'year', year: 2026 }, now });
    expect(last.summary).toMatchObject({ income: 500, expenses: 120, services: 2 });
    expect(last.bounds.fileLabel).toBe('2026');
  });

  it('reports empty when nothing matches', () => {
    const report = buildReport(collections, { type: 'financial', branch: 'Diaspora', range: { preset: 'all' } });
    expect(report.isEmpty).toBe(true);
  });

  it('normalises the Kokrobetey spelling and resolves custom ranges', () => {
    expect(filterByBranch([{ branch: 'Kokrobetey' }, { branch: 'Mallam' }], 'Kokrobitey')).toHaveLength(1);
    const bounds = resolveRange({ preset: 'custom', from: '2026-03-01', to: '2026-03-31' });
    expect(bounds.start.getMonth()).toBe(2);
    expect(bounds.end.getDate()).toBe(31);
  });
});
