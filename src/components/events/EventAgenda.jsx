import React, { useMemo } from 'react';
import EventCard from './EventCard';
import { groupEventsByMonth } from './eventUtils';
import './events.css';

/**
 * Upcoming events as a list grouped by month.
 */
const EventAgenda = ({ events, onEdit, onDelete }) => {
  const groups = useMemo(() => groupEventsByMonth(events), [events]);
  return (
    <div className="ev-agenda">
      {groups.map((group) => (
        <section key={group.key} aria-labelledby={`ev-group-${group.key}`}>
          <div className="ev-group-head">
            <h2 className="ev-group-title" id={`ev-group-${group.key}`}>{group.label}</h2>
            <span className="ev-group-count">{group.events.length} {group.events.length === 1 ? 'event' : 'events'}</span>
          </div>
          <ul className="ev-group-list">
            {group.events.map((event) => (
              <li key={event.id}>
                <EventCard event={event} onEdit={onEdit} onDelete={onDelete} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default EventAgenda;
