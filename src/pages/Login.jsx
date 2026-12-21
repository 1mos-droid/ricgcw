import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, IconButton, MenuItem, TextField } from '@mui/material';
import { ArrowLeft, ArrowRight, Info, Moon, Sun } from 'lucide-react';
import SlideTextButton from '../components/ui/kokonut/SlideTextButton';
import RevealText from '../components/ui/smooth/RevealText';
import ContinuousTabs from '../components/ui/watermelon/ContinuousTabs';
import PasswordInput from '../components/ui/rare/PasswordInput';
import AuthBrandPanel from '../components/auth/AuthBrandPanel';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useColorMode } from '../theme';
import '../components/auth/auth.css';

const BRANCHES = ['Mallam', 'Langma', 'Kokrobitey', 'Diaspora', 'Overseer'];
const ICON = { size: 18, strokeWidth: 1.75 };

const COPY = {
  signin: {
    doc: 'Sign in',
    title: 'Welcome back',
    description: 'Sign in to your church workspace.',
    submit: 'Sign in',
    hover: 'Open your workspace',
  },
  signup: {
    doc: 'Create account',
    title: 'Create your account',
    description: 'Members and workers join here. An administrator approves staff access.',
    submit: 'Create account',
    hover: 'Join your church workspace',
  },
  reset: {
    doc: 'Reset password',
    title: 'Reset your password',
    description: 'Enter the email you signed up with and we’ll send you a reset link.',
    submit: 'Send reset link',
    hover: 'Send my reset link',
  },
};

export default function Login() {
  const navigate = useNavigate();
  const { login, signup, resetPassword, isAuthenticated } = useAuth();
  const { refreshUserContext, showNotification } = useWorkspace();
  const { mode, toggleColorMode } = useColorMode();
  const [view, setView] = useState('signin');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({ email: '', password: '', name: '', branch: 'Mallam' });
  const isSignup = view === 'signup';
  const isReset = view === 'reset';
  const copy = COPY[view];

  useEffect(() => {
    document.title = `${copy.doc} | RICGCW`;
  }, [copy.doc]);
  useEffect(() => {
    if (isAuthenticated) navigate('/');
  }, [isAuthenticated, navigate]);

  const changeView = (next) => { setView(next); setError(''); setSuccess(''); };
  const update = (key) => (event) => setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      if (isReset) {
        const result = await resetPassword(form.email.trim());
        if (result?.success === false) throw new Error(result.error || 'Unable to send a reset link.');
        setSuccess(result?.message || 'Password reset link sent! Check your inbox.');
      } else {
        if (isSignup) {
          await signup(form.email.trim(), form.password, form.name.trim(), form.branch);
          showNotification('Account created. Check your inbox to verify your email. An administrator will approve staff access.', 'info', 10000);
        } else await login(form.email.trim(), form.password);
        refreshUserContext();
        navigate('/');
      }
    } catch (err) { setError(err.message || 'Unable to continue. Please try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="auth2">
      <AuthBrandPanel />

      <div className="auth2-top">
        <IconButton
          className="auth2-toggle"
          aria-label={'Switch to ' + (mode === 'dark' ? 'light' : 'dark') + ' mode'}
          onClick={toggleColorMode}
        >
          {mode === 'dark' ? <Sun {...ICON} /> : <Moon {...ICON} />}
        </IconButton>
      </div>

      <main className="auth2-main">
        <div className="auth2-form-wrap">
          <header className="auth2-head">
            <h1 className="auth2-title"><RevealText key={view}>{copy.title}</RevealText></h1>
            <p className="auth2-desc">{copy.description}</p>
          </header>

          {!isReset && (
            <div className="auth2-tabs">
              <ContinuousTabs
                value={view}
                onChange={changeView}
                disabled={loading}
                label="Account access"
                tabs={[{ id: 'signin', label: 'Sign in' }, { id: 'signup', label: 'Create account' }]}
              />
            </div>
          )}

          <Box component="form" onSubmit={submit} aria-busy={loading} className="auth2-form">
            {error && <Alert severity="error">{error}</Alert>}
            {success && <Alert severity="success">{success}</Alert>}

            {isSignup && (
              <TextField
                disabled={loading}
                label="Full name"
                placeholder="First and last name"
                autoComplete="name"
                required
                value={form.name}
                onChange={update('name')}
              />
            )}
            {isSignup && (
              <TextField disabled={loading} select label="Branch" value={form.branch} onChange={update('branch')}>
                {BRANCHES.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
              </TextField>
            )}
            <TextField
              disabled={loading}
              label="Email address"
              placeholder="name@example.com"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={form.email}
              onChange={update('email')}
            />
            {!isReset && (
              <PasswordInput
                key={view}
                disabled={loading}
                label="Password"
                placeholder={isSignup ? 'At least 8 characters' : 'Your password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                required
                strength={isSignup}
                value={form.password}
                onChange={update('password')}
              />
            )}
            {view === 'signin' && (
              <div className="auth2-row">
                <Button disabled={loading} className="auth2-link" onClick={() => changeView('reset')}>Forgot password?</Button>
              </div>
            )}

            <SlideTextButton
              type="submit"
              variant="contained"
              size="large"
              fullWidth
              disabled={loading}
              aria-busy={loading}
              className="auth2-submit"
              hoverText={copy.hover}
              endIcon={loading ? <CircularProgress size={18} color="inherit" /> : <ArrowRight {...ICON} />}
            >
              {copy.submit}
            </SlideTextButton>

            {isSignup && (
              <p className="auth2-note">
                <Info size={14} strokeWidth={1.75} aria-hidden="true" />
                We’ll email you a link to verify your address. Staff roles unlock after an administrator approves them.
              </p>
            )}
            {isReset && (
              <Button disabled={loading} className="auth2-back" startIcon={<ArrowLeft {...ICON} />} onClick={() => changeView('signin')}>
                Back to sign in
              </Button>
            )}
          </Box>

        </div>

        <footer className="auth2-footer">
          <span>© {new Date().getFullYear()} RICGCW</span>
          <nav aria-label="Legal">
            <Link to="/privacy-policy">Privacy</Link>
            <Link to="/terms-of-service">Terms</Link>
            <a href="https://rareui.com" target="_blank" rel="noreferrer">UI credits</a>
          </nav>
        </footer>
      </main>
    </div>
  );
}
