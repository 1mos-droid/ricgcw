import React, { useState, useEffect } from 'react';
import { Button, Skeleton } from '@mui/material';
import { ArrowRight, CalendarDays, Clock, MapPin } from 'lucide-react';
import { db } from '../../firebase';
import { collection, getDocs } from 'firebase/firestore';
import { getUpcomingEvents } from '../../utils/eventFilters';
import './EventsGateway.css';

const dayOf = (date) => {
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? { day: '—', month: '' } : { day: d.getDate(), month: d.toLocaleString(undefined, { month: 'short' }) };
};

/**
 * Post-login welcome screen listing the next three upcoming events.
 */
const EventsGateway = ({ open, onProceed }) => {
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!open) return;

    const loadGatewayEvents = async () => {
      try {
        setLoading(true);
        const querySnapshot = await getDocs(collection(db, 'events'));
        const rawEvents = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        const sortedUpcoming = getUpcomingEvents(rawEvents, new Date());
        setUpcomingEvents(sortedUpcoming.slice(0, 3)); // Display top 3 upcoming events
      } catch (err) {
        console.error('Error loading events for gateway:', err);
      } finally {
        setLoading(false);
      }
    };

    loadGatewayEvents();
  }, [open]);

  if (!open) return null;

  return (
    <div className="gateway" role="dialog" aria-modal="true" aria-labelledby="gateway-title">
      <div className="gateway-card">
        <div className="gateway-head">
          <span className="gateway-mark"><img src="/ricgcw.png" alt="" width="26" height="26" /></span>
          <span className="gateway-kicker">Welcome back</span>
          <h1 id="gateway-title">Coming up at church</h1>
          <p>The next services and gatherings on the calendar.</p>
        </div>

        <div className="gateway-list" aria-busy={loading || undefined}>
          {loading ? (
            <>
              <span className="visually-hidden">Loading upcoming events...</span>
              {[0, 1, 2].map((i) => (
                <div className="gateway-event" key={i} aria-hidden="true">
                  <Skeleton variant="rounded" width={48} height={52} />
                  <div style={{ flex: 1 }}><Skeleton width="70%" height={20} /><Skeleton width="45%" height={16} /></div>
                </div>
              ))}
            </>
          ) : upcomingEvents.length === 0 ? (
            <div className="gateway-empty">
              <CalendarDays size={20} strokeWidth={1.75} aria-hidden="true" />
              <span>There are no upcoming events scheduled at this moment.</span>
            </div>
          ) : (
            upcomingEvents.map((event) => {
              const { day, month } = dayOf(event.date);
              return (
                <div className="gateway-event" key={event.id}>
                  <span className="gateway-date"><small>{month}</small><b className="mono">{day}</b></span>
                  <div className="gateway-event-text">
                    <strong>{event.name}</strong>
                    <span>
                      <span><Clock size={12} aria-hidden="true" />{event.time || 'TBD'}</span>
                      <span><MapPin size={12} aria-hidden="true" />{event.location || 'TBD'}</span>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <Button variant="contained" size="large" fullWidth onClick={onProceed} endIcon={<ArrowRight size={16} />}>
          Continue to dashboard
        </Button>
      </div>
    </div>
  );
};

export default EventsGateway;
