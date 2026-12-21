import React from 'react';
import { IconButton, Tooltip } from '@mui/material';
import { ExternalLink, FileText, Headphones, Trash2 } from 'lucide-react';
import './content.css';

const ICON = { size: 18, strokeWidth: 1.75 };

/** Library card for a downloadable PDF or audio resource. */
export default function ResourceCard({ resource, onOpen, onDelete }) {
  const isAudio = resource.type === 'audio';
  return (
    <article className="ct-card">
      <button type="button" className="ct-card-hit" aria-label={`Open ${resource.title}`} onClick={() => onOpen(resource)} />
      <div className="ct-card-top">
        <span className="ct-tile" data-tone={isAudio ? 'gold' : 'info'} aria-hidden="true">
          {isAudio ? <Headphones {...ICON} /> : <FileText {...ICON} />}
        </span>
        <div className="ct-card-actions">
          <Tooltip title="Open">
            <IconButton size="small" aria-label={`Open ${resource.title} in a new tab`} onClick={() => onOpen(resource)}>
              <ExternalLink size={16} strokeWidth={1.75} />
            </IconButton>
          </Tooltip>
          {onDelete && (
            <Tooltip title="Delete resource">
              <IconButton size="small" aria-label={`Delete ${resource.title}`} onClick={() => onDelete(resource.id, resource.title)}>
                <Trash2 size={16} strokeWidth={1.75} />
              </IconButton>
            </Tooltip>
          )}
        </div>
      </div>
      <h3 className="ct-card-title">{resource.title}</h3>
      <div className="ct-card-meta">
        <span>{isAudio ? 'Audio' : 'PDF'}</span>
        <span className="mono">{resource.size || '—'}</span>
        <span>{resource.department || 'All ministries'}</span>
      </div>
    </article>
  );
}
