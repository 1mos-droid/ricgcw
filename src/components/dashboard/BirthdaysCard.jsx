import React from 'react';
import { format } from 'date-fns';
import { Skeleton } from '@mui/material';
import { Cake } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import UserAvatar from '../atoms/UserAvatar';
import './dashboard.css';

const whenLabel = (daysAway, date) => {
  if (daysAway === 0) return 'Today';
  if (daysAway === 1) return 'Tomorrow';
  return format(date, 'EEE d MMM');
};

/**
 * Member birthdays in the next seven days, today first.
 */
export default function BirthdaysCard({ birthdays, loading, limit = 6 }) {
  const items = (birthdays || []).slice(0, limit);
  const more = (birthdays || []).length - items.length;
  return (
    <Section title="Birthdays this week" description={birthdays?.length ? `${birthdays.length} in the next 7 days` : undefined} padding="none" sx={{ height: '100%' }}>
      {loading ? (
        <div style={{ padding: 16 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={36} sx={{ mb: 1 }} />)}</div>
      ) : items.length === 0 ? (
        <EmptyState compact icon={Cake} title="No birthdays this week" />
      ) : (
        <ul className="db-list">
          {items.map((b) => (
            <li key={`${b.id}-${b.daysAway}`} className="db-row">
              <UserAvatar name={b.name} size={32} />
              <div className="db-row-main">
                <span className="db-row-title">{b.name}</span>
                <span className="db-row-meta">{whenLabel(b.daysAway, b.date)}{b.branch ? ` · ${b.branch}` : ''}</span>
              </div>
              {b.turning && <span className="db-age" data-today={b.daysAway === 0 ? 'true' : undefined}>{b.turning}</span>}
            </li>
          ))}
          {more > 0 && <li className="db-row"><span className="db-row-meta">and {more} more</span></li>}
        </ul>
      )}
    </Section>
  );
}
