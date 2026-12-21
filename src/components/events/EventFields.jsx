import React, { useMemo } from 'react';
import { Alert, Box, MenuItem, TextField, ToggleButton, ToggleButtonGroup, InputAdornment } from '@mui/material';
import { Globe, MapPin, Video } from 'lucide-react';
import FormSection from '../page/FormSection';
import FlierPicker from './FlierPicker';
import { EVENT_CATEGORIES, findEventConflicts, formatEventTime } from './eventUtils';

const ICON = { size: 18, strokeWidth: 1.75 };

/**
 * The shared event form body used by the create and edit dialogs:
 * details, when, where and flier, plus an advisory clash notice.
 */
const EventFields = ({
  values,
  errors = {},
  onChange,
  onModeChange,
  flier,
  events = [],
  ignoreId,
  idPrefix = 'event',
  autoFocus = false,
}) => {
  const { clash, sameDay } = useMemo(
    () => findEventConflicts(values, events, ignoreId),
    [values, events, ignoreId],
  );

  return (
    <Box component="div">
      <FormSection title="Details" description="What people will see on the calendar.">
        <TextField
          className="pg-span-full"
          autoFocus={autoFocus}
          required
          fullWidth
          label="Event title"
          name="name"
          value={values.name}
          onChange={onChange}
          placeholder="e.g. Harvest thanksgiving"
          error={Boolean(errors.name)}
          helperText={errors.name}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          select
          fullWidth
          label="Category"
          name="category"
          value={values.category || ''}
          onChange={onChange}
          slotProps={{ inputLabel: { shrink: true }, select: { displayEmpty: true } }}
        >
          <MenuItem value=""><em>General</em></MenuItem>
          {EVENT_CATEGORIES.map((c) => <MenuItem key={c.value} value={c.value}>{c.value}</MenuItem>)}
        </TextField>
      </FormSection>

      <FormSection title="When">
        <TextField
          required
          fullWidth
          type="date"
          label="Date"
          name="date"
          value={values.date}
          onChange={onChange}
          error={Boolean(errors.date)}
          helperText={errors.date}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          fullWidth
          type="time"
          label="Start time"
          name="time"
          value={values.time}
          onChange={onChange}
          error={Boolean(errors.time)}
          helperText={errors.time}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        {sameDay.length > 0 && !clash && (
          <Alert severity="info" variant="outlined" className="pg-span-full" sx={{ py: 0 }}>
            {sameDay.length === 1 ? `"${sameDay[0].name}" is also on this day` : `${sameDay.length} other events are on this day`}
            {sameDay[0]?.time ? ` (${formatEventTime(sameDay[0].time)})` : ''}.
          </Alert>
        )}
        {clash && (
          <Alert severity="warning" className="pg-span-full" sx={{ py: 0 }}>
            Clashes with &ldquo;{clash.name}&rdquo; at {formatEventTime(clash.time)} in {clash.location}. You can still save.
          </Alert>
        )}
      </FormSection>

      <FormSection title="Where">
        <ToggleButtonGroup
          className="pg-span-full"
          exclusive
          fullWidth
          size="small"
          value={values.isOnline ? 'online' : 'in_person'}
          onChange={(_, next) => { if (next) onModeChange(next === 'online'); }}
          aria-label="Event format"
        >
          <ToggleButton value="in_person" sx={{ gap: 1 }}><MapPin {...ICON} /> In person</ToggleButton>
          <ToggleButton value="online" sx={{ gap: 1 }}><Globe {...ICON} /> Online</ToggleButton>
        </ToggleButtonGroup>
        <TextField
          className="pg-span-full"
          fullWidth
          label={values.isOnline ? 'Link or platform' : 'Location'}
          name="location"
          value={values.location}
          onChange={onChange}
          placeholder={values.isOnline ? 'e.g. Zoom link' : 'e.g. Main Auditorium'}
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  {values.isOnline ? <Video {...ICON} /> : <MapPin {...ICON} />}
                </InputAdornment>
              ),
            },
          }}
        />
      </FormSection>

      <FormSection title="Flier" columns={1}>
        <FlierPicker inputId={`${idPrefix}-flier-upload`} {...flier} />
      </FormSection>
    </Box>
  );
};

export default EventFields;
