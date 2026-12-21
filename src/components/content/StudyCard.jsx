import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { BookMarked, Trash2 } from 'lucide-react';
import StatusChip from '../page/StatusChip';
import './content.css';

/**
 * Library card for one study series. The whole card opens the detail view;
 * the delete control sits above the hit area.
 */
export default function StudyCard({ study, onOpen, onDelete }) {
  const progress = Math.max(0, Math.min(100, Number(study.progress) || 0));
  return (
    <article className="ct-card">
      <button type="button" className="ct-card-hit" aria-label={`Open ${study.title}`} onClick={() => onOpen(study)} />
      <div className="ct-card-top">
        <span className="ct-tile" aria-hidden="true"><BookMarked size={18} strokeWidth={1.75} /></span>
        <div className="ct-card-actions">
          {study.active ? <StatusChip tone="success" label="Active" /> : <StatusChip tone="neutral" label="Paused" />}
          {onDelete && (
            <Tooltip title="Delete study">
              <IconButton size="small" aria-label={`Delete ${study.title}`} onClick={() => onDelete(study.id, study.title)}>
                <Trash2 size={16} strokeWidth={1.75} />
              </IconButton>
            </Tooltip>
          )}
        </div>
      </div>
      <div>
        <h3 className="ct-card-title">{study.title}</h3>
        {study.subtitle && <p className="ct-card-text">{study.subtitle}</p>}
      </div>
      <div className="ct-progress">
        <div className="ct-progress-row">
          <span><span className="mono">{study.sessions || 0}</span> {Number(study.sessions) === 1 ? 'session' : 'sessions'}</span>
          <span className="mono">{progress}%</span>
        </div>
        <div className="ct-bar" data-done={progress === 100} role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Progress">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
      <div className="ct-card-meta"><span>{study.department || 'All ministries'}</span></div>
    </article>
  );
}
