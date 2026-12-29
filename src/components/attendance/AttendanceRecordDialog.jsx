import React, { useMemo, useState } from 'react';
import { Button, ButtonBase, CircularProgress, Tab, Tabs } from '@mui/material';
import { Check, FileDown, Pencil, Printer, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import ResponsiveDialog from '../page/ResponsiveDialog';
import EmptyState from '../page/EmptyState';
import PrintHeader from '../page/PrintHeader';
import UserAvatar from '../atoms/UserAvatar';
import VisitorTally from '../visitors/VisitorTally';
import { getVisitorCounts } from '../../services/attendanceService';
import { safeParseDate } from '../../utils/dateUtils';
import { downloadRecordWorkbook } from './recordExport';
import './attendance.css';

const ICON = { size: 18, strokeWidth: 1.75 };

const safeFormat = (value, pattern) => {
  try {
    return format(safeParseDate(value), pattern);
  } catch {
    return 'Invalid Date';
  }
};

const PeopleList = ({ people, empty }) => (people.length === 0 ? (
  <EmptyState compact title={empty} />
) : (
  <ul className="att-people">
    {people.map((m, i) => (
      <li key={m.id || i}>
        <UserAvatar name={m.name || '?'} size={32} />
        <span className="att-row-text">
          <span className="att-row-name">{m.name || 'Unknown'}</span>
          <span className="att-row-meta">{m.memberId || 'No member ID'}</span>
        </span>
      </li>
    ))}
  </ul>
));

/**
 * Plain printable version of one service report (hidden on screen).
 */
export const PrintableReport = ({ record, absent }) => {
  const present = (record.attendees || []).filter(Boolean);
  const visitors = getVisitorCounts(record);
  return (
    <div id="printable-report" className="att-print">
      <PrintHeader />
      <h1>Attendance report</h1>
      <h2>
        {safeFormat(record.date, 'EEEE, MMMM do, yyyy')} · {record.branch || 'Main'} · First-time visitors {visitors.firstTime} · Returning visitors {visitors.returning}
      </h2>
      <div className="att-print-cols">
        <div>
          <h3>Present ({present.length})</h3>
          <ul>{present.map((m, i) => <li key={i}>{m.name || 'Unknown'}</li>)}</ul>
        </div>
        <div>
          <h3>Absent ({absent.length})</h3>
          <ul>{absent.map((m, i) => <li key={i}>{m.name}</li>)}</ul>
        </div>
      </div>
    </div>
  );
};

/**
 * Service report for one attendance record: counts, present / absent lists,
 * and the edit, delete, print and Excel actions.
 *
 * @param {object} props
 * @param {object|null} props.record
 * @param {Array<object>} props.absent - Members of the record's branch not present.
 * @param {Array<object>} props.roster - Members of the record's branch (for editing).
 * @param {boolean} props.isEditing
 * @param {Set<string>} props.editedAttendees
 * @param {(id: string) => void} props.onToggleEdited
 * @param {() => void} props.onStartEdit
 * @param {() => void} props.onCancelEdit
 * @param {() => void} props.onSave
 * @param {() => void} props.onDelete
 * @param {() => void} props.onPrint
 * @param {() => void} props.onClose
 * @param {(visitors: object) => void} props.onVisitorsChange
 * @param {(message: string) => void} props.onError
 * @param {boolean} props.submitting
 */
const AttendanceRecordDialog = ({
  record,
  absent,
  roster,
  isEditing,
  editedAttendees,
  onToggleEdited,
  onStartEdit,
  onCancelEdit,
  onSave,
  onDelete,
  onPrint,
  onClose,
  onVisitorsChange,
  onError,
  submitting,
}) => {
  const [tab, setTab] = useState(0);
  const present = useMemo(() => (record?.attendees || []).filter(Boolean), [record]);
  const visitors = getVisitorCounts(record);

  if (!record) return null;

  const handleExport = async () => {
    try {
      await downloadRecordWorkbook(record, absent);
    } catch (err) {
      console.error('Attendance export error:', err);
      onError('The attendance file could not be created. Please try again.');
    }
  };

  const actions = isEditing ? (
    <>
      <Button variant="outlined" onClick={onCancelEdit}>Cancel</Button>
      <Button variant="contained" onClick={onSave} disabled={submitting}>
        {submitting ? <CircularProgress size={18} color="inherit" /> : `Save changes (${editedAttendees.size})`}
      </Button>
    </>
  ) : (
    <>
      <Button color="error" variant="text" startIcon={<Trash2 {...ICON} />} onClick={onDelete} sx={{ mr: { sm: 'auto' } }}>
        Delete
      </Button>
      <Button variant="outlined" startIcon={<FileDown {...ICON} />} onClick={handleExport}>Excel</Button>
      <Button variant="outlined" startIcon={<Printer {...ICON} />} onClick={onPrint}>Print</Button>
      <Button variant="contained" startIcon={<Pencil {...ICON} />} onClick={onStartEdit}>Edit</Button>
    </>
  );

  return (
    <ResponsiveDialog
      open
      onClose={onClose}
      maxWidth="md"
      fullScreenOnMobile
      title={isEditing ? 'Edit attendance' : 'Service report'}
      description={`${safeFormat(record.date, 'EEEE, MMMM do, yyyy')} · ${record.branch || 'Main'}`}
      actions={actions}
    >
      {isEditing ? (
        <div className="att-dialog-edit">
          <VisitorTally recordId={record.id} visitors={record.visitors} onChange={onVisitorsChange} onError={onError} />
          <h3 className="att-roster-title" style={{ margin: '20px 0 8px' }}>Members<span>{editedAttendees.size} present</span></h3>
          <ul className="att-rows">
            {roster.map((member) => {
              const checked = editedAttendees.has(member.id);
              return (
                <li key={member.id}>
                  <ButtonBase className="att-row" role="checkbox" aria-checked={checked} onClick={() => onToggleEdited(member.id)} focusRipple>
                    <UserAvatar name={member.name} size={36} />
                    <span className="att-row-text">
                      <span className="att-row-name">{member.name}</span>
                      <span className="att-row-meta">{member.memberId || 'No member ID'}</span>
                    </span>
                    <span className="att-check" aria-hidden><Check size={16} strokeWidth={2.5} /></span>
                  </ButtonBase>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <>
          <div className="att-report-stats">
            <div className="att-report-stat" data-tone="success"><b>{present.length}</b><span>Present</span></div>
            <div className="att-report-stat" data-tone="danger"><b>{absent.length}</b><span>Absent</span></div>
            <div className="att-report-stat"><b>{visitors.firstTime}</b><span>First-time visitors</span></div>
            <div className="att-report-stat"><b>{visitors.returning}</b><span>Returning visitors</span></div>
          </div>
          <Tabs value={tab} onChange={(e, v) => setTab(v)} sx={{ mb: 1, borderBottom: 1, borderColor: 'divider' }}>
            <Tab label={`Present (${present.length})`} />
            <Tab label={`Absent (${absent.length})`} />
          </Tabs>
          {tab === 0
            ? <PeopleList people={present} empty="No members were marked present." />
            : <PeopleList people={absent} empty="Everyone on the roster was here." />}
        </>
      )}
    </ResponsiveDialog>
  );
};

export default AttendanceRecordDialog;
