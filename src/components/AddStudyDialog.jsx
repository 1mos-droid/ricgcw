import React, { useState } from 'react';
import { Alert, Box, Button, CircularProgress, FormControlLabel, MenuItem, Slider, Switch, TextField, Typography } from '@mui/material';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import ResponsiveDialog from './page/ResponsiveDialog';
import FormSection from './page/FormSection';

const DEPARTMENTS = ['Youth', "Children's Court", 'Mens', 'Women'];

const AddStudyDialog = ({ open, onClose, onStudyAdded }) => {
  const { currentDepartment, isDepartmentRestricted } = useWorkspace();
  const initialForm = () => ({
    title: '',
    subtitle: '',
    department: isDepartmentRestricted ? currentDepartment : '',
    sessions: 1,
    progress: 0,
    active: true,
  });
  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSliderChange = (name) => (e, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleClose = () => {
    setFormData(initialForm());
    setError('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.subtitle) {
      setError('Please provide both a title and description.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const studyData = {
        ...formData,
        department: formData.department || null,
        sessions: Number(formData.sessions),
        progress: Number(formData.progress),
        createdAt: new Date().toISOString(),
      };
      const docRef = await addDoc(collection(db, 'bible-studies'), studyData);
      onStudyAdded({ id: docRef.id, ...studyData });
      handleClose();
    } catch (err) {
      console.error('Firestore save error:', err);
      setError('Failed to save study module. Please try again.');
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
      fullScreenOnMobile
      title="New study"
      description="Create a study series for a ministry or the whole church."
      actions={(
        <>
          <Button onClick={handleClose} disabled={loading}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading || !formData.title || !formData.subtitle}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Creating…' : 'Create study'}
          </Button>
        </>
      )}
    >
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <FormSection title="About the study" columns={1}>
        <TextField label="Title" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. The Book of Acts" required fullWidth />
        <TextField label="Description" name="subtitle" value={formData.subtitle} onChange={handleChange} placeholder="A walk through the early church…" required fullWidth multiline minRows={3} />
        <TextField select label="Ministry" name="department" value={formData.department} onChange={handleChange} disabled={isDepartmentRestricted} fullWidth>
          <MenuItem value="">All ministries</MenuItem>
          {DEPARTMENTS.map((dept) => <MenuItem key={dept} value={dept}>{dept}</MenuItem>)}
        </TextField>
      </FormSection>
      <FormSection title="Plan" description="You can update progress as the series runs.">
        <Box>
          <Typography variant="body2" color="text.secondary" id="study-sessions-label">
            Sessions <span className="mono" style={{ color: 'var(--text-primary)' }}>{formData.sessions}</span>
          </Typography>
          <Slider aria-labelledby="study-sessions-label" value={formData.sessions} onChange={handleSliderChange('sessions')} min={1} max={20} step={1} valueLabelDisplay="auto" />
        </Box>
        <Box>
          <Typography variant="body2" color="text.secondary" id="study-progress-label">
            Starting progress <span className="mono" style={{ color: 'var(--text-primary)' }}>{formData.progress}%</span>
          </Typography>
          <Slider aria-labelledby="study-progress-label" value={formData.progress} onChange={handleSliderChange('progress')} min={0} max={100} step={5} valueLabelDisplay="auto" />
        </Box>
        <FormControlLabel
          sx={{ gridColumn: '1 / -1' }}
          control={<Switch checked={formData.active} onChange={(e) => setFormData((prev) => ({ ...prev, active: e.target.checked }))} />}
          label="Active now"
        />
      </FormSection>
    </ResponsiveDialog>
  );
};

export default AddStudyDialog;
