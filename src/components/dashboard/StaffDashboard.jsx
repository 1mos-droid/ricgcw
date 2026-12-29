import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ScanLine, UserPlus, HandCoins, CalendarPlus, Users, LineChart, Wallet, Receipt } from 'lucide-react';
import StatCard from '../page/StatCard';
import DashboardGreeting from './DashboardGreeting';
import QuickActions from './QuickActions';
import ThisSundayStrip from './ThisSundayStrip';
import AttendanceTrendCard from './AttendanceTrendCard';
import UpcomingEventsCard from './UpcomingEventsCard';
import BirthdaysCard from './BirthdaysCard';
import ActivityCard from './ActivityCard';
import AttentionCard from './AttentionCard';
import VolunteerRosterCard from './VolunteerRosterCard';
import BranchBreakdownCard from './BranchBreakdownCard';
import RecapBanner from '../yearReview/RecapBanner';
import {
  buildBranchBreakdown, buildRecentActivity, buildWeeklySeries, formatMoney, formatMoneyCompact, getMonthTotals,
  getThisSunday, getUpcomingBirthdays, groupAttendanceByDay, isBirthdayEvent, percentChange,
} from './dashboardMetrics';
import { getPendingAudit, getSafetyStatus, getVolunteerSlots } from './operationsMetrics';
import { safeParseDate } from '../../utils/dateUtils';
import { filterByYear, getCurrentYear } from '../../utils/yearUtils';
import './dashboard.css';

const BRANCHES = ['Mallam', 'Kokrobitey', 'Langma', 'Diaspora'];
const WORKSPACE_LABELS = { main: 'Main sanctuary', youth: 'Youth ministry', children: "Children's court" };

// Compact figure for small KPI tiles; the full amount is the hover/AT title.
const moneyTile = (amount) => <span title={formatMoney(amount)}>{formatMoneyCompact(amount)}</span>;

const ACTIONS = [
  { label: 'Check in', icon: ScanLine, to: '/attendance', primary: true },
  { label: 'Add member', icon: UserPlus, to: '/members?action=new' },
  { label: 'Record giving', icon: HandCoins, to: '/financials?action=new' },
  { label: 'New event', icon: CalendarPlus, to: '/events?action=new' },
];

/**
 * Admin and staff home: greeting, quick actions, the "This Sunday" strip,
 * KPI cards with sparklines and a bento of trend, calendar, birthdays,
 * activity and operations cards.
 *
 * `data` is the raw collections; `scoped` is the same data after the
 * workspace filter (attendance is not workspace-scoped).
 */
