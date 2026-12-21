import React from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { Skeleton } from '@mui/material';
import { CalendarDays, Clock, MapPin, ArrowRight } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import { safeParseDate } from '../../utils/dateUtils';
import './dashboard.css';

const formatTime = (time) => {
  if (!time) return null;
  const [h, m] = String(time).split(':').map(Number);
  if (!Number.isFinite(h)) return time;
  const d = new Date();
  d.setHours(h, Number.isFinite(m) ? m : 0, 0, 0);
  return format(d, 'h:mm a');
};

/**
 * Next few events as calendar tiles. The soonest one is highlighted.
 */
export default function UpcomingEventsCard({ events, loading, limit = 5, title = 'Upcoming events' }) {
  const items = (events || []).slice(0, limit);
  return (
    <Section
      title={title}
      padding="none"
      actions={<Link className="db-link" to="/events">Calendar <ArrowRight size={14} strokeWidth={1.75} /></Link>}
      sx={{ height: '100%' }}
    >
      {loading ? (
        <div style={{ padding: 16 }}>{[0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={44} sx={{ mb: 1 }} />)}</div>
      ) : items.length === 0 ? (
        <EmptyState compact icon={CalendarDays} title="Nothing scheduled" description="New events will show up here." />
      ) : (
        <ul className="db-list">
          {items.map((event, index) => {
            const date = safeParseDate(event.date);
            const time = formatTime(event.time);
            return (
              <li key={event.id || index} className="db-row" data-next={index === 0 ? 'true' : undefined}>
                <span className="db-date" aria-hidden="true">
                  <span className="db-date-month">{format(date, 'MMM')}</span>
                  <span className="db-date-day">{format(date, 'd')}</span>
                </span>
                <div className="db-row-main">
                  <span className="db-row-title">{event.name || event.title || 'Event'}</span>
                  <span className="db-row-meta">
                    <span className="db-sr">{format(date, 'EEEE d MMMM')}</span>
                    {time && (<><Clock size={13} strokeWidth={1.75} aria-hidden="true" />{time}</>)}
                    {(event.location || event.isOnline) && (
                      <><MapPin size={13} strokeWidth={1.75} aria-hidden="true" />{event.isOnline ? 'Online' : event.location}</>
                    )}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
