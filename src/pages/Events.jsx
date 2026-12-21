import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Button, MenuItem, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, useMediaQuery, useTheme } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import { startOfMonth } from 'date-fns';
import { CalendarDays, CalendarPlus, LayoutGrid, List, Plus } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import PageHeader from '../components/page/PageHeader';
import Toolbar from '../components/page/Toolbar';
import EmptyState from '../components/page/EmptyState';
import StatusChip from '../components/page/StatusChip';
import EditEventDialog from '../components/EditEventDialog';
import CreateEventDialog from '../components/events/CreateEventDialog';
import EventAgenda from '../components/events/EventAgenda';
import EventMonthGrid from '../components/events/EventMonthGrid';
import NextEventHero from '../components/events/NextEventHero';
import { EVENT_CATEGORIES, byEventDate, filterEvents, isUpcomingEvent } from '../components/events/eventUtils';

import { db } from '../firebase';
import { collection, getDocs, addDoc, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { uploadToHuggingFace } from '../utils/huggingFaceApi';

const ICON = { size: 18, strokeWidth: 1.75 };
// Mirrors isStaff() in firestore.rules: only these roles may write events.
const EVENT_EDITOR_ROLES = ['developer', 'admin', 'branch_admin'];

const Events = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'), { noSsr: true });
  const { filterData, isBranchRestricted, userBranch, showNotification, showConfirmation } = useWorkspace();
  const { hasRole } = useAuth();
  const canCreate = hasRole(EVENT_EDITOR_ROLES);
  const [searchParams, setSearchParams] = useSearchParams();

  // --- STATE ---
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingEvent, setEditingEvent] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDate, setCreateDate] = useState('');
  const [view, setView] = useState(() => (isMobile ? 'agenda' : 'month'));
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [mode, setMode] = useState('all');
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDay, setSelectedDay] = useState(() => new Date());

  const defaultLocation = isBranchRestricted ? `${userBranch} Sanctuary` : '';

  const scopedEvents = useMemo(() => filterData(events), [events, filterData]);
  const visibleEvents = useMemo(
    () => filterEvents(scopedEvents, { query, category, mode }),
    [scopedEvents, query, category, mode],
  );
  const nextEvent = scopedEvents[0] || null;
  const isFiltered = Boolean(query.trim()) || category !== 'all' || mode !== 'all';

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'events'));
      const eventsData = querySnapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      const now = new Date();
      setEvents((eventsData || []).filter((event) => isUpcomingEvent(event, now)).sort(byEventDate));
    } catch (err) {
      console.error('Calendar Sync Error:', err);
      showNotification('Failed to sync events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => {
    document.title = 'Events | RICGCW';
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleCreateEvent = async ({ formData, flierFile, flierPreview }) => {
    if (!formData.name || !formData.date || !formData.time) {
      showNotification('Please fill in all required fields.', 'warning');
      return false;
    }
    // Local preview URL gives instant feedback while the Hugging Face copy propagates.
    const localFlierPreview = flierPreview;
    try {
      let flierUrl = null;
      if (flierFile) {
        flierUrl = await uploadToHuggingFace(flierFile);
      }
      const { category: eventCategory, ...rest } = formData;
      const eventData = {
        ...rest,
        ...(eventCategory ? { category: eventCategory } : {}),
        date: new Date(formData.date).toISOString(),
        location: formData.location || (formData.isOnline ? 'Zoom / Online' : (isBranchRestricted ? `${userBranch} Sanctuary` : 'Main Auditorium')),
        branch: isBranchRestricted ? userBranch : 'Main',
        createdAt: new Date().toISOString(),
        flierUrl,
      };

      const docRef = await addDoc(collection(db, 'events'), eventData);
      const newEvent = { id: docRef.id, ...eventData, flierUrl: localFlierPreview || flierUrl };
      setEvents((prev) => [...prev, newEvent].sort(byEventDate));
      showNotification('Event scheduled successfully!', 'success');
      return true;
    } catch (error) {
      console.error('Schedule Event Error:', error);
      showNotification('Failed to schedule event.', 'error');
      return false;
    }
  };

  const handleDelete = useCallback((id) => {
    showConfirmation({
      title: 'Delete Event',
      message: 'Delete this event permanently?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'events', id));
          await fetchEvents();
          showNotification('Event deleted.', 'info');
        } catch (err) {
          console.error('Delete Event Error:', err);
          showNotification('Failed to delete event.', 'error');
        }
      },
    });
  }, [showConfirmation, fetchEvents, showNotification]);

  const handleEditEvent = async (id, updatedEvent) => {
    try {
      await setDoc(doc(db, 'events', id), updatedEvent, { merge: true });
      await fetchEvents();
      setEditingEvent(null);
      showNotification('Event updated successfully.', 'success');
    } catch (err) {
      console.error('Update Event Error:', err);
      showNotification('Failed to update event.', 'error');
    }
  };

  const openCreate = useCallback((date = '') => {
    setCreateDate(date);
    setCreateOpen(true);
  }, []);

  // Deep link from dashboard quick actions: /events?action=new
  useEffect(() => {
    if (searchParams.get('action') !== 'new') return;
    if (canCreate) openCreate();
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams, canCreate, openCreate]);

  // Read-only for roles that Firestore rules would refuse anyway.
  const editHandler = canCreate ? setEditingEvent : undefined;
  const deleteHandler = canCreate ? handleDelete : undefined;

  const clearFilters = () => { setQuery(''); setCategory('all'); setMode('all'); };

  const renderBody = () => {
    if (loading) {
      return (
        <Stack spacing={1}>
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} variant="rounded" height={84} sx={{ borderRadius: 'var(--radius-md)' }} />)}
        </Stack>
      );
    }
    if (view === 'agenda' && visibleEvents.length === 0) {
      return isFiltered ? (
        <EmptyState
          icon={CalendarDays}
          title="No events match"
          description="Try a different search or clear the filters."
          action={<Button variant="outlined" color="inherit" onClick={clearFilters}>Clear filters</Button>}
        />
      ) : (
        <EmptyState
          icon={CalendarPlus}
          title="Nothing on the calendar yet"
          description="Schedule the next service or gathering so everyone knows what's coming."
          action={canCreate && <Button variant="contained" startIcon={<Plus {...ICON} />} onClick={() => openCreate()}>New event</Button>}
        />
      );
    }
    if (view === 'agenda') {
      return <EventAgenda events={visibleEvents} onEdit={editHandler} onDelete={deleteHandler} />;
    }
    return (
      <EventMonthGrid
        events={visibleEvents}
        month={month}
        onMonthChange={setMonth}
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
        onEdit={editHandler}
        onDelete={deleteHandler}
        onCreateOnDay={canCreate ? openCreate : undefined}
      />
    );
  };

  return (
    <Stack spacing={2.5} sx={{ pb: 6 }}>
      <PageHeader
        title="Events"
        description="Services, gatherings and moments coming up."
        meta={!loading && <StatusChip tone="brand" label={`${scopedEvents.length} upcoming`} />}
        actions={canCreate && (
          <Button variant="contained" startIcon={<Plus {...ICON} />} onClick={() => openCreate()}>
            New event
          </Button>
        )}
      />

      {!loading && nextEvent && <NextEventHero event={nextEvent} onEdit={editHandler} />}

      <Toolbar
        search={{ value: query, onChange: setQuery, placeholder: 'Search events or venues' }}
        filters={(
          <>
            <TextField
              select
              size="small"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Category"
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All categories</MenuItem>
              <MenuItem value="General">General</MenuItem>
              <MenuItem value="Birthday">Birthday</MenuItem>
              {EVENT_CATEGORIES.map((c) => <MenuItem key={c.value} value={c.value}>{c.value}</MenuItem>)}
            </TextField>
            <ToggleButtonGroup size="small" exclusive value={mode} onChange={(_, next) => next && setMode(next)} aria-label="Format">
              <ToggleButton value="all">All</ToggleButton>
              <ToggleButton value="in_person">In person</ToggleButton>
              <ToggleButton value="online">Online</ToggleButton>
            </ToggleButtonGroup>
          </>
        )}
        actions={(
          <ToggleButtonGroup size="small" exclusive value={view} onChange={(_, next) => next && setView(next)} aria-label="Calendar view">
            <ToggleButton value="month" aria-label="Month view" sx={{ gap: 0.75 }}><LayoutGrid {...ICON} />Month</ToggleButton>
            <ToggleButton value="agenda" aria-label="Agenda view" sx={{ gap: 0.75 }}><List {...ICON} />Agenda</ToggleButton>
          </ToggleButtonGroup>
        )}
      />

      {renderBody()}

      <CreateEventDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateEvent}
        events={scopedEvents}
        defaultLocation={defaultLocation}
        initialDate={createDate}
        onInvalidFile={() => showNotification('Please select an image file for the flier.', 'warning')}
      />

      <EditEventDialog
        open={editingEvent !== null}
        onClose={() => setEditingEvent(null)}
        onEditEvent={handleEditEvent}
        event={editingEvent}
        events={scopedEvents}
      />
    </Stack>
  );
};

export default Events;
