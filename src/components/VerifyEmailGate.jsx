import React, { useState } from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import { MailCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import StatePage from './content/StatePage';

/**
 * Shown to accounts that hold a staff role which is not active yet because the
 * email address behind the login has not been verified.
 */
const VerifyEmailGate = () => {
  const { user, resendVerification, refreshSession, logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const run = async (action) => {
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setNotice({ severity: 'error', text: err.message || 'Something went wrong. Please try again.' });
    } finally {
      setBusy(false);
    }
  };

  const handleResend = () => run(async () => {
    await resendVerification();
    setNotice({ severity: 'success', text: `Verification link sent to ${user?.email}. Check your inbox and spam folder.` });
  });

  const handleContinue = () => run(async () => {
    const refreshed = await refreshSession();
    if (refreshed?.needsEmailVerification) {
      setNotice({ severity: 'warning', text: 'This email address is not verified yet. Open the link we emailed you, then try again.' });
    }
  });

  return (
    <StatePage
      embedded
      icon={MailCheck}
      title="Verify your email to continue"
      actions={(
        <>
          <Button variant="contained" disabled={busy} onClick={handleContinue} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}>
            I have verified my email
          </Button>
          <Button variant="outlined" disabled={busy} onClick={handleResend}>Resend link</Button>
        </>
      )}
      footer={<Button size="small" disabled={busy} onClick={logout}>Sign out</Button>}
    >
      <p className="ct-state-text">
        Your account <strong className="mono">{user?.email}</strong> has staff access. Before we unlock it, please confirm the
        address is yours: open the link we emailed you, then come back here.
      </p>
      {notice && <Alert severity={notice.severity} sx={{ width: '100%', textAlign: 'left' }}>{notice.text}</Alert>}
    </StatePage>
  );
};

export default VerifyEmailGate;
