import React from 'react';
import { format } from 'date-fns';
import { HandHeart } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import StatusChip from '../page/StatusChip';
import { safeParseDate } from '../../utils/dateUtils';
import './dashboard.css';

/**
 * Auto-rostered usher and AV slots for the next services.
 */
export default function VolunteerRosterCard({ slots }) {
  const vacant = slots.filter((s) => s.status === 'Vacant').length;
  return (
    <Section
      title="Volunteer roster"
      description={slots.length ? (vacant ? `${vacant} slot${vacant > 1 ? 's' : ''} still open` : 'Every slot is covered') : undefined}
      padding="none"
      sx={{ height: '100%' }}
    >
      {slots.length === 0 ? (
        <EmptyState compact icon={HandHeart} title="No slots to roster" description="Slots appear once services are on the calendar." />
      ) : (
        <ul className="db-list">
          {slots.map((slot) => (
            <li key={slot.id} className="db-row">
              <div className="db-row-main">
                <span className="db-row-title">{slot.role}</span>
                <span className="db-row-meta">
                  {format(safeParseDate(slot.serviceDate), 'EEE d MMM')}{slot.eventName ? ` · ${slot.eventName}` : ''}
                </span>
              </div>
              {slot.status === 'Assigned'
                ? <StatusChip tone="success" label={slot.assignedName} />
                : <StatusChip tone="neutral" label="Unassigned" />}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
