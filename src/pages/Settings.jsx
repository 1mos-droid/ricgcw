import React, { createElement, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, CircularProgress, Switch, TextField, useMediaQuery } from '@mui/material';
import { Bell, ChevronLeft, ChevronRight, KeyRound, LogOut, Palette, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useColorMode } from '../theme';
import RBACMatrix from '../components/RBACMatrix';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import FormSection from '../components/page/FormSection';
import StatusChip from '../components/page/StatusChip';
import UserAvatar from '../components/atoms/UserAvatar';
import '../components/content/content.css';

const ICON = { size: 16, strokeWidth: 1.75 };
const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: UserRound, tint: 'brand' },
  { id: 'appearance', label: 'Appearance', icon: Palette, tint: 'gold' },
  { id: 'notifications', label: 'Notifications', icon: Bell, tint: 'danger' },
  { id: 'access', label: 'Roles & access', icon: ShieldCheck, tint: 'info' },
  { id: 'security', label: 'Security', icon: KeyRound, tint: 'success' },
];
// Phone list: iOS-style inset groups.
const GROUPS = [['appearance', 'notifications'], ['access', 'security']];
const ROLE_LABELS = { developer: 'Developer', admin: 'Administrator', branch_admin: 'Branch admin', minister: 'Minister', member: 'Member', guest: 'Guest' };
const PHONE_QUERY = '(max-width: 899.95px)';

const SettingRow = ({ title, description, stack = false, children }) => (
  <div className="ct-row" data-stack={stack}>
    <div className="ct-row-text"><strong>{title}</strong><span>{description}</span></div>
    {children}
  </div>
);

