import React, { useMemo } from 'react';
import { format } from 'date-fns';
import './dashboard.css';

const partOfDay = (hour) => {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

/**
 * Small personal greeting line ("Good morning, Ama") with today's date and
 * an optional context label (workspace, branch). Not a hero banner.
 */
export default function DashboardGreeting({ name, context, actions }) {
  const { greeting, today } = useMemo(() => {
    const now = new Date();
    return { greeting: partOfDay(now.getHours()), today: format(now, 'EEEE, d MMMM') };
  }, []);

  return (
    <div className="db-top db-enter">
      <div className="db-greeting">
        <h1 className="db-greeting-line">{greeting}{name ? `, ${name}` : ''}</h1>
        <p className="db-greeting-meta">
          <span>{today}</span>
          {context && (<><span className="db-dot" aria-hidden="true" /><span>{context}</span></>)}
        </p>
      </div>
      {actions}
    </div>
  );
}
