/**
 * Pure helpers that turn raw Firestore collections into dashboard figures.
 * Kept free of React so the bento widgets stay thin and testable.
 *
 * @module components/dashboard/dashboardMetrics
 */

import { format, formatDistanceToNowStrict } from 'date-fns';
import { safeParseDate, getISOStringDate } from '../../utils/dateUtils';
import { getVisitorCounts, getVisitorTotals, parseAttendanceRecordId } from '../../services/attendanceService';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Local calendar day key (YYYY-MM-DD) for a Date.
 * @param {Date} date
 * @returns {string}
 */
export const toLocalDayKey = (date) => (
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
);

/**
 * Formats a cedi amount for display, e.g. `GHC 1,250`.
 * @param {number} amount
 * @returns {string}
 */
export const formatMoney = (amount) => `GHC ${Math.round(Number(amount) || 0).toLocaleString()}`;

/**
 * Compact cedi amount for small KPI tiles, e.g. `GHC 4.9k` or `GHC 1.2M`.
 * Amounts under 1,000 stay whole. Pair with the full value in a `title`.
 * @param {number} amount
 * @returns {string}
 */
export const formatMoneyCompact = (amount) => {
  const value = Number(amount) || 0;
  const abs = Math.abs(value);
  if (abs < 1000) return `GHC ${Math.round(value).toLocaleString()}`;
  const [divisor, suffix] = abs >= 1e6 ? [1e6, 'M'] : [1e3, 'k'];
  const scaled = value / divisor;
  const text = Math.abs(scaled) >= 100 ? String(Math.round(scaled)) : String(Math.round(scaled * 10) / 10);
  return `GHC ${text}${suffix}`;
};

/**
 * Percent change from `previous` to `current`; undefined when there is no base.
 * @param {number} current
 * @param {number} previous
 * @returns {number|undefined}
 */
export const percentChange = (current, previous) => {
  if (!previous) return undefined;
  return ((current - previous) / previous) * 100;
};

/**
 * Service day (YYYY-MM-DD) of an attendance record. Record ids carry the day
 * (`{YYYY-MM-DD}_{branch}`); the stored `date` is noon UTC, so its UTC day matches.
 * @param {object} record - Attendance record.
 * @returns {string|null}
 */
export const getAttendanceDay = (record) => {
  if (!record) return null;
  const parsed = parseAttendanceRecordId(record.id);
  if (parsed) return parsed.day;
  return record.date ? getISOStringDate(record.date) : null;
};

/**
 * Number of checked-in people on a record (visitors are counted separately).
 * @param {object} record - Attendance record.
 * @returns {number}
 */
export const getAttendanceCount = (record) => {
  if (!record) return 0;
  if (Array.isArray(record.attendees)) return record.attendees.length;
  return Number(record.count) || 0;
};

/**
 * Groups attendance records by service day, oldest first.
 * @param {Array<object>} records
 * @returns {Array<{ day: string, label: string, members: number, firstTime: number, returning: number, visitors: number, total: number }>}
 */
export const groupAttendanceByDay = (records) => {
  const byDay = new Map();
  (records || []).forEach((record) => {
    const day = getAttendanceDay(record);
    if (!day) return;
    const entry = byDay.get(day) || { day, members: 0, firstTime: 0, returning: 0 };
    const visitors = getVisitorCounts(record);
    entry.members += getAttendanceCount(record);
    entry.firstTime += visitors.firstTime;
    entry.returning += visitors.returning;
    byDay.set(day, entry);
  });
  return [...byDay.values()]
    .sort((a, b) => a.day.localeCompare(b.day))
    .map((entry) => {
      const visitors = entry.firstTime + entry.returning;
      return {
        ...entry,
        label: format(new Date(`${entry.day}T12:00:00`), 'd MMM'),
        visitors,
        total: entry.members + visitors,
      };
    });
};

/**
 * The Sunday of the current service week (today when today is Sunday).
 * @param {Date} [now]
 * @returns {Date}
 */
export const getServiceSunday = (now = new Date()) => {
  const sunday = new Date(now);
  sunday.setHours(12, 0, 0, 0);
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return sunday;
};

