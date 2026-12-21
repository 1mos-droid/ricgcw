import React, { useMemo } from 'react';
import { Button, IconButton, Tooltip } from '@mui/material';
import {
  addDays, addMonths, endOfMonth, endOfWeek, format, isSameDay, isSameMonth, isToday, startOfMonth, startOfWeek,
} from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import Section from '../page/Section';
import EmptyState from '../page/EmptyState';
import EventCard from './EventCard';
import { getEventCategory } from './eventUtils';
import { getISOStringDate } from '../../utils/dateUtils';
import './events.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEK_OPTS = { weekStartsOn: 1 };
const ICON = { size: 18, strokeWidth: 1.75 };

/**
 * Month calendar with event pills per day (dots on small screens) and a
 * side panel listing the selected day's events.
 */
const EventMonthGrid = ({ events, month, onMonthChange, selectedDay, onSelectDay, onEdit, onDelete, onCreateOnDay }) => {
  const byDay = useMemo(() => {
    const map = new Map();
    events.forEach((event) => {
      const key = getISOStringDate(event.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(event);
    });
    return map;
  }, [events]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(month), WEEK_OPTS);
    const end = endOfWeek(endOfMonth(month), WEEK_OPTS);
    const list = [];
    for (let d = start; d <= end; d = addDays(d, 1)) list.push(d);
    return list;
  }, [month]);

  const selectedKey = format(selectedDay, 'yyyy-MM-dd');
  const selectedEvents = byDay.get(selectedKey) || [];
  const monthCount = useMemo(
    () => events.filter((e) => getISOStringDate(e.date).startsWith(format(month, 'yyyy-MM'))).length,
    [events, month],
  );

  return (
    <div className="ev-month">
      <div>
        <div className="ev-month-nav">
          <h2 className="ev-month-title">
            {format(month, 'MMMM yyyy')}
            <span className="ev-group-count ev-month-count">{monthCount} {monthCount === 1 ? 'event' : 'events'}</span>
          </h2>
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <Button size="small" variant="outlined" color="inherit" onClick={() => { const now = new Date(); onMonthChange(startOfMonth(now)); onSelectDay(now); }}>
              Today
            </Button>
            <IconButton aria-label="Previous month" onClick={() => onMonthChange(addMonths(month, -1))}><ChevronLeft {...ICON} /></IconButton>
            <IconButton aria-label="Next month" onClick={() => onMonthChange(addMonths(month, 1))}><ChevronRight {...ICON} /></IconButton>
          </div>
        </div>

        <div className="ev-grid" aria-label={format(month, 'MMMM yyyy')}>
          {WEEKDAYS.map((d) => <div key={d} className="ev-dow" aria-hidden="true">{d}</div>)}
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const dayEvents = byDay.get(key) || [];
            const label = `${format(day, 'EEEE d MMMM')}${dayEvents.length ? `, ${dayEvents.length} event${dayEvents.length > 1 ? 's' : ''}` : ''}`;
            return (
              <button
                key={key}
                type="button"
                className="ev-day"
                data-outside={!isSameMonth(day, month)}
                data-today={isToday(day)}
                data-selected={isSameDay(day, selectedDay)}
                aria-pressed={isSameDay(day, selectedDay)}
                aria-label={label}
                onClick={() => { onSelectDay(day); if (!isSameMonth(day, month)) onMonthChange(startOfMonth(day)); }}
              >
                <span className="ev-day-num">{format(day, 'd')}</span>
                {dayEvents.slice(0, 2).map((event) => (
                  <span key={event.id} className="ev-pill" data-tone={getEventCategory(event).tone} title={event.name}>
                    {event.time ? `${event.time} ` : ''}{event.name}
                  </span>
                ))}
                {dayEvents.length > 2 && <span className="ev-pill-more">+{dayEvents.length - 2} more</span>}
                {dayEvents.length > 0 && (
                  <span className="ev-dots" aria-hidden="true">
                    {dayEvents.slice(0, 3).map((event) => <i key={event.id} />)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <Section
        className="ev-daypanel"
        title={format(selectedDay, 'EEEE d MMMM')}
        description={selectedEvents.length ? `${selectedEvents.length} scheduled` : 'Nothing scheduled'}
        padding="sm"
        actions={onCreateOnDay && (
          <Tooltip title="Add event on this day">
            <IconButton aria-label="Add event on this day" onClick={() => onCreateOnDay(selectedKey)}>
              <CalendarPlus {...ICON} />
            </IconButton>
          </Tooltip>
        )}
      >
        {selectedEvents.length === 0 ? (
          <EmptyState compact icon={CalendarPlus} title="A free day" description={onCreateOnDay ? 'Pick another date, or add something here.' : 'Pick another date to see what is on.'} />
        ) : (
          <ul className="ev-dayplan-list">
            {selectedEvents.map((event) => (
              <li key={event.id}><EventCard compact event={event} onEdit={onEdit} onDelete={onDelete} /></li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
};

export default EventMonthGrid;
