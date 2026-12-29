import { describe, it, expect } from 'vitest';
import {
  filterByYear, getCurrentYear, getRecapSeason, getRecapYear, getRecordYear, listYears, rangeToYear, yearToRange,
} from './yearUtils';

describe('yearUtils', () => {
  it('reads the church (Ghana, UTC) year of a record on both sides of midnight', () => {
    expect(getRecordYear('2026-12-31T23:59:59Z')).toBe(2026);
    expect(getRecordYear('2027-01-01T00:00:00Z')).toBe(2027);
    expect(getRecordYear('2026-12-31')).toBe(2026);
    expect(getRecordYear({ seconds: Date.UTC(2025, 5, 1) / 1000 })).toBe(2025);
    expect(getRecordYear({ toDate: () => new Date('2024-02-01T00:00:00Z') })).toBe(2024);
  });

  it('never assigns undated or broken records to a year', () => {
    expect(getRecordYear(undefined)).toBeNull();
    expect(getRecordYear('')).toBeNull();
    expect(getRecordYear('not a date')).toBeNull();
  });

  it('starts a new year empty and keeps the old one intact', () => {
    const rows = [{ id: 'a', date: '2026-12-31' }, { id: 'b', date: '2027-01-01' }, { id: 'c' }];
    expect(filterByYear(rows, 2026).map((r) => r.id)).toEqual(['a']);
    expect(filterByYear(rows, 2027).map((r) => r.id)).toEqual(['b']);
    expect(filterByYear(rows, 2028)).toEqual([]);
    expect(filterByYear(rows, 'all')).toHaveLength(3);
  });

  it('lists years newest first and always offers the current one', () => {
    const now = new Date('2027-01-02T09:00:00Z');
    expect(listYears(['2025-03-01', '2026-03-01', '2026-04-01', null], now)).toEqual([2027, 2026, 2025]);
    expect(listYears([], now)).toEqual([2027]);
    expect(getCurrentYear(now)).toBe(2027);
  });

  it('round-trips a year through a range value', () => {
    expect(rangeToYear(yearToRange(2026))).toBe(2026);
    expect(rangeToYear('month')).toBeNull();
    expect(rangeToYear('all')).toBeNull();
  });

  it('recaps last year during January and the running year otherwise', () => {
    expect(getRecapYear(new Date('2027-01-10T00:00:00Z'))).toBe(2026);
    expect(getRecapYear(new Date('2026-12-29T00:00:00Z'))).toBe(2026);
    expect(getRecapYear(new Date('2027-02-01T00:00:00Z'))).toBe(2027);
  });

  it('is recap season from mid December to the end of January', () => {
    expect(getRecapSeason(new Date('2026-12-14T00:00:00Z'))).toBeNull();
    expect(getRecapSeason(new Date('2026-12-15T00:00:00Z'))).toEqual({ year: 2026, complete: false });
    expect(getRecapSeason(new Date('2027-01-31T00:00:00Z'))).toEqual({ year: 2026, complete: true });
    expect(getRecapSeason(new Date('2027-02-01T00:00:00Z'))).toBeNull();
  });
});
