import React, { useState } from 'react';
import { Button, CircularProgress, MenuItem, TextField } from '@mui/material';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import ResponsiveDialog from './page/ResponsiveDialog';
import FormSection from './page/FormSection';

const BLANK = { name: '', email: '', role: 'guest', branch: 'all', status: 'Active' };
const RESTRICTED_EMAILS = ['kokrobitey@ricgcw.com', 'admin@ricgcw.com'];

const NewUserDialog = ({ open, onClose, onUserAdded }) => {
  const [formData, setFormData] = useState(BLANK);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleClose = () => {
    setFormData(BLANK);
    setError('');
    onClose();
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (!formData.name || !formData.email) {
      setError('Please provide both a name and email.');
      return;
    }
    if (RESTRICTED_EMAILS.includes(formData.email.toLowerCase())) {
      setError('Please use your own personal email to sign up. This email has been restricted for test users only and you do not have access.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // The email is the document id; profiles are looked up by the lower-case sign-in email.
      const email = formData.email.trim().toLowerCase();
      const userData = { ...formData, email, createdAt: new Date().toISOString(), lastActive: 'Never' };
      await setDoc(doc(db, 'users', email), userData);
      onUserAdded({ id: email, ...userData });
      handleClose();
    } catch (err) {
      console.error('Firestore save error:', err);
      setError('Failed to create user record. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveDialog
      open={open}
      onClose={handleClose}
      maxWidth="xs"
      title="Grant access"
      description="They sign up with this email address, then get the role below."
      actions={(
        <>
          <Button variant="outlined" onClick={handleClose}>Discard</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={loading || !formData.name || !formData.email} sx={{ minWidth: 130 }}>
            {loading ? <CircularProgress size={18} color="inherit" aria-label="Saving" /> : 'Grant access'}
          </Button>
        </>
      )}
    >
      <form noValidate onSubmit={handleSubmit}>
        <FormSection columns={1}>
          <TextField label="Display name" name="name" fullWidth required value={formData.name} onChange={handleChange} placeholder="e.g. John Doe" autoFocus />
          <TextField label="Email address" name="email" type="email" fullWidth required value={formData.email} onChange={handleChange} placeholder="name@example.com" />
          <TextField select label="Role" name="role" fullWidth value={formData.role} onChange={handleChange}>
            <MenuItem value="admin">System admin</MenuItem>
            <MenuItem value="branch_admin">Branch admin</MenuItem>
            <MenuItem value="moderator">Moderator</MenuItem>
            <MenuItem value="guest">Viewer</MenuItem>
          </TextField>
          <TextField select label="Branch access" name="branch" fullWidth value={formData.branch} onChange={handleChange}>
            <MenuItem value="all">All branches (overseer)</MenuItem>
            <MenuItem value="Langma">Langma</MenuItem>
            <MenuItem value="Mallam">Mallam</MenuItem>
            <MenuItem value="Kokrobitey">Kokrobitey</MenuItem>
            <MenuItem value="Diaspora">Diaspora</MenuItem>
          </TextField>
          {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: 'var(--color-error-text)' }}>{error}</p>}
        </FormSection>
      </form>
    </ResponsiveDialog>
  );
};

export default NewUserDialog;
