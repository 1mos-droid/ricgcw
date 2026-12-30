import React, { useEffect, useRef, useState } from 'react';
import { Button, Drawer, IconButton, ListItemIcon, Menu, MenuItem, Tab, Tabs, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { Mail, MoreHorizontal, Pencil, Phone, Trash2, X } from 'lucide-react';
import { getMembers } from '../services/memberService';
import UserAvatar from './atoms/UserAvatar';
import StatusChip from './page/StatusChip';
import MemberFormFields from './member/MemberFormFields';
import { applyFieldChange, buildMemberForm, getStatusMeta, isLegacyVisitor } from './member/memberOptions';
import ProfileOverview from './member/profile/ProfileOverview';
import ProfileAttendance from './member/profile/ProfileAttendance';
import ProfileMilestones from './member/profile/ProfileMilestones';
import ProfileFamily from './member/profile/ProfileFamily';
import ProfileGiving from './member/profile/ProfileGiving';
import ProfileNotes from './member/profile/ProfileNotes';
import './member/MemberProfile.css';

const ICON = { size: 18, strokeWidth: 1.75 };

const PROFILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'attendance', label: 'Attendance' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'family', label: 'Family' },
  { id: 'giving', label: 'Giving' },
  { id: 'notes', label: 'Notes' },
];

const resolveTab = (value) => {
  if (typeof value === 'number') return PROFILE_TABS[value]?.id || 'overview';
  return PROFILE_TABS.some((tab) => tab.id === value) ? value : 'overview';
};

/**
 * Member profile: a right-hand drawer on desktop and a full-screen sheet on
 * phones. Header with identity and quick actions, then tabbed detail. Edit
 * mode swaps the tabs for the full member form.
 */
const MemberDetailsDialog = ({ open, onClose, member, onEdit, onDelete, initialTab = 'overview', directory }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [tab, setTab] = useState(() => resolveTab(initialTab));
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(() => buildMemberForm(member || {}));
  const [errors, setErrors] = useState({});
  const [fetched, setFetched] = useState([]);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const composerRef = useRef(null);
  const titleId = React.useId();

  // Linked spouse/children names come from the page's directory when it has one.
  useEffect(() => {
    if (!open || directory) return undefined;
    let cancelled = false;
    getMembers()
      .then((result) => {
        if (!cancelled && result.success && result.data) {
          setFetched(result.data.map((entry) => ({ id: entry.id, name: entry.name, memberId: entry.memberId })));
        }
      })
      .catch((err) => console.error('Fetch members error:', err));
    return () => { cancelled = true; };
  }, [open, directory]);

  useEffect(() => {
    if (!member) return;
    setForm(buildMemberForm(member));
    setErrors({});
    setIsEditing(false);
    setTab(resolveTab(initialTab));
  }, [member, open, initialTab]);

  if (!member) return null;

  const people = directory || fetched;
  const status = getStatusMeta(member.status);
  const legacyVisitor = isLegacyVisitor(member);

  const onField = (name, value) => {
    setForm((previous) => applyFieldChange(previous, name, value));
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: '' }));
  };

  const handleSave = () => {
    if (!String(form.name || '').trim()) {
      setErrors({ name: 'Name is required' });
      return;
    }
    onEdit(member.id, form);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setForm(buildMemberForm(member));
    setErrors({});
    setIsEditing(false);
  };

  const openComposer = () => {
    setTab('notes');
    setTimeout(() => composerRef.current?.focus(), 50);
  };

  const panel = {
    overview: <ProfileOverview member={member} />,
    attendance: <ProfileAttendance member={member} directory={people} />,
    milestones: <ProfileMilestones member={member} />,
    family: <ProfileFamily member={member} directory={people} />,
    giving: <ProfileGiving member={member} />,
    notes: <ProfileNotes member={member} composerRef={composerRef} />,
  }[tab];

  return (
    <Drawer
      anchor={isMobile ? 'bottom' : 'right'}
      open={open}
      onClose={onClose}
      PaperProps={{ className: 'mp-paper', role: 'dialog', 'aria-modal': true, 'aria-labelledby': titleId, elevation: 0 }}
    >
      <header className="mp-head">
        <div className="mp-head-bar">
          <span className="mp-eyebrow">{isEditing ? 'Editing profile' : 'Member profile'}</span>
          <div className="mp-head-tools">
            {!isEditing && (
              <>
                <Tooltip title="More actions">
                  <IconButton size="small" aria-label="More actions" onClick={(event) => setMenuAnchor(event.currentTarget)}><MoreHorizontal {...ICON} /></IconButton>
                </Tooltip>
                <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                  <MenuItem onClick={() => { setMenuAnchor(null); onDelete(member.id); }} sx={{ color: 'error.main' }}>
                    <ListItemIcon sx={{ color: 'inherit' }}><Trash2 {...ICON} /></ListItemIcon>
                    Remove member
                  </MenuItem>
                </Menu>
              </>
            )}
            <IconButton size="small" aria-label="Close profile" onClick={onClose}><X {...ICON} /></IconButton>
          </div>
        </div>

        <div className="mp-identity">
          <UserAvatar name={member.name} src={member.photoURL || member.photoUrl || ''} size={56} />
          <div className="mp-identity-text">
            <h2 className="mp-name" id={titleId}>{member.name}</h2>
            <div className="mp-chips">
              <StatusChip tone={status.tone} label={status.label} />
              <span className="mp-id">{member.memberId || 'No ID'}</span>
              {member.branch && <StatusChip tone="neutral" dot={false} label={member.branch} />}
              {member.department && <StatusChip tone="brand" dot={false} label={member.department} />}
              {legacyVisitor && <StatusChip tone="neutral" dot={false} label="Legacy visitor record" title="Created before visitors were counted anonymously" />}
            </div>
          </div>
        </div>

        {!isEditing && (
          <>
            <div className="mp-quick">
              <Button size="small" variant="contained" startIcon={<Pencil size={16} strokeWidth={1.75} />} onClick={() => setIsEditing(true)}>Edit profile</Button>
              {member.phone && <Button size="small" variant="outlined" component="a" href={`tel:${member.phone}`} startIcon={<Phone size={16} strokeWidth={1.75} />}>Call</Button>}
              <Button size="small" variant="outlined" startIcon={<Mail size={16} strokeWidth={1.75} />} onClick={openComposer} disabled={!member.email}>Message</Button>
            </div>
            <Tabs className="mp-tabs" value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons={false} aria-label="Profile sections">
              {PROFILE_TABS.map((entry) => <Tab key={entry.id} value={entry.id} label={entry.label} />)}
            </Tabs>
          </>
        )}
      </header>

      <div className="mp-body" role={isEditing ? undefined : 'tabpanel'} aria-label={isEditing ? undefined : PROFILE_TABS.find((entry) => entry.id === tab)?.label}>
        {isEditing ? (
          <MemberFormFields form={form} errors={errors} onField={onField} directory={people} excludeId={member.id} showStatus showGrowthPath autoFocus />
        ) : panel}
      </div>

      {isEditing && (
        <footer className="mp-foot">
          <Button variant="outlined" onClick={handleCancelEdit}>Cancel</Button>
          <Button variant="contained" onClick={handleSave}>Save changes</Button>
        </footer>
      )}
    </Drawer>
  );
};

export default MemberDetailsDialog;
