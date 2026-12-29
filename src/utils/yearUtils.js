/**
 * Calendar-year helpers. Church totals run from 1 January to 31 December and
 * start again from zero; nothing is moved or deleted, each view simply counts
 * the records dated in the year it is showing.
 *
 * Years are read in UTC, which is Ghana time, so a gift dated 1 January never
 * slips into the old year for someone viewing from another time zone.
 *
 * @module utils/yearUtils
 */

import { safeParseDate } from './dateUtils';

const RANGE_PREFIX = 'year:';

/**
 * Year a date value falls in. Unlike safeParseDate, a missing or unreadable
 * date gives null instead of today, so undated records never inflate the
 * current year.
 * @param {string|Date|object|null|undefined} value
 * @returns {number|null}
 */
export const getRecordYear = (value) => {
  if (!value) return null;
  const isTimestamp = typeof value === 'object' && (typeof value.toDate === 'function' || 'seconds' in value);
  const date = isTimestamp ? safeParseDate(value) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.getUTCFullYear();
};

/**
 * @param {Date} [now]
 * @returns {number}
 */
export const getCurrentYear = (now = new Date()) => now.getUTCFullYear();

/**
 * Keeps the items dated in `year`; 'all' keeps everything.
 * @param {object[]} items
 * @param {number|'all'} year
 * @param {(item: object) => any} [dateOf]
 * @returns {object[]}
 */
export const filterByYear = (items, year, dateOf = (item) => item.date) => {
  if (year === 'all') return items || [];
  return (items || []).filter((item) => getRecordYear(dateOf(item)) === year);
};

/**
 * Years that hold records, newest first. The current year is always included,
 * so a brand new year can be opened before anything is recorded in it.
 * @param {Array<any>} dates
 * @param {Date} [now]
 * @returns {number[]}
 */
export const listYears = (dates, now = new Date()) => {
  const years = new Set([getCurrentYear(now)]);
  (dates || []).forEach((value) => {
    const year = getRecordYear(value);
    if (year !== null) years.add(year);
  });
  return [...years].sort((a, b) => b - a);
};

/**
 * Encodes a year as a value for range selects that also offer rolling ranges.
 * @param {number} year
 * @returns {string}
 */
export const yearToRange = (year) => `${RANGE_PREFIX}${year}`;

/**
 * Year held by a range value, or null when it is a rolling range or "all".
 * @param {string} range
 * @returns {number|null}
 */
export const rangeToYear = (range) => (
  String(range).startsWith(RANGE_PREFIX) ? Number(String(range).slice(RANGE_PREFIX.length)) : null
);

/**
 * Year a recap should open on: January looks back at the year just finished.
 * @param {Date} [now]
 * @returns {number}
 */
export const getRecapYear = (now = new Date()) => (
  now.getUTCMonth() === 0 ? getCurrentYear(now) - 1 : getCurrentYear(now)
);

/**
 * Whether the dashboard should invite leaders to the recap: 15 December to
 * 31 January. `complete` is false while the year is still running.
 * @param {Date} [now]
 * @returns {{ year: number, complete: boolean }|null}
 */
export const getRecapSeason = (now = new Date()) => {
  const month = now.getUTCMonth();
  if (month === 0) return { year: getCurrentYear(now) - 1, complete: true };
  if (month === 11 && now.getUTCDate() >= 15) return { year: getCurrentYear(now), complete: false };
  return null;
};
