import React, { useEffect, useState } from 'react';
import { Button, CircularProgress } from '@mui/material';
import ResponsiveDialog from '../page/ResponsiveDialog';
import EventFields from './EventFields';
import { isImageFile, compressImage } from '../../utils/imageCompressor';

const blankForm = (defaultLocation) => ({
  name: '',
  category: '',
  date: '',
  time: '',
  location: defaultLocation,
  isOnline: false,
});

/**
 * "New event" sheet. Owns the draft and flier state; the page's `onCreate`
 * does validation, upload and the Firestore write and resolves to `true`
 * when the event was saved (the draft is then cleared).
 */
const CreateEventDialog = ({ open, onClose, onCreate, events, defaultLocation = '', initialDate = '', onInvalidFile }) => {
  const [formData, setFormData] = useState(() => blankForm(defaultLocation));
  const [flierFile, setFlierFile] = useState(null);
  const [flierPreview, setFlierPreview] = useState(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Pre-fill the date when the dialog is opened from a calendar day.
  useEffect(() => {
    if (open && initialDate) setFormData((prev) => ({ ...prev, date: initialDate }));
  }, [open, initialDate]);

  useEffect(() => {
    if (!flierFile) {
      setFlierPreview(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(flierFile);
    setFlierPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [flierFile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!isImageFile(file)) {
      onInvalidFile?.();
      return;
    }
    try {
      setCompressing(true);
      setFlierFile(await compressImage(file));
    } catch (err) {
      console.warn('Compression fallback:', err);
      setFlierFile(file);
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    setSubmitting(true);
    try {
      const saved = await onCreate({ formData, flierFile, flierPreview });
      if (saved) {
        setFormData(blankForm(defaultLocation));
        setFlierFile(null);
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      disableClose={submitting}
      title="New event"
      description="Add a service or gathering to the church calendar."
      maxWidth="sm"
      fullScreenOnMobile
      actions={(
        <>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={submitting}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={submitting || compressing}>
            {submitting ? <CircularProgress size={18} color="inherit" /> : compressing ? 'Optimising image…' : 'Publish event'}
          </Button>
        </>
      )}
    >
      <form onSubmit={handleSubmit} noValidate>
        <EventFields
          autoFocus
          idPrefix="create-event"
          values={formData}
          onChange={handleChange}
          onModeChange={(isOnline) => setFormData((prev) => ({ ...prev, isOnline }))}
          events={events}
          flier={{
            previewUrl: flierPreview,
            fileName: flierFile?.name,
            compressing,
            onSelect: handleFileChange,
            onClear: flierFile ? () => setFlierFile(null) : undefined,
          }}
        />
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </ResponsiveDialog>
  );
};

export default CreateEventDialog;
