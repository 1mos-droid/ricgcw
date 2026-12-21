/**
 * Builds the per-service analytics series behind the Graph page: attendance
 * rate against the registry, giving on the service day and anonymous
 * visitor counts.
 *
 * @module components/dashboard/analyticsData
 */

import { safeParseDate } from '../../utils/dateUtils';
import { groupAttendanceByDay, toLocalDayKey } from './dashboardMetrics';

/**
 * @param {{ attendance: object[], transactions: object[], members: object[] }} input
 * @returns {{ points: Array<{ day: string, label: string, members: number, visitors: number, firstTime: number, returning: number, rate: number, giving: number }>, totals: { services: number, averageRate: number, averageCheckIns: number, giving: number, visitors: number, bestDay: object|null } }}
 */
export const buildServiceAnalytics = ({ attendance, transactions, members }) => {
  const registrySize = (members || []).length;
  const givingByDay = new Map();
  (transactions || []).forEach((t) => {
    if (t.type !== 'contribution' || !t.date) return;
    const key = toLocalDayKey(safeParseDate(t.date));
    givingByDay.set(key, (givingByDay.get(key) || 0) + (Number(t.amount) || 0));
  });

  const points = groupAttendanceByDay(attendance).map((d) => ({
    ...d,
    rate: registrySize > 0 ? Math.round((d.members / registrySize) * 100) : 0,
    giving: givingByDay.get(d.day) || 0,
  }));

  const sum = (key) => points.reduce((acc, p) => acc + p[key], 0);
  const bestDay = points.reduce((best, p) => (!best || p.members > best.members ? p : best), null);
  return {
    points,
    totals: {
      services: points.length,
      averageRate: points.length ? Math.round(sum('rate') / points.length) : 0,
      averageCheckIns: points.length ? Math.round(sum('members') / points.length) : 0,
      giving: sum('giving'),
      visitors: sum('visitors'),
      bestDay,
    },
  };
};
