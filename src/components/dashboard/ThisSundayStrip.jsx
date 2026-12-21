import React from 'react';
import { format } from 'date-fns';
import { Skeleton } from '@mui/material';
import { UserCheck, UserPlus, HandCoins, HandHeart } from 'lucide-react';
import { formatMoney } from './dashboardMetrics';
import './dashboard.css';

const Cell = ({ icon, label, value, note, loading }) => {
  const Icon = icon;
  return (
    <div className="db-sunday-cell">
      <span className="db-sunday-label"><Icon size={15} strokeWidth={1.75} aria-hidden="true" />{label}</span>
      {loading ? <Skeleton className="db-sunday-skeleton" variant="rounded" width={64} height={28} /> : <span className="db-sunday-value">{value}</span>}
      {note && <span className="db-sunday-note">{note}</span>}
    </div>
  );
};

/**
 * "This Sunday" strip: people checked in, visitors (anonymous counts only:
 * first-time and returning, never names), giving and volunteer cover for the
 * current service week's Sunday. The volunteers cell is hidden when the
 * roster has no upcoming slots. On phones it reads as an iOS-style list.
 */
export default function ThisSundayStrip({ sunday, volunteers, loading }) {
  const { isToday, date, attendance, visitors, giving, services } = sunday;
  const hasService = services > 0;
  const showVolunteers = volunteers.total > 0;
  const cellCount = showVolunteers ? 4 : 3;
  return (
    <section className="db-sunday db-enter" aria-label="This Sunday" style={{ '--db-sunday-cells': cellCount }}>
      <div className="db-sunday-head">
        <h2 className="db-sunday-title">
          {isToday && <span className="db-live" role="img" aria-label="Live" />}
          {isToday ? 'This Sunday' : 'Last Sunday'}
        </h2>
        <p className="db-sunday-sub">
          {format(date, 'd MMMM')}{services > 1 ? ` · ${services} branches` : ''}
        </p>
      </div>
      <Cell
        icon={UserCheck}
        label={isToday ? 'Checked in so far' : 'Checked in'}
        value={hasService ? attendance.toLocaleString() : '—'}
        note={hasService ? 'Members and regulars' : 'No service recorded'}
        loading={loading}
      />
      <Cell
        icon={UserPlus}
        label="Visitors"
        value={hasService ? visitors.total.toLocaleString() : '—'}
        note={visitors.total > 0 ? <><b>{visitors.firstTime}</b> first time · <b>{visitors.returning}</b> returning</> : 'None recorded'}
        loading={loading}
      />
      <Cell icon={HandCoins} label="Giving" value={giving > 0 ? formatMoney(giving) : '—'} note="Recorded for the day" loading={loading} />
      {showVolunteers && (
        <Cell
          icon={HandHeart}
          label="Volunteers"
          value={`${volunteers.assigned}/${volunteers.total}`}
          note="Roster slots filled"
          loading={loading}
        />
      )}
    </section>
  );
}
