import React, { useEffect } from 'react';
import { IconButton, Modal, Tooltip } from '@mui/material';
import { ChevronLeft, ChevronRight, Download, Trash2, X } from 'lucide-react';
import './content.css';

const ICON = { size: 20, strokeWidth: 1.75 };

/**
 * Full-screen image viewer with keyboard (arrows, Escape) and swipe-free
 * button navigation. `index` of null closes it.
 */
export default function Lightbox({ images, index, onIndexChange, onClose, onDelete }) {
  const open = index !== null && index >= 0 && index < images.length;
  const image = open ? images[index] : null;
  const hasPrev = open && index > 0;
  const hasNext = open && index < images.length - 1;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'ArrowLeft' && hasPrev) onIndexChange(index - 1);
      if (event.key === 'ArrowRight' && hasNext) onIndexChange(index + 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, index, hasPrev, hasNext, onIndexChange]);

  return (
    <Modal open={open} onClose={onClose} aria-labelledby="lightbox-title">
      <div className="ct-lightbox" tabIndex={-1}>
        {image && (
          <>
            <div className="ct-lightbox-bar">
              <span className="ct-lightbox-title" id="lightbox-title">{image.title}</span>
              <span className="ct-lightbox-count">{index + 1} / {images.length}</span>
              <Tooltip title="Open original">
                <IconButton aria-label="Open original image" onClick={() => window.open(image.url, '_blank', 'noopener,noreferrer')}><Download {...ICON} /></IconButton>
              </Tooltip>
              {onDelete && (
                <Tooltip title="Delete">
                  <IconButton aria-label={`Delete ${image.title}`} onClick={() => onDelete(image)}><Trash2 {...ICON} /></IconButton>
                </Tooltip>
              )}
              <Tooltip title="Close">
                <IconButton aria-label="Close viewer" onClick={onClose}><X {...ICON} /></IconButton>
              </Tooltip>
            </div>
            <div className="ct-lightbox-stage">
              <img src={image.url} alt={image.title} crossOrigin="anonymous" />
              {hasPrev && (
                <IconButton className="ct-lightbox-nav" data-dir="prev" aria-label="Previous image" onClick={() => onIndexChange(index - 1)}>
                  <ChevronLeft {...ICON} />
                </IconButton>
              )}
              {hasNext && (
                <IconButton className="ct-lightbox-nav" data-dir="next" aria-label="Next image" onClick={() => onIndexChange(index + 1)}>
                  <ChevronRight {...ICON} />
                </IconButton>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
