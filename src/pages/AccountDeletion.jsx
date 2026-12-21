import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, TextField } from '@mui/material';
import { CheckCircle2, Trash2 } from 'lucide-react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import PublicBar from '../components/content/PublicBar';
import StatePage from '../components/content/StatePage';
import Section from '../components/page/Section';
import '../components/content/content.css';

const DELETED = [
  'Your sign-in account and password',
  'Your member profile: name, phone, branch, department and address',
  'Prayer requests and testimonies you submitted',
  'Check-in history and children’s pickup tag logs',
];

const AccountDeletion = () => {
  useEffect(() => {
    document.title = 'Delete your account | RICGCW';
  }, []);

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [reason, setReason] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter the email address associated with your account.');
      return;
    }
    if (!confirmed) {
      setError('Please confirm that you understand this action will permanently delete your account data.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await addDoc(collection(db, 'account_deletion_requests'), {
        email: email.trim().toLowerCase(),
        name: name.trim() || null,
        phone: phone.trim() || null,
        reason: reason.trim() || 'User requested deletion',
        status: 'pending',
        platform: 'web_request',
        createdAt: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch (err) {
      console.error('Account deletion request error:', err);
      setError('An error occurred while submitting your request. You can also email us directly at privacy@ricgcw.org.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="ct-legal-page">
        <PublicBar />
        <StatePage
          underBar
          icon={CheckCircle2}
          tone="success"
          title="Request received"
          actions={<Button variant="outlined" component={RouterLink} to="/">Return to home</Button>}
          footer="Questions? Email privacy@ricgcw.org."
        >
          <p className="ct-state-text">
            We’ll delete the account for <strong className="mono">{email}</strong> and its personal records within <strong>7 business days</strong>.
          </p>
        </StatePage>
      </div>
    );
  }

  return (
    <div className="ct-legal-page">
      <PublicBar />
      <StatePage
        underBar
        wide
        icon={Trash2}
        tone="danger"
        title="Delete your account"
        footer={<>Prefer email? Write to <a href="mailto:privacy@ricgcw.org" style={{ color: 'var(--color-primary)' }}>privacy@ricgcw.org</a> from your registered address.</>}
      >
        <p className="ct-state-text">
          Ask us to permanently remove your RICGCW account, in the app and on the web, along with your personal data.
        </p>

        <Section title="What gets deleted" padding="md">
          <ul className="ct-rules" style={{ background: 'transparent', padding: 0 }}>
            {DELETED.map((item) => <li key={item}><span>{item}</span></li>)}
          </ul>
          <p className="ct-state-text" style={{ marginTop: 12, fontSize: 13.5 }}>
            Financial records of gifts may be kept as anonymous accounting totals where the law requires it.
          </p>
        </Section>

        <Section title="Your request" description="Use the email address you signed up with.">
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
            <TextField label="Registered email address" type="email" required fullWidth autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" />
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              <TextField label="Full name (optional)" fullWidth autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
              <TextField label="Phone (optional)" type="tel" fullWidth autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+233 XX XXX XXXX" />
            </Box>
            <TextField label="Why are you leaving? (optional)" multiline minRows={3} fullWidth value={reason} onChange={(e) => setReason(e.target.value)} />
            <FormControlLabel
              control={<Checkbox checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} color="error" />}
              label="I understand this is permanent and cannot be undone."
            />
            <Button
              type="submit"
              variant="contained"
              color="error"
              size="large"
              disabled={submitting}
              startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
            >
              {submitting ? 'Sending request…' : 'Request deletion'}
            </Button>
          </Box>
        </Section>
      </StatePage>
    </div>
  );
};

export default AccountDeletion;
