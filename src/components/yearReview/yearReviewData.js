/**
 * Pure helpers behind the year in review: one calendar year of giving and
 * attendance, plus who came most often in each branch and overall.
 *
 * @module components/yearReview/yearReviewData
 */

import { format } from 'date-fns';
import { filterByYear, getCurrentYear, getRecordYear } from '../../utils/yearUtils';
import { parseAttendanceRecordId } from '../../services/attendanceService';
import { createAttendeeResolver } from '../../utils/attendeeCounts';
import { getAttendanceDay, groupAttendanceByDay, isBirthdayEvent } from '../dashboard/dashboardMetrics';
import { percentChange, summarise, yearSeries } from '../finance/financeUtils';
import { BRANCHES, filterByBranch, normalizeBranch } from '../reports/reportData';

const canonicalBranch = (value) => {
  const wanted = normalizeBranch(value);
  return BRANCHES.find((name) => normalizeBranch(name) === wanted) || String(value || '').trim();
};

/** First of `values` that names a real branch; '' when none does. */
const pickBranch = (...values) => values.map(canonicalBranch).find((name) => BRANCHES.includes(name)) || '';

/** Highest of `items` by `valueOf`; the earliest wins a tie. Null when all are zero. */
const highest = (items, valueOf) => items.reduce(
  (best, item) => (valueOf(item) > (best ? valueOf(best) : 0) ? item : best),
  null,
);

/** Numbers a list already sorted by count; equal counts share a rank (1, 1, 3). */
const withRanks = (sorted) => {
  let rank = 0;
  return sorted.map((person, index) => {
    if (index === 0 || person.count !== sorted[index - 1].count) rank = index + 1;
    return { ...person, rank };
  });
};

/**
 * Ranks people by the number of service days they attended. Two campuses on
 * one day count once. A person belongs to the branch on their registry
 * profile, or failing that the one stored with their check-ins ('' when neither
 * names a branch). Equal counts share a rank.
 * @param {object[]} records - Attendance records of the period.
 * @param {object[]} members - Member registry.
 * @returns {Array<{ id: string, name: string, branch: string, count: number, rank: number, days: string[] }>}
 */