const Settings = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { showNotification } = useWorkspace();
  const { mode, toggleColorMode } = useColorMode();
  const isPhone = useMediaQuery(PHONE_QUERY, { noSsr: true });

  const [notifications, setNotifications] = useState(true);
  const [adminName, setAdminName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [loading, setLoading] = useState(false);
  // null = the phone list; desktop falls back to the first section.
  const [picked, setPicked] = useState(null);
  const active = isPhone ? picked : (picked || SECTIONS[0].id);
  const current = SECTIONS.find((s) => s.id === active);

  const [permissions, setPermissions] = useState({
    view_phone: { admin: true, branch_admin: true, youth_leader: true, guest: false },
    view_financials: { admin: true, branch_admin: true, youth_leader: false, guest: false },
    edit_members: { admin: true, branch_admin: true, youth_leader: false, guest: false },
    delete_members: { admin: true, branch_admin: false, youth_leader: false, guest: false },
  });
  const roles = ['admin', 'branch_admin', 'youth_leader', 'guest'];

  useEffect(() => {
    document.title = 'Settings | RICGCW';
  }, []);

  const open = (id) => {
    setPicked(id);
    window.scrollTo?.({ top: 0 });
  };

  const handleSavePermissions = (newPerms) => {
    setPermissions(newPerms);
    showNotification('Role-Based Access Control matrix updated.', 'success');
  };

  const handleThemeToggle = () => {
    toggleColorMode();
    showNotification(`Switched to ${mode === 'dark' ? 'light' : 'dark'} mode.`, 'info');
  };

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      showNotification('Settings synchronized.');
    }, 1000);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleLine = `${ROLE_LABELS[user?.role] || 'Member'}${user?.branch ? ` · ${user.branch}` : ''}`;
  const trailing = { appearance: mode === 'dark' ? 'Dark' : 'Light', notifications: notifications ? 'On' : 'Off' };
  // On phones the page title already names the section, so panels drop their own heading.
  const heading = (title, description) => (isPhone ? {} : { title, description });

  const panels = {
    profile: (
      <Section {...heading('Profile', 'How you appear to other staff.')}>
        <div className="ct-profile">
          <UserAvatar name={adminName || email} size={56} />
          <div>
            <strong>{adminName || 'Your name'}</strong>
            <span>{roleLine}</span>
          </div>
        </div>
        <FormSection title="Details">
          <TextField fullWidth label="Full name" value={adminName} onChange={(e) => setAdminName(e.target.value)} autoComplete="name" />
          <TextField fullWidth label="Email address" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </FormSection>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
          <Button
            variant="contained"
            fullWidth={isPhone}
            onClick={handleSave}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <Save size={18} strokeWidth={1.75} />}
          >
            {loading ? 'Saving…' : 'Save changes'}
          </Button>
        </Box>
      </Section>
    ),
    appearance: (
      <Section {...heading('Appearance')}>
        <SettingRow title="Dark mode" description="Easier on the eyes in low light. Applies straight away.">
          <Switch checked={mode === 'dark'} onChange={handleThemeToggle} inputProps={{ 'aria-label': 'Dark mode' }} />
        </SettingRow>
      </Section>
    ),
    notifications: (
      <Section {...heading('Notifications')}>
        <SettingRow title="Push notifications" description="Alerts for financial logs and member updates.">
          <Switch checked={notifications} onChange={(e) => setNotifications(e.target.checked)} inputProps={{ 'aria-label': 'Push notifications' }} />
        </SettingRow>
      </Section>
    ),
    access: <RBACMatrix roles={roles} initialPermissions={permissions} onSave={handleSavePermissions} />,
    security: (
      <Section {...heading('Security')} actions={isPhone ? undefined : <StatusChip tone="success" label="Signed in" />}>
        <SettingRow title="Sign out" description="End your session on this device." stack>
          <Button variant="outlined" color="error" startIcon={<LogOut {...ICON} />} onClick={handleLogout}>Sign out</Button>
        </SettingRow>
        <SettingRow title="Delete account" description="Ask us to remove your account and personal data." stack>
          <Button variant="text" onClick={() => navigate('/delete-account')}>Request deletion</Button>
        </SettingRow>
      </Section>
    ),
  };

  const sectionOf = (id) => SECTIONS.find((s) => s.id === id);
  const icon = (section) => createElement(section.icon, { size: 18, strokeWidth: 1.75, 'aria-hidden': true });

  // ---------- Phone: grouped list, then a section screen ----------
  if (isPhone) {
    if (!current) {
      return (
        <Box>
          <PageHeader title="Settings" />
          <div className="ct-ios">
            <div className="ct-ios-group">
              <button type="button" className="ct-ios-row ct-ios-profile" onClick={() => open('profile')}>
                <UserAvatar name={adminName || email} size={56} />
                <span className="ct-ios-text">
                  <strong>{adminName || 'Your name'}</strong>
                  <span>{roleLine}</span>
                </span>
                <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            {GROUPS.map((ids) => (
              <div className="ct-ios-group" key={ids.join('-')}>
                {ids.map((id) => {
                  const section = sectionOf(id);
                  return (
                    <button type="button" className="ct-ios-row" key={id} onClick={() => open(id)}>
                      <span className="ct-ios-tile" data-tint={section.tint}>{icon(section)}</span>
                      <span className="ct-ios-label">{section.label}</span>
                      {trailing[id] && <span className="ct-ios-value">{trailing[id]}</span>}
                      <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </Box>
      );
    }
    return (
      <Box>
        <Button className="ct-back" startIcon={<ChevronLeft size={18} strokeWidth={1.75} />} onClick={() => open(null)}>Settings</Button>
        <PageHeader title={current.label} />
        {panels[current.id]}
      </Box>
    );
  }

  // ---------- Desktop and tablet: sidebar list + one panel ----------
  return (
    <Box>
      <PageHeader title="Settings" description="Your profile, how the app looks, and account security." />
      <div className="ct-settings">
        <nav className="ct-settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => (
            <button type="button" key={section.id} onClick={() => open(section.id)} aria-current={active === section.id ? 'page' : undefined}>
              <span className="ct-ios-tile" data-tint={section.tint} data-size="sm">{createElement(section.icon, { ...ICON, 'aria-hidden': true })}</span>
              {section.label}
            </button>
          ))}
        </nav>
        <div className="ct-settings-body" key={active}>
          {panels[active]}
        </div>
      </div>
    </Box>
  );
};

export default Settings;
