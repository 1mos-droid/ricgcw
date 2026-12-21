import React from 'react';
import { Button, CircularProgress } from '@mui/material';
import { CheckCircle2 } from 'lucide-react';
import VisitorTally from '../visitors/VisitorTally';
import StatusChip from '../page/StatusChip';
import { getVisitorCounts } from '../../services/attendanceService';
import './attendance.css';

/**
 * Big live count for the service being recorded: members marked present,
 * plus the anonymous first-time / returning visitor steppers.
 *
 * @param {object} props
 * @param {number} props.present - Members currently marked present.
 * @param {number} props.roster - Members on the roster for this branch.
 * @param {boolean} props.dirty - The marked list differs from what is saved.
 * @param {boolean} props.saved - A record exists for this service.
 * @param {string|null} props.recordId
 * @param {object} [props.visitors] - The record's `visitors` field.
 * @param {(visitors: object) => void} props.onVisitorsChange
 * @param {(message: string) => void} props.onError
 * @param {() => void} props.onSave
 * @param {boolean} props.submitting
 * @param {boolean} [props.showSave=true] - Phones use the sticky save bar instead.
 */
const LiveCounter = ({ present, roster, dirty, saved, recordId, visitors, onVisitorsChange, onError, onSave, submitting, showSave = true }) => {
  const { firstTime, returning } = getVisitorCounts({ visitors });
  const guests = firstTime + returning;
  const pct = roster > 0 ? Math.min(100, Math.round((present / roster) * 100)) : 0;

  return (
    <section className="att-counter" aria-label="Live count">
      <div className="att-counter-head">
        <div>
          <p className="att-counter-eyebrow"><span className="att-live-dot" aria-hidden />In the room</p>
          <p className="att-counter-total" aria-live="polite">
            {present + guests}
            <small>people</small>
          </p>
          <p className="att-counter-sub"><b>{present}</b> {present === 1 ? 'member' : 'members'} · <b>{guests}</b> {guests === 1 ? 'visitor' : 'visitors'}</p>
        </div>
      </div>

      <div className="att-members">
        <div className="att-members-row">
          <span className="att-members-label">Members present</span>
          <span className="att-members-value">{present}<span> / {roster}</span></span>
        </div>
        <div className="att-progress" role="progressbar" aria-label="Share of roster present" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <span style={{ width: `${pct}%` }} />
        </div>
        <div className="att-members-foot">
          <span>{pct}% of the roster</span>
          {dirty
            ? <StatusChip tone="warning" label="Not saved" />
            : saved ? <StatusChip tone="success" label="Saved" /> : <StatusChip tone="neutral" label="No record yet" />}
        </div>
      </div>

      <div className="att-counter-visitors">
        <VisitorTally recordId={recordId} visitors={visitors} onChange={onVisitorsChange} onError={onError} />
      </div>

      {showSave && (
      <div className="att-counter-save">
        <Button
          fullWidth
          variant="contained"
          onClick={onSave}
          disabled={submitting || present === 0}
          startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : <CheckCircle2 size={18} strokeWidth={1.75} />}
          sx={{ minHeight: 44 }}
        >
          Save attendance ({present})
        </Button>
      </div>
      )}
    </section>
  );
};

export default LiveCounter;
