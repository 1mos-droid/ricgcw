import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@mui/material';
import { CalendarDays, ChevronRight, Clock, MapPin } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';

const UpcomingEventsWidget = ({ events = [] }) => {
  const navigate = useNavigate();
  return (
    <Section
      title="Upcoming events"
      padding="none"
      sx={{ height: '100%' }}
      actions={<Button size="small" endIcon={<ChevronRight size={14} />} onClick={() => navigate('/events')}>Calendar</Button>}
    >
      {events.length === 0 ? (
        <EmptyState compact icon={CalendarDays} title="Nothing scheduled" description="New services and gatherings will appear here." />
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 6 }}>
          {events.map((event) => (
            <li key={event.id}>
              <button
                type="button"
                onClick={() => navigate('/events')}
                className="upcoming-event-row"
                style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '8px 12px', border: 0, borderRadius: 10, background: 'transparent', color: 'inherit', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
              >
                <span style={{ width: 44, height: 48, flexShrink: 0, display: 'grid', placeContent: 'center', textAlign: 'center', borderRadius: 10, background: 'var(--color-primary-soft)', color: 'var(--color-primary-soft-text)' }}>
                  <span style={{ fontSize: 11, fontWeight: 600, lineHeight: 1 }}>{event.month}</span>
                  <span className="mono" style={{ fontSize: 18, fontWeight: 600, lineHeight: 1.15 }}>{event.day}</span>
                </span>
                <span style={{ minWidth: 0, flex: 1, display: 'grid', gap: 3 }}>
                  <span style={{ fontSize: 14, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{event.title}</span>
                  <span style={{ display: 'flex', gap: 12, fontSize: 12.5, color: 'var(--text-secondary)', minWidth: 0 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={12} aria-hidden="true" />{event.time || 'TBD'}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}><MapPin size={12} aria-hidden="true" />{event.location || 'TBD'}</span>
                  </span>
                </span>
                <ChevronRight size={16} color="var(--text-tertiary)" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
};

export default UpcomingEventsWidget;
