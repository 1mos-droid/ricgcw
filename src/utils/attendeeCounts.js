/**
 * One way of counting how often a person came, shared by member profiles and
 * the year in review so the two can never disagree.
 *
 * @module utils/attendeeCounts
 */

import { getAttendanceDay } from '../components/dashboard/dashboardMetrics';

const nameKey = (value) => String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();

/**
 * Builds a lookup from a stored check-in to the member it belongs to.
 *
 * The registry id decides. A check-in from a profile that no longer exists goes
 * to the member of that name (the registry refuses duplicate names), so someone
 * who was removed and added again keeps their services. Member codes (M012) are
 * reused after a deletion or a renumbering, so on their own they only count when
 * the check-in has no name; otherwise one person would collect another's.
 * @param {object[]} members - Member registry; needs `id`, `name`, `memberId`.
 * @returns {(attendee: object) => object|null} Null when nobody matches.
 */
export const createAttendeeResolver = (members) => {
  const byId = new Map();
  const byCode = new Map();
  const byName = new Map();
  const add = (map, key, member) => { if (key) map.set(key, [...(map.get(key) || []), member]); };
  (members || []).forEach((member) => {
    if (!member?.id) return;
    byId.set(String(member.id), member);
    add(byCode, String(member.memberId || ''), member);
    add(byName, nameKey(member.name), member);
  });

  return (attendee) => {
    if (!attendee) return null;
    const references = [attendee.id, attendee.memberId].filter(Boolean).map(String);
    const direct = references.find((reference) => byId.has(reference));
    if (direct) return byId.get(direct);
    const holders = [...new Set(references.flatMap((reference) => byCode.get(reference) || []))];
    const name = nameKey(attendee.name);
    if (!name) return holders.length === 1 ? holders[0] : null;
    const namesakes = byName.get(name) || [];
    if (namesakes.length === 1) return namesakes[0];
    return namesakes.find((member) => holders.includes(member)) || null;
  };
};

/**
 * The service days one member attended, newest first. Two records on one day
 * (an "All" record beside a branch one, or two campuses) are one day.
 * @param {object[]} records - Attendance records.
 * @param {object} member
 * @param {object[]} [registry] - All members, to tell people sharing a code apart.
 * @returns {Array<{ day: string, records: object[] }>}
 */
export const getMemberServiceDays = (records, member, registry = []) => {
  const resolve = createAttendeeResolver([...registry.filter((entry) => entry.id !== member.id), member]);
  const days = new Map();
  (records || []).forEach((record) => {
    const day = getAttendanceDay(record);
    if (!day || !(record.attendees || []).some((attendee) => resolve(attendee)?.id === member.id)) return;
    days.set(day, [...(days.get(day) || []), record]);
  });
  return [...days].map(([day, dayRecords]) => ({ day, records: dayRecords })).sort((a, b) => b.day.localeCompare(a.day));
};