/**
 * Sums `valueFor(item)` into weekly buckets ending with the current week.
 * @param {Array<object>} items
 * @param {{ weeks?: number, now?: Date, dateOf: (item: object) => Date, valueFor?: (item: object) => number }} options
 * @returns {number[]} oldest first
 */
export const buildWeeklySeries = (items, { weeks = 8, now = new Date(), dateOf, valueFor = () => 1 }) => {
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const buckets = Array(weeks).fill(0);
  (items || []).forEach((item) => {
    const date = dateOf(item);
    const time = date && typeof date.getTime === 'function' ? date.getTime() : NaN;
    if (Number.isNaN(time)) return;
    const weeksAgo = Math.floor((end.getTime() - time) / (7 * DAY_MS));
    if (weeksAgo < 0 || weeksAgo >= weeks) return;
    buckets[weeks - 1 - weeksAgo] += valueFor(item);
  });
  return buckets;
};

/**
 * "This Sunday" figures: attendance, anonymous visitor counts and giving for
 * the current service week's Sunday.
 * @param {{ attendance: object[], transactions: object[], now?: Date }} input
 * @returns {{ dayKey: string, isToday: boolean, date: Date, attendance: number, visitors: { firstTime: number, returning: number, total: number }, giving: number, services: number }}
 */
export const getThisSunday = ({ attendance, transactions, now = new Date() }) => {
  const sunday = getServiceSunday(now);
  const dayKey = toLocalDayKey(sunday);
  const records = (attendance || []).filter((record) => getAttendanceDay(record) === dayKey);
  const giving = (transactions || [])
    .filter((t) => t.type === 'contribution' && t.date && toLocalDayKey(safeParseDate(t.date)) === dayKey)
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  return {
    dayKey,
    date: sunday,
    isToday: toLocalDayKey(now) === dayKey,
    attendance: records.reduce((sum, record) => sum + getAttendanceCount(record), 0),
    visitors: getVisitorTotals(records),
    giving,
    services: records.length,
  };
};

/**
 * Contribution and expense totals for a calendar month offset from `now`.
 * @param {object[]} transactions
 * @param {number} [monthOffset] - 0 for this month, -1 for last month.
 * @param {Date} [now]
 * @returns {{ contributions: number, expenses: number }}
 */
export const getMonthTotals = (transactions, monthOffset = 0, now = new Date()) => {
  const target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  return (transactions || []).reduce((acc, t) => {
    if (!t.date) return acc;
    const d = safeParseDate(t.date);
    if (d.getFullYear() !== target.getFullYear() || d.getMonth() !== target.getMonth()) return acc;
    const amount = Number(t.amount) || 0;
    if (t.type === 'contribution') acc.contributions += amount;
    else if (t.type === 'expense') acc.expenses += amount;
    return acc;
  }, { contributions: 0, expenses: 0 });
};

/**
 * Members whose birthday falls within the next `days` days (today included).
 * @param {object[]} members
 * @param {{ now?: Date, days?: number }} [options]
 * @returns {Array<{ id: string, name: string, date: Date, daysAway: number, turning: number|null, branch?: string }>}
 */
export const getUpcomingBirthdays = (members, { now = new Date(), days = 7 } = {}) => {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lookup = new Map();
  for (let d = 0; d <= days; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() + d);
    lookup.set(`${date.getMonth() + 1}-${date.getDate()}`, { date, daysAway: d });
  }
  const results = [];
  (members || []).forEach((member) => {
    if (!member.dob) return;
    const dob = safeParseDate(member.dob);
    if (Number.isNaN(dob.getTime())) return;
    const hit = lookup.get(`${dob.getMonth() + 1}-${dob.getDate()}`);
    if (!hit) return;
    const turning = hit.date.getFullYear() - dob.getFullYear();
    results.push({
      id: member.id,
      name: member.name || 'Member',
      branch: member.branch,
      date: hit.date,
      daysAway: hit.daysAway,
      turning: turning > 0 && turning < 120 ? turning : null,
    });
  });
  return results.sort((a, b) => a.daysAway - b.daysAway || a.name.localeCompare(b.name));
};

