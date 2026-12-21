import { describe, it, expect } from 'vitest';
import { buildWeeklySeries, formatMoneyCompact } from './dashboardMetrics';

describe('buildWeeklySeries', () => {
  const now = new Date('2026-12-20T12:00:00');
  const dateOf = (item) => new Date(item.date);

  // Regression: the default per-item value must apply when no value reader is
  // passed (an option named `valueOf` resolved to Object.prototype.valueOf).
  it('counts items when no value reader is given', () => {
    const items = [{ date: '2026-12-19' }, { date: '2026-12-18' }, { date: '2026-12-10' }];
    expect(buildWeeklySeries(items, { weeks: 3, now, dateOf })).toEqual([0, 1, 2]);
  });

  it('sums the supplied value reader and ignores out-of-range dates', () => {
    const items = [{ date: '2026-12-19', amount: 50 }, { date: '2026-12-19', amount: 25 }, { date: '2025-01-01', amount: 999 }];
    expect(buildWeeklySeries(items, { weeks: 2, now, dateOf, valueFor: (t) => t.amount })).toEqual([0, 75]);
  });
});

describe('formatMoneyCompact', () => {
  it('keeps small amounts whole and abbreviates thousands and millions', () => {
    expect(formatMoneyCompact(950)).toBe('GHC 950');
    expect(formatMoneyCompact(4900)).toBe('GHC 4.9k');
    expect(formatMoneyCompact(81940)).toBe('GHC 81.9k');
    expect(formatMoneyCompact(250000)).toBe('GHC 250k');
    expect(formatMoneyCompact(1250000)).toBe('GHC 1.3M');
    expect(formatMoneyCompact(null)).toBe('GHC 0');
  });
});