export default function StaffDashboard({ user, userRole, workspace, data, scoped, loading }) {
  const navigate = useNavigate();

  const figures = useMemo(() => {
    const now = new Date();
    const contributionsOnly = scoped.transactions.filter((t) => t.type === 'contribution');
    const expensesOnly = scoped.transactions.filter((t) => t.type === 'expense');
    const thisMonth = getMonthTotals(scoped.transactions, 0, now);
    const lastMonth = getMonthTotals(scoped.transactions, -1, now);
    const days = groupAttendanceByDay(scoped.attendance);
    const latest = days[days.length - 1];
    const previous = days[days.length - 2];

    const memberSpark = buildWeeklySeries(scoped.members, { weeks: 8, now, dateOf: (m) => (m.createdAt ? safeParseDate(m.createdAt) : null) });
    const joinedBefore = scoped.members.length - memberSpark.reduce((a, b) => a + b, 0);
    const cumulativeMembers = memberSpark.reduce((acc, n) => [...acc, (acc[acc.length - 1] ?? joinedBefore) + n], []);
    const membersMonthAgo = scoped.members.filter((m) => m.createdAt && safeParseDate(m.createdAt) <= new Date(now.getTime() - 30 * 86400000)).length;

    return {
      days,
      members: {
        value: scoped.members.length,
        spark: cumulativeMembers,
        delta: percentChange(scoped.members.length, membersMonthAgo),
      },
      attendance: {
        value: latest ? latest.members : 0,
        spark: days.slice(-8).map((d) => d.members),
        delta: latest && previous ? percentChange(latest.members, previous.members) : undefined,
        footnote: latest ? `Latest service · ${latest.label}` : 'No services yet',
      },
      giving: {
        value: thisMonth.contributions,
        spark: buildWeeklySeries(contributionsOnly, { weeks: 8, now, dateOf: (t) => (t.date ? safeParseDate(t.date) : null), valueFor: (t) => Number(t.amount) || 0 }),
        delta: percentChange(thisMonth.contributions, lastMonth.contributions),
      },
      expenses: {
        value: thisMonth.expenses,
        spark: buildWeeklySeries(expensesOnly, { weeks: 8, now, dateOf: (t) => (t.date ? safeParseDate(t.date) : null), valueFor: (t) => Number(t.amount) || 0 }),
        delta: percentChange(thisMonth.expenses, lastMonth.expenses),
      },
      sunday: getThisSunday({ attendance: scoped.attendance, transactions: scoped.transactions, now }),
    };
  }, [scoped]);

  const calendarEvents = useMemo(() => scoped.events.filter((e) => !isBirthdayEvent(e)), [scoped.events]);
  const birthdays = useMemo(() => getUpcomingBirthdays(scoped.members), [scoped.members]);
  const activities = useMemo(() => buildRecentActivity(scoped), [scoped]);
  const slots = useMemo(() => getVolunteerSlots(calendarEvents, data.members), [calendarEvents, data.members]);
  const volunteers = useMemo(() => ({ total: slots.length, assigned: slots.filter((s) => s.status === 'Assigned').length }), [slots]);
  const audit = useMemo(() => getPendingAudit(data.transactions, user?.email), [data.transactions, user?.email]);
  const safety = useMemo(() => getSafetyStatus(data.members, scoped.attendance), [data.members, scoped.attendance]);
  const year = getCurrentYear();
  const branches = useMemo(() => buildBranchBreakdown(data.members, filterByYear(data.transactions, year), BRANCHES), [data.members, data.transactions, year]);

  const firstName = user?.name?.split(' ')[0] || (userRole === 'admin' ? 'Administrator' : null);

  return (
    <div className="db-page">
      <DashboardGreeting
        name={firstName}
        context={WORKSPACE_LABELS[workspace] || workspace}
        actions={<QuickActions actions={ACTIONS} />}
      />

      <RecapBanner />

      <ThisSundayStrip sunday={figures.sunday} volunteers={volunteers} loading={loading} />

      <div className="db-kpis db-enter">
        <StatCard
          label="Members"
          value={figures.members.value.toLocaleString()}
          icon={Users}
          tone="brand"
          spark={figures.members.spark}
          delta={figures.members.delta}
          deltaLabel="vs 30 days ago"
          loading={loading}
          onClick={() => navigate('/members')}
        />
        <StatCard
          label="Attendance"
          value={figures.attendance.value.toLocaleString()}
          icon={LineChart}
          spark={figures.attendance.spark}
          delta={figures.attendance.delta}
          deltaLabel={figures.attendance.delta === undefined ? figures.attendance.footnote : 'vs previous service'}
          loading={loading}
          onClick={() => navigate('/attendance')}
        />
        <StatCard
          label="Giving this month"
          value={moneyTile(figures.giving.value)}
          icon={Wallet}
          tone="success"
          spark={figures.giving.spark}
          delta={figures.giving.delta}
          deltaLabel="vs last month"
          loading={loading}
          onClick={() => navigate('/financials')}
        />
        <StatCard
          label="Expenses this month"
          value={moneyTile(figures.expenses.value)}
          icon={Receipt}
          tone="warning"
          spark={figures.expenses.spark}
          delta={figures.expenses.delta}
          deltaLabel="vs last month"
          invertDelta
          loading={loading}
          onClick={() => navigate('/financials')}
        />
      </div>

      <div className="db-bento">
        <div className="db-span-8"><AttendanceTrendCard days={figures.days} loading={loading} /></div>
        <div className="db-span-4"><UpcomingEventsCard events={calendarEvents} loading={loading} /></div>
        <div className="db-span-4"><BirthdaysCard birthdays={birthdays} loading={loading} /></div>
        <div className="db-span-4"><ActivityCard activities={activities} loading={loading} /></div>
        <div className="db-span-4"><AttentionCard audit={audit} safety={safety} /></div>
        <div className="db-span-7"><BranchBreakdownCard branches={branches} year={year} /></div>
        <div className="db-span-5"><VolunteerRosterCard slots={slots} /></div>
      </div>
    </div>
  );
}
