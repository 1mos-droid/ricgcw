import React, { useState } from 'react';
import { Alert, Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { Upload } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import ResponsiveDialog from './page/ResponsiveDialog';
import FormSection from './page/FormSection';
import ContinuousTabs from './ui/watermelon/ContinuousTabs';
import './content/content.css';

const DEPARTMENTS = ['Youth', "Children's Court", 'Mens', 'Women'];

const AddResourceDialog = ({ open, onClose, onResourceAdded }) => {
  const { currentDepartment, isDepartmentRestricted } = useWorkspace();
  const [title, setTitle] = useState('');
  const [type, setType] = useState('pdf');
  const [department, setDepartment] = useState(isDepartmentRestricted ? currentDepartment : '');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;
    setFile(selectedFile);
    if (!title) setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
    const ext = selectedFile.name.split('.').pop().toLowerCase();
    setType(['mp3', 'wav', 'm4a'].includes(ext) ? 'audio' : 'pdf');
  };

  const handleClose = () => {
    setTitle('');
    setType('pdf');
    setDepartment(isDepartmentRestricted ? currentDepartment : '');
    setFile(null);
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!file || !title) {
      setError('Please provide both a title and a file.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Metadata only for now; files are not yet uploaded to Storage.
      const resourceData = {
        title,
        type,
        department: department || null,
        fileName: file.name,
        size: (file.size / 1024 / 1024).toFixed(2) + ' MB',
        createdAt: new Date().toISOString(),
        link: 'https://firebasestorage.googleapis.com/v0/b/thegatheringplace-app.appspot.com/o/placeholder.pdf?alt=media', // Placeholder
      };
      const docRef = await addDoc(collection(db, 'resources'), resourceData);
      onResourceAdded({ id: docRef.id, ...resourceData });
      handleClose();
    } catch (err) {
      console.error('Firestore save error:', err);
      setError('Failed to save resource metadata to Firestore. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      disableClose={loading}
      maxWidth="sm"
      title="Add resource"
      description="Share a study guide or sermon recording."
      actions={(
        <>
          <Button onClick={handleClose} disabled={loading}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading || !file || !title}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Saving…' : 'Add resource'}
          </Button>
        </>
      )}
    >
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <FormSection title="File" columns={1}>
        <ContinuousTabs
          label="Resource type"
          value={type}
          onChange={setType}
          disabled={loading}
          tabs={[{ id: 'pdf', label: 'PDF' }, { id: 'audio', label: 'Audio' }]}
        />
        <label className="ct-drop">
          <input
            accept={type === 'pdf' ? '.pdf' : 'audio/*'}
            className="visually-hidden"
            type="file"
            onChange={handleFileChange}
          />
          <Upload size={20} strokeWidth={1.75} aria-hidden="true" />
          <strong>{file ? file.name : 'Choose a file'}</strong>
          <span>{type === 'pdf' ? 'PDF up to 10 MB' : 'MP3 or WAV up to 50 MB'}</span>
        </label>
      </FormSection>
      <FormSection title="Details">
        <TextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Weekly study guide" required fullWidth />
        <TextField select label="Ministry" value={department} onChange={(e) => setDepartment(e.target.value)} disabled={isDepartmentRestricted} fullWidth>
          <MenuItem value="">All ministries</MenuItem>
          {DEPARTMENTS.map((dept) => <MenuItem key={dept} value={dept}>{dept}</MenuItem>)}
        </TextField>
      </FormSection>
    </ResponsiveDialog>
  );
};

export default AddResourceDialog;