export const rankAttendees = (records, members) => {
  const resolve = createAttendeeResolver(members);
  const people = new Map();
  (records || []).forEach((record) => {
    const day = getAttendanceDay(record);
    if (!day) return;
    (record.attendees || []).forEach((attendee) => {
      const reference = attendee?.id || attendee?.memberId || attendee?.name;
      if (!reference) return;
      const member = resolve(attendee);
      const id = String(member?.id || reference);
      if (!people.has(id)) {
        people.set(id, {
          id,
          name: member?.name || attendee.name || 'Unnamed member',
          branch: '',
          days: new Set(),
        });
      }
      const person = people.get(id);
      person.branch ||= pickBranch(member?.branch, attendee.branch, record.branch, parseAttendanceRecordId(record.id)?.branch);
      person.days.add(day);
    });
  });

  const sorted = [...people.values()]
    .map((person) => ({ ...person, days: [...person.days].sort(), count: person.days.size }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return withRanks(sorted);
};

/** A leaderboard: everyone in order, plus whoever shares first place. */
const toBoard = (people) => {
  const ranked = withRanks(people);
  return { ranked, winners: ranked.filter((person) => person.rank === 1) };
};

/**
 * Winners as a readable phrase, e.g. "Ama, Kofi and 2 others".
 * @param {Array<{ name: string }>} people
 * @returns {string}
 */
export const formatNames = (people) => {
  const names = people.map((person) => person.name);
  if (names.length > 3) return `${names[0]}, ${names[1]} and ${names.length - 2} others`;
  if (names.length < 2) return names[0] || '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
};

/**
 * Builds the whole recap for one year.
 * @param {{ members: object[], transactions: object[], attendance: object[], events: object[] }} sources
 * @param {{ year: number, branch?: string, now?: Date }} options - `branch` limits the recap to one branch.
 * @returns {object}
 */
export const buildYearReview = (sources, { year, branch = 'all', now = new Date() }) => {
  const branches = branch === 'all' ? BRANCHES : [canonicalBranch(branch)];
  const complete = year < getCurrentYear(now);
  const ledger = filterByBranch(sources.transactions, branch);
  const transactions = filterByYear(ledger, year);
  const members = filterByBranch(sources.members, branch);
  const events = filterByYear(filterByBranch(sources.events, branch), year).filter((event) => !isBirthdayEvent(event));
  const allAttendance = (sources.attendance || []).filter((record) => getRecordYear(getAttendanceDay(record)) === year);
  const attendance = filterByBranch(allAttendance, branch);

  // --- Money ---
  const totals = summarise(transactions);
  const previousIncome = summarise(filterByYear(ledger, year - 1)).income;
  const months = yearSeries(transactions, year);
  const byBranch = branches.map((name) => ({ name, income: summarise(filterByBranch(transactions, name)).income }));
  const unassigned = totals.income - byBranch.reduce((sum, b) => sum + b.income, 0);
  if (unassigned > 0.005) byBranch.push({ name: 'Other', income: unassigned });

  // --- Services ---
  const days = groupAttendanceByDay(attendance);
  const servicesByBranch = branches.map((name) => {
    const own = groupAttendanceByDay(filterByBranch(attendance, name));
    return { name, count: own.length, best: highest(own, (d) => d.total) };
  });

  // --- People --- Counted over every record, because a branch's people are also
  // checked in on "All" records and at other campuses. A branch leader then sees
  // only their own people.
  const everyone = rankAttendees(allAttendance, sources.members)
    .filter((person) => branch === 'all' || person.branch === branches[0]);
  const serviceDays = new Set([...days.map((d) => d.day), ...everyone.flatMap((person) => person.days)]).size;
  const sumDays = (key) => days.reduce((sum, d) => sum + d[key], 0);
  return {
    year,
    complete,
    branches,
    money: {
      income: totals.income,
      expense: totals.expense,
      net: totals.balance,
      gifts: totals.incomeCount,
      previousIncome,
      change: complete ? percentChange(totals.income, previousIncome) : null,
      months,
      bestMonth: highest(months, (m) => m.income),
      byBranch,
    },
    services: {
      count: days.length,
      days,
      average: days.length ? Math.round(sumDays('total') / days.length) : 0,
      best: highest(days, (d) => d.total),
      byBranch: servicesByBranch,
    },
    people: {
      overall: toBoard(everyone),
      serviceDays,
      byBranch: branches.map((name) => ({ name, ...toBoard(everyone.filter((person) => person.branch === name)) })),
      noBranch: toBoard(everyone.filter((person) => !person.branch)),
    },
    growth: {
      newMembers: filterByYear(members, year, (m) => m.createdAt).length,
      firstTime: sumDays('firstTime'),
      returning: sumDays('returning'),
      events: events.length,
    },
    isEmpty: transactions.length === 0 && attendance.length === 0 && everyone.length === 0,
  };
};

/**
 * Story cards worth showing for a recap, in order. Cards without data are
 * left out, and the branch-by-branch ones only appear with several branches.
 * @param {object} review - From buildYearReview().
 * @returns {Array<{ id: string, tone: 'ink'|'green'|'gold'|'paper' }>}
 */
export const getStoryCards = (review) => {
  const { money, services, people, growth, branches } = review;
  const several = branches.length > 1;
  return [
    { id: 'intro', tone: 'ink', show: true },
    { id: 'income', tone: 'green', show: money.income > 0 },
    { id: 'months', tone: 'paper', show: Boolean(money.bestMonth) },
    { id: 'highest', tone: 'ink', show: Boolean(services.best) },
    { id: 'highestByBranch', tone: 'paper', show: several && Boolean(services.best) },
    { id: 'peopleByBranch', tone: 'green', show: several && people.overall.winners.length > 0 },
    { id: 'champion', tone: 'gold', show: people.overall.winners.length > 0 },
    { id: 'growth', tone: 'paper', show: growth.newMembers + growth.firstTime + growth.events > 0 },
    { id: 'summary', tone: 'ink', show: true },
  ].filter((card) => card.show).map(({ id, tone }) => ({ id, tone }));
};

/**
 * Long form of a service day, e.g. "Sunday 12 April".
 * @param {string} day - YYYY-MM-DD.
 * @returns {string}
 */
export const formatServiceDay = (day) => format(new Date(`${day}T12:00:00`), 'EEEE d MMMM');

/**
 * Counted noun, e.g. "1 service", "1,204 services".
 * @param {number} count
 * @param {string} noun
 * @returns {string}
 */
export const plural = (count, noun) => `${count.toLocaleString()} ${noun}${count === 1 ? '' : 's'}`;
