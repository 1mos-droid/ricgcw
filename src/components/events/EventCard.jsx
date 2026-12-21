import React, { memo, useState } from 'react';
import { Box, IconButton, ListItemIcon, Menu, MenuItem, Typography } from '@mui/material';
import { format, isToday, isTomorrow, differenceInCalendarDays } from 'date-fns';
import { Clock, MapPin, MoreHorizontal, Pencil, Trash2, Users, Video } from 'lucide-react';
import StatusChip from '../page/StatusChip';
import { safeParseDate } from '../../utils/dateUtils';
import { formatEventTime, getEventCategory, getRosterSummary } from './eventUtils';
import './events.css';

const ICON = { size: 15, strokeWidth: 1.75 };

const relativeDay = (date) => {
  if (isToday(date)) return 'Today';
  if (isTomorrow(date)) return 'Tomorrow';
  const days = differenceInCalendarDays(date, new Date());
  return days > 0 && days < 7 ? `In ${days} days` : null;
};

/**
 * One event in the agenda: date block, title, time, venue, category and
 * roster coverage, with edit/delete in an overflow menu.
 */
const EventCard = ({ event, onEdit, onDelete, compact = false }) => {
  const [anchor, setAnchor] = useState(null);
  const date = safeParseDate(event.date);
  const category = getEventCategory(event);
  const roster = getRosterSummary(event);
  const relative = relativeDay(date);
  const time = formatEventTime(event.time);

  return (
    <article className="ev-card" data-compact={compact}>
      <div className="ev-date" aria-hidden="true">
        <span className="ev-date-dow">{format(date, 'EEE')}</span>
        <span className="ev-date-day">{format(date, 'd')}</span>
        <span className="ev-date-month">{format(date, 'MMM')}</span>
      </div>

      <div className="ev-body">
        <div className="ev-title-row">
          <h3 className="ev-title">{event.name}</h3>
          <StatusChip tone={category.tone} label={category.label} />
          {event.isOnline && <StatusChip tone="success" label="Online" />}
          {relative && <span className="ev-relative">{relative}</span>}
        </div>
        <div className="ev-meta">
          <span><time dateTime={date.toISOString()}>{format(date, 'EEEE d MMMM')}</time></span>
          {time && <span><Clock {...ICON} aria-hidden="true" />{time}</span>}
          {event.location && (
            <span className="ev-meta-location">
              {event.isOnline ? <Video {...ICON} aria-hidden="true" /> : <MapPin {...ICON} aria-hidden="true" />}
              {event.location}
            </span>
          )}
        </div>
        {roster && (
          <div className="ev-roster" data-complete={roster.filled >= roster.total}>
            <Users {...ICON} aria-hidden="true" />
            <span>
              <b className="mono">{roster.filled}/{roster.total}</b> roles filled
              {roster.roles.length > 0 && <> &middot; {roster.roles.slice(0, 3).join(', ')}{roster.roles.length > 3 ? '…' : ''}</>}
            </span>
          </div>
        )}
      </div>

      {event.flierUrl && (
        <Box
          component="button"
          type="button"
          className="ev-flier"
          onClick={() => window.open(event.flierUrl, '_blank')}
          aria-label={`Open flier for ${event.name}`}
        >
          <img src={event.flierUrl} alt="" crossOrigin="anonymous" loading="lazy" />
        </Box>
      )}

      {(onEdit || onDelete) && (
        <IconButton
          className="ev-more"
          aria-label={`Actions for ${event.name}`}
          aria-haspopup="menu"
          onClick={(e) => setAnchor(e.currentTarget)}
        >
          <MoreHorizontal size={18} strokeWidth={1.75} />
        </IconButton>
      )}
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <MenuItem onClick={() => { setAnchor(null); onEdit(event); }}>
          <ListItemIcon><Pencil size={16} strokeWidth={1.75} /></ListItemIcon>
          <Typography variant="body2">Edit event</Typography>
        </MenuItem>
        <MenuItem onClick={() => { setAnchor(null); onDelete(event.id); }} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}><Trash2 size={16} strokeWidth={1.75} /></ListItemIcon>
          <Typography variant="body2">Delete</Typography>
        </MenuItem>
      </Menu>
    </article>
  );
};

export default memo(EventCard);