/**
 * True for auto-generated birthday reminder events.
 * @param {object} event
 * @returns {boolean}
 */
export const isBirthdayEvent = (event) => Boolean(
  event?.name && (event.name.includes('🎂') || event.name.toLowerCase().includes('birthday')),
);

/**
 * Keeps events that have not finished yet. Birthday reminders count as
 * 10:30 events; events without a time stay listed until the end of their day.
 * @param {object[]} events
 * @param {Date} [now]
 * @returns {object[]} sorted soonest first
 */
export const filterUpcomingEvents = (events, now = new Date()) => (events || [])
  .filter((event) => {
    if (!event.date) return false;
    const isBirthday = isBirthdayEvent(event);
    const eventDateStr = getISOStringDate(event.date);
    const eventTime = event.time && (!isBirthday || event.time !== '00:00') ? event.time : (isBirthday ? '10:30' : (event.time || '00:00'));
    const eventDateTime = new Date(`${eventDateStr}T${eventTime}`);
    if (Number.isNaN(eventDateTime.getTime())) {
      const justDate = safeParseDate(event.date);
      if (isBirthday) justDate.setHours(10, 30, 0, 0);
      else justDate.setHours(23, 59, 59, 999);
      return justDate >= now;
    }
    return eventDateTime >= now;
  })
  .sort((a, b) => safeParseDate(a.date) - safeParseDate(b.date));

const newestFirst = (items, dateOf, limit) => [...(items || [])]
  .filter((item) => dateOf(item))
  .sort((a, b) => safeParseDate(dateOf(b)) - safeParseDate(dateOf(a)))
  .slice(0, limit);

/**
 * Recent activity across members, giving and events, newest first.
 * @param {{ members: object[], transactions: object[], events: object[], limit?: number, now?: Date }} input
 * @returns {Array<{ id: string, type: 'member'|'transaction'|'event', title: string, detail: string, date: Date, when: string }>}
 */
export const buildRecentActivity = ({ members, transactions, events, limit = 7, now = new Date() }) => {
  const items = [
    ...newestFirst(members, (m) => m.createdAt, limit).map((m) => ({
      id: `m-${m.id}`, type: 'member', title: m.name || 'New member', detail: `Joined${m.branch ? ` · ${m.branch}` : ''}`, date: safeParseDate(m.createdAt),
    })),
    ...newestFirst(transactions, (t) => t.date, limit).map((t) => ({
      id: `t-${t.id}`,
      type: 'transaction',
      title: `${t.category || (t.type === 'expense' ? 'Expense' : 'Gift')} · ${formatMoney(t.amount)}`,
      detail: `${t.type === 'expense' ? 'Expense recorded' : 'Giving recorded'}${t.branch ? ` · ${t.branch}` : ''}`,
      date: safeParseDate(t.date),
    })),
    ...newestFirst((events || []).filter((e) => !isBirthdayEvent(e)), (e) => e.createdAt, limit).map((e) => ({
      id: `e-${e.id}`, type: 'event', title: e.name || 'Event', detail: 'Event scheduled', date: safeParseDate(e.createdAt),
    })),
  ];
  return items
    .filter((item) => item.date <= new Date(now.getTime() + DAY_MS))
    .sort((a, b) => b.date - a.date)
    .slice(0, limit)
    .map((item) => ({ ...item, when: formatDistanceToNowStrict(item.date, { addSuffix: true }) }));
};

/**
 * Member and giving totals per campus. Ledger entries store their campus in
 * `category`; older ones may use `branch`.
 * @param {object[]} members
 * @param {object[]} transactions
 * @param {string[]} branches
 * @returns {Array<{ name: string, members: number, giving: number }>}
 */
export const buildBranchBreakdown = (members, transactions, branches) => {
  const counts = Object.fromEntries(branches.map((b) => [b, { name: b, members: 0, giving: 0 }]));
  (members || []).forEach((m) => { if (counts[m.branch]) counts[m.branch].members += 1; });
  (transactions || []).forEach((t) => {
    const campus = counts[t.branch] || counts[t.category];
    if (t.type === 'contribution' && campus) campus.giving += Number(t.amount) || 0;
  });
  return branches.map((b) => counts[b]);
};
