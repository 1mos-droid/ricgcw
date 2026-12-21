import React from 'react';
import { Button } from '@mui/material';
import { Plus, ClipboardCheck, CalendarDays } from 'lucide-react';
import PageHeader from '../page/PageHeader';
import StatusChip from '../page/StatusChip';

export default function WorkspaceOverviewHeader({ greeting, name, department, date, onAddMember, onAttendance }) {
  return (
    <PageHeader
      title={`${greeting}, ${name}`}
      description={(
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <CalendarDays size={14} strokeWidth={1.75} aria-hidden="true" />
          {date}
        </span>
      )}
      meta={department ? <StatusChip tone="brand" label={department} /> : null}
      actions={(
        <>
          <Button variant="outlined" onClick={onAttendance} startIcon={<ClipboardCheck size={16} strokeWidth={1.75} />}>Take attendance</Button>
          <Button variant="contained" onClick={onAddMember} startIcon={<Plus size={16} strokeWidth={2} />}>Add member</Button>
        </>
      )}
    />
  );
}
