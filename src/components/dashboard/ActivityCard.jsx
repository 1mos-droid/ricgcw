import React from 'react';
import { Skeleton } from '@mui/material';
import { UserPlus, HandCoins, Receipt, CalendarPlus, Activity } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import './dashboard.css';

const iconFor = (item) => {
  if (item.type === 'member') return { Icon: UserPlus, tone: 'brand' };
  if (item.type === 'event') return { Icon: CalendarPlus, tone: 'gold' };
  if (item.detail?.startsWith('Expense')) return { Icon: Receipt, tone: 'warning' };
  return { Icon: HandCoins, tone: 'success' };
};

/**
 * Newest registry, giving and calendar changes, with relative times.
 */
export default function ActivityCard({ activities, loading }) {
  return (
    <Section title="Recent activity" padding="none" sx={{ height: '100%' }}>
      {loading ? (
        <div style={{ padding: 16 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={36} sx={{ mb: 1 }} />)}</div>
      ) : !activities?.length ? (
        <EmptyState compact icon={Activity} title="No activity yet" description="New members, gifts and events will appear here." />
      ) : (
        <ul className="db-list">
          {activities.map((item) => {
            const { Icon, tone } = iconFor(item);
            return (
              <li key={item.id} className="db-row">
                <span className="db-bubble" data-tone={tone} aria-hidden="true"><Icon size={16} strokeWidth={1.75} /></span>
                <div className="db-row-main">
                  <span className="db-row-title">{item.title}</span>
                  <span className="db-row-meta">{item.detail}</span>
                </div>
                <span className="db-row-end">{item.when}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
