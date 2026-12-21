import React, { useEffect, useMemo } from 'react';
import { Button, CircularProgress, TextField } from '@mui/material';
import { ImagePlus } from 'lucide-react';
import ResponsiveDialog from '../page/ResponsiveDialog';
import './content.css';

/** Upload sheet for one gallery photo, with a local preview. */
export default function GalleryUploadDialog({ open, onClose, title, onTitleChange, file, onFileChange, uploading, onUpload }) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      disableClose={uploading}
      maxWidth="xs"
      title="Add a photo"
      description="Share a moment from church life."
      actions={(
        <>
          <Button onClick={onClose} disabled={uploading}>Cancel</Button>
          <Button
            variant="contained"
            onClick={onUpload}
            disabled={uploading || !file || !title}
            startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </Button>
        </>
      )}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <label className="ct-drop">
          <input accept="image/*" className="visually-hidden" type="file" onChange={onFileChange} />
          {preview ? <img className="ct-drop-preview" src={preview} alt="" /> : <ImagePlus size={22} strokeWidth={1.75} aria-hidden="true" />}
          <strong>{file ? file.name : 'Choose a photo'}</strong>
          <span>PNG, JPG or WEBP</span>
        </label>
        <TextField label="Title" fullWidth value={title} onChange={(e) => onTitleChange(e.target.value)} placeholder="e.g. Harvest Sunday choir" />
      </div>
    </ResponsiveDialog>
  );
}
