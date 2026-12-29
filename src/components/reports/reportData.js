/**
 * Pure report-building helpers: scope filters (branch, date range), section
 * rows and summary figures. Attendance rows carry anonymous visitor counts
 * (first-time / returning), never visitor identities.
 *
 * @module components/reports/reportData
 */

import { format } from 'date-fns';
import { safeParseDate } from '../../utils/dateUtils';
import { getCurrentYear, getRecordYear } from '../../utils/yearUtils';
import { getVisitorCounts, getVisitorTotals, parseAttendanceRecordId } from '../../services/attendanceService';

export const REPORT_TYPES = [
  { id: 'general', title: 'General', description: 'Giving, members, attendance and events together.' },
  { id: 'financial', title: 'Financial', description: 'Income, expenses and net balance.' },
  { id: 'members', title: 'Membership', description: 'Registry of members who joined in range.' },
  { id: 'attendance', title: 'Attendance', description: 'Services, check-ins and visitor counts.' },
];

export const BRANCHES = ['Mallam', 'Langma', 'Kokrobitey', 'Diaspora'];

export const RANGE_PRESETS = [
  { id: 'this_year', label: 'This year' },
  { id: 'year', label: 'Pick a year' },
  { id: 'this_month', label: 'This month' },
  { id: 'last_month', label: 'Last month' },
  { id: 'last_90', label: 'Last 90 days' },
  { id: 'month', label: 'Pick a month' },
  { id: 'custom', label: 'Custom dates' },
  { id: 'all', label: 'All time' },
];

export const MONTHS = Array.from({ length: 12 }, (_, i) => ({ value: i, label: format(new Date(2024, i, 1), 'MMMM') }));

/** Which collections each report type includes. */
export const SECTIONS_BY_TYPE = {
  general: ['financial', 'members', 'attendance', 'events'],
  financial: ['financial'],
  members: ['members'],
  attendance: ['attendance'],
};

/**
 * Normalises branch names for comparison (case, spacing, Kokrobetey spelling).
 * @param {string} branch
 * @returns {string}
 */
export const normalizeBranch = (branch) => String(branch || '').trim().toLowerCase().replace('kokrobetey', 'kokrobitey');

const branchOf = (item) => item.branch || parseAttendanceRecordId(item.id)?.branch || item.category;

/**
 * Keeps items belonging to `branch` ('all' keeps everything).
 * @param {object[]} items
 * @param {string} branch
 * @returns {object[]}
 */
export const filterByBranch = (items, branch) => {
  if (!branch || branch === 'all') return items || [];
  const target = normalizeBranch(branch);
  return (items || []).filter((item) => normalizeBranch(branchOf(item)) === target);
};

/**
 * Resolves the range controls into concrete bounds.
 * @param {{ preset: string, month?: number, year?: number, from?: string, to?: string }} range
 * @param {Date} [now]
 * @returns {{ start: Date|null, end: Date|null, year?: number, label: string, fileLabel: string }}
 */
export const resolveRange = (range, now = new Date()) => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const endOfDay = (d) => { const e = new Date(d); e.setHours(23, 59, 59, 999); return e; };
  const monthBounds = (year, month) => ({ start: new Date(year, month, 1), end: endOfDay(new Date(year, month + 1, 0)) });
  const fmt = (d) => format(d, 'd MMM yyyy');
  switch (range?.preset) {
    case 'this_month': {
      const b = monthBounds(y, m);
      return { ...b, label: format(b.start, 'MMMM yyyy'), fileLabel: format(b.start, 'MMMM_yyyy') };
    }
    case 'last_month': {
      const b = monthBounds(y, m - 1);
      return { ...b, label: format(b.start, 'MMMM yyyy'), fileLabel: format(b.start, 'MMMM_yyyy') };
    }
    case 'month': {
      const b = monthBounds(Number(range.year ?? y), Number(range.month ?? m));
      return { ...b, label: format(b.start, 'MMMM yyyy'), fileLabel: format(b.start, 'MMMM_yyyy') };
    }
    case 'last_90': {
      const start = new Date(y, m, now.getDate() - 89);
      return { start, end: endOfDay(now), label: `${fmt(start)} – ${fmt(now)}`, fileLabel: `last_90_days_${format(now, 'yyyy-MM-dd')}` };
    }
    case 'this_year':
    case 'year': {
      const year = range.preset === 'year' ? Number(range.year ?? y) : getCurrentYear(now);
      return { start: new Date(year, 0, 1), end: endOfDay(new Date(year, 11, 31)), year, label: String(year), fileLabel: String(year) };
    }
    case 'custom': {
      const start = range.from ? new Date(`${range.from}T00:00:00`) : null;
      const end = range.to ? endOfDay(new Date(`${range.to}T00:00:00`)) : null;
      const label = start || end ? `${start ? fmt(start) : 'Start'} – ${end ? fmt(end) : 'Today'}` : 'All time';
      return { start, end, label, fileLabel: `${range.from || 'start'}_to_${range.to || 'today'}` };
    }
    default:
      return { start: null, end: null, label: 'All time', fileLabel: format(now, 'yyyy-MM-dd') };
  }
};

