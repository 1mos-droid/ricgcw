import React from 'react';
import { Button } from '@mui/material';
import { PlayCircle } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import ResponsiveDialog from './page/ResponsiveDialog';
import StatusChip from './page/StatusChip';
import { safeParseDate } from '../utils/dateUtils';
import './content/content.css';

const formatDate = (value) => {
  if (!value) return '—';
  const date = safeParseDate(value);
  return Number.isNaN(date?.getTime?.()) ? '—' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Reading-friendly detail view for one study series. */
const StudyDetailsDialog = ({ open, onClose, study }) => {
  const { showNotification } = useWorkspace();

  if (!study) return null;
  const progress = Math.max(0, Math.min(100, Number(study.progress) || 0));

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      title={study.title}
      description={study.department || 'All ministries'}
      actions={(
        <>
          <Button onClick={onClose}>Close</Button>
          {study.active && (
            <Button
              variant="contained"
              startIcon={<PlayCircle size={18} strokeWidth={1.75} />}
              onClick={() => showNotification('Resuming session...', 'info')}
            >
              Resume study
            </Button>
          )}
        </>
      )}
    >
      <div className="ct-read">
        <div>{study.active ? <StatusChip tone="success" label="Active" /> : <StatusChip tone="neutral" label="Paused" />}</div>
        {study.subtitle && <p className="ct-read-lede">{study.subtitle}</p>}
        <dl className="ct-facts" style={{ margin: 0 }}>
          <div className="ct-fact"><dt>Sessions</dt><dd className="mono">{study.sessions || 0}</dd></div>
          <div className="ct-fact"><dt>Created</dt><dd>{formatDate(study.createdAt)}</dd></div>
        </dl>
        <div className="ct-progress">
          <div className="ct-progress-row"><span>Completion</span><span className="mono">{progress}%</span></div>
          <div className="ct-bar" data-done={progress === 100} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Completion">
            <span style={{ width: `${progress}%` }} />
          </div>
        </div>
      </div>
    </ResponsiveDialog>
  );
};

export default StudyDetailsDialog;
