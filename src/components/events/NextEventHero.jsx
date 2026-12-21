import React, { useEffect, useState } from 'react';
import { Button } from '@mui/material';
import { format } from 'date-fns';
import { CalendarClock, Clock, MapPin, Pencil, Video } from 'lucide-react';
import StatusChip from '../page/StatusChip';
import { safeParseDate, getISOStringDate } from '../../utils/dateUtils';
import { formatEventTime, getEventCategory } from './eventUtils';
import './events.css';

const ICON = { size: 15, strokeWidth: 1.75 };

const startOf = (event) => {
  const day = getISOStringDate(event.date);
  const time = /^\d{1,2}:\d{2}$/.test(event.time || '') ? event.time.padStart(5, '0') : '00:00';
  const date = new Date(`${day}T${time}`);
  return isNaN(date.getTime()) ? safeParseDate(event.date) : date;
};

const splitCountdown = (ms) => {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
  };
};

/**
 * The next upcoming event, with a live countdown (updates each minute).
 */
const NextEventHero = ({ event, onEdit }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const start = startOf(event);
  const { days, hours, minutes } = splitCountdown(start.getTime() - now);
  const category = getEventCategory(event);
  const time = formatEventTime(event.time);
  const started = start.getTime() <= now;

  return (
    <section className="ev-next" aria-label="Next event">
      <div>
        <span className="ev-next-label"><CalendarClock {...ICON} aria-hidden="true" /> Next up</span>
        <h2 className="ev-next-title">{event.name}</h2>
        <div className="ev-next-meta">
          <span>{format(start, 'EEEE d MMMM')}</span>
          {time && <span><Clock {...ICON} aria-hidden="true" />{time}</span>}
          {event.location && (
            <span>{event.isOnline ? <Video {...ICON} aria-hidden="true" /> : <MapPin {...ICON} aria-hidden="true" />}{event.location}</span>
          )}
          <StatusChip tone={category.tone} label={category.label} />
        </div>
        <div className="ev-next-countdown" aria-live="off">
          {started ? (
            <StatusChip tone="success" label="Happening today" />
          ) : (
            [['days', days], ['hours', hours], ['min', minutes]].map(([label, value]) => (
              <div className="ev-next-unit" key={label}>
                <b>{String(value).padStart(2, '0')}</b>
                <span>{label}</span>
              </div>
            ))
          )}
          {onEdit && (
            <Button size="small" variant="outlined" color="inherit" startIcon={<Pencil {...ICON} />} onClick={() => onEdit(event)} sx={{ alignSelf: 'center', ml: 1 }}>
              Edit
            </Button>
          )}
        </div>
      </div>
      {event.flierUrl && (
        <button type="button" className="ev-next-flier" onClick={() => window.open(event.flierUrl, '_blank')} aria-label={`Open flier for ${event.name}`}>
          <img src={event.flierUrl} alt="" crossOrigin="anonymous" />
        </button>
      )}
    </section>
  );
};

export default NextEventHero;