/**
 * Keeps items whose `date` (or `createdAt`) falls inside the bounds. Whole
 * years use the shared year rule so reports agree with every other page.
 * @param {object[]} items
 * @param {{ start: Date|null, end: Date|null, year?: number }} bounds
 * @returns {object[]}
 */
export const filterByRange = (items, { start, end, year }) => {
  if (year) return (items || []).filter((item) => getRecordYear(item.date || item.createdAt) === year);
  if (!start && !end) return items || [];
  return (items || []).filter((item) => {
    const d = safeParseDate(item.date || item.createdAt || 0);
    return (!start || d >= start) && (!end || d <= end);
  });
};

const byDateDesc = (a, b) => safeParseDate(b.date || b.createdAt) - safeParseDate(a.date || a.createdAt);

/**
 * Flat attendance rows with anonymous visitor counts.
 * @param {object[]} records
 * @returns {Array<{ id: string, date: string, branch: string, checkedIn: number, firstTime: number, returning: number, visitors: number, total: number }>}
 */
export const buildAttendanceRows = (records) => [...(records || [])].sort(byDateDesc).map((record) => {
  const { firstTime, returning } = getVisitorCounts(record);
  const checkedIn = Array.isArray(record.attendees) ? record.attendees.length : Number(record.count) || 0;
  return {
    id: record.id,
    date: format(safeParseDate(record.date), 'yyyy-MM-dd'),
    branch: branchOf(record) || '—',
    checkedIn,
    firstTime,
    returning,
    visitors: firstTime + returning,
    total: checkedIn + firstTime + returning,
  };
});

/**
 * Builds the scoped report: section rows plus summary figures.
 * @param {{ members: object[], transactions: object[], attendance: object[], events: object[] }} collections
 * @param {{ type: string, branch: string, range: object, now?: Date }} options
 * @returns {object}
 */
export const buildReport = (collections, { type, branch, range, now = new Date() }) => {
  const bounds = resolveRange(range, now);
  const scope = (items) => filterByRange(filterByBranch(items, branch), bounds);
  const sections = SECTIONS_BY_TYPE[type] || SECTIONS_BY_TYPE.general;
  const has = (key) => sections.includes(key);

  const financial = has('financial') ? scope(collections.transactions).sort(byDateDesc) : [];
  const members = has('members') ? scope(collections.members) : [];
  const attendance = has('attendance') ? scope(collections.attendance) : [];
  const events = has('events') ? scope(collections.events).sort(byDateDesc) : [];

  const income = financial.filter((t) => t.type === 'contribution');
  const expenses = financial.filter((t) => t.type === 'expense');
  const sum = (list) => list.reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const attendanceRows = buildAttendanceRows(attendance);
  const checkedIn = attendanceRows.reduce((acc, r) => acc + r.checkedIn, 0);

  return {
    type,
    sections,
    bounds,
    financial,
    income,
    expenses,
    members,
    attendance,
    attendanceRows,
    events,
    summary: {
      income: sum(income),
      expenses: sum(expenses),
      net: sum(income) - sum(expenses),
      members: members.length,
      services: attendanceRows.length,
      checkedIn,
      averageAttendance: attendanceRows.length ? Math.round(checkedIn / attendanceRows.length) : 0,
      visitors: getVisitorTotals(attendance),
      events: events.length,
    },
    isEmpty: [financial, members, attendance, events].every((list) => list.length === 0),
  };
};

/**
 * Spreadsheet-safe copy of a record: nested objects and arrays become text,
 * Firestore timestamps become ISO strings.
 * @param {object} record
 * @returns {object}
 */
export const flattenRecord = (record) => Object.fromEntries(Object.entries(record || {}).map(([key, value]) => {
  if (value && typeof value === 'object') {
    if (typeof value.toDate === 'function') return [key, value.toDate().toISOString()];
    if ('seconds' in value) return [key, safeParseDate(value).toISOString()];
    return [key, Array.isArray(value) ? value.map((v) => (typeof v === 'object' ? v?.name || v?.id || JSON.stringify(v) : v)).join(', ') : JSON.stringify(value)];
  }
  return [key, value];
}));
