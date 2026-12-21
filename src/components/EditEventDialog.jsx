import React, { useState, useEffect } from 'react';
import { Button, CircularProgress } from '@mui/material';
import ResponsiveDialog from './page/ResponsiveDialog';
import EventFields from './events/EventFields';
import { safeParseDate } from '../utils/dateUtils';
import { uploadToHuggingFace } from '../utils/huggingFaceApi';
import { isImageFile, compressImage } from '../utils/imageCompressor';

const EditEventDialog = ({ open, onClose, onEditEvent, event, events = [] }) => {
  const [formData, setFormData] = useState({
    name: '',
    date: '',
    time: '',
    location: '',
    flierUrl: '',
    category: '',
    isOnline: false,
  });

  const [flierFile, setFlierFile] = useState(null);
  const [flierPreview, setFlierPreview] = useState(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (event) {
      setFormData({
        name: event.name || '',
        date: event.date ? safeParseDate(event.date).toISOString().split('T')[0] : '',
        time: event.time || '',
        location: event.location || '',
        flierUrl: event.flierUrl || '',
        category: event.category || '',
        isOnline: Boolean(event.isOnline),
      });
      setFlierFile(null);
      setErrors({});
      setSubmitting(false);
    }
  }, [event, open]);

  useEffect(() => {
    if (!flierFile) {
      setFlierPreview(formData.flierUrl || null);
      return undefined;
    }
    const url = URL.createObjectURL(flierFile);
    setFlierPreview(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [flierFile, formData.flierUrl]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: '' });
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (file && isImageFile(file)) {
      try {
        setCompressing(true);
        const compressed = await compressImage(file);
        setFlierFile(compressed);
      } catch (err) {
        console.warn('Image compression fallback:', err);
        setFlierFile(file);
      } finally {
        setCompressing(false);
      }
    }
  };

  const validate = () => {
    const tempErrors = {};
    if (!String(formData.name || '').trim()) tempErrors.name = 'Event title is required';
    if (!formData.date) tempErrors.date = 'Date is required';
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (validate()) {
      setSubmitting(true);
      // Local preview for instant feedback while the Hugging Face copy propagates.
      const localFlierPreview = flierPreview;

      try {
        let flierUrl = formData.flierUrl;
        if (flierFile) {
          flierUrl = await uploadToHuggingFace(flierFile);
        }

        const { category, isOnline, ...rest } = formData;
        const payload = {
          ...rest,
          date: new Date(formData.date).toISOString(),
          flierUrl: localFlierPreview || flierUrl,
        };
        // Only write the newer optional fields when they carry information.
        if (category || event?.category) payload.category = category;
        if (isOnline || event?.isOnline !== undefined) payload.isOnline = isOnline;

        await onEditEvent(event.id, payload);
        onClose();
      } catch (err) {
        console.error('Update event error:', err);
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title="Edit event"
      description={event?.name ? `Update the details for "${event.name}".` : 'Update the scheduled details.'}
      maxWidth="sm"
      fullScreenOnMobile
      actions={(
        <>
          <Button variant="outlined" color="inherit" onClick={onClose} disabled={submitting}>Discard</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!formData.name || !formData.date || submitting || compressing}
          >
            {submitting ? <CircularProgress size={18} color="inherit" /> : compressing ? 'Optimising…' : 'Save changes'}
          </Button>
        </>
      )}
    >
      <form noValidate autoComplete="off" onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
        <EventFields
          autoFocus
          idPrefix="edit-event"
          values={formData}
          errors={errors}
          onChange={handleChange}
          onModeChange={(next) => setFormData((prev) => ({ ...prev, isOnline: next }))}
          events={events}
          ignoreId={event?.id}
          flier={{
            previewUrl: flierPreview,
            fileName: flierFile ? flierFile.name : undefined,
            isExisting: !flierFile && Boolean(formData.flierUrl),
            compressing,
            onSelect: handleFileChange,
          }}
        />
      </form>
    </ResponsiveDialog>
  );
};

export default EditEventDialog;
