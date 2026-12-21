import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Skeleton, Switch, TextField } from '@mui/material';
import { Fingerprint, RotateCcw, Users, UserRound } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { syncMemberDepartments } from '../utils/syncDepartments';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import Toolbar from '../components/page/Toolbar';
import StatusChip from '../components/page/StatusChip';
import EmptyState from '../components/page/EmptyState';
import UserAvatar from '../components/atoms/UserAvatar';
import '../components/content/content.css';

const ICON = { size: 18, strokeWidth: 1.75 };

const Developer = () => {
  const { user: originalUser } = useAuth();
  const { maintenance, toggleMaintenance, startMimicking, stopMimicking, mimicData, showNotification } = useWorkspace();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [maintMessage, setMaintMessage] = useState(maintenance?.message || '');
  const [syncing, setSyncing] = useState(false);
  const [metadataSyncing, setMetadataSyncing] = useState(false);
  const deferredSearch = useDeferredValue(searchTerm);

  useEffect(() => {
    document.title = 'Developer console | RICGCW';
  }, []);

  useEffect(() => {
    let cancelled = false;
    getDocs(collection(db, 'users'))
      .then((snapshot) => { if (!cancelled) setUsers(snapshot.docs.map((d) => d.data())); })
      .catch((err) => console.error('Error fetching users:', err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const handleSyncMetadata = async () => {
    setMetadataSyncing(true);
    try {
      if (auth.currentUser) await auth.currentUser.reload();
      showNotification('Local profile metadata synced with Firebase.', 'success');
    } catch {
      showNotification('Failed to sync metadata.', 'error');
    } finally {
      setMetadataSyncing(false);
    }
  };

  const handleMaintenanceToggle = (e) => {
    toggleMaintenance(e.target.checked, maintMessage);
    showNotification(`Maintenance mode ${e.target.checked ? 'activated' : 'deactivated'}`, e.target.checked ? 'warning' : 'success');
  };

  const handleSyncDepartments = async () => {
    setSyncing(true);
    try {
      const { updatedCount, summary } = await syncMemberDepartments();
      showNotification(`Sync complete: ${updatedCount} members updated.`, updatedCount > 0 ? 'success' : 'info');
      if (updatedCount > 0) console.log('Sync Summary:', summary);
    } catch (err) {
      console.error('Sync Error:', err);
      showNotification('Failed to sync member departments.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = deferredSearch.toLowerCase();
    return users.filter((u) => u.email?.toLowerCase().includes(q) || u.name?.toLowerCase().includes(q));
  }, [users, deferredSearch]);

  const maintenanceOn = Boolean(maintenance?.active);
  const status = [
    { label: 'Signed in as', value: originalUser?.email },
    { label: 'Acting as', value: mimicData?.email || originalUser?.email },
    { label: 'Active role', value: mimicData?.role || originalUser?.role },
    { label: 'Active branch', value: mimicData?.branch || originalUser?.branch },
    { label: 'Maintenance', value: maintenanceOn ? 'On' : 'Off' },
  ];

  return (
    <Box>
      <PageHeader
        title="Developer console"
        description="Maintenance mode, registry tools and identity testing."
        meta={<StatusChip tone={maintenanceOn ? 'warning' : 'success'} label={maintenanceOn ? 'Maintenance on' : 'App live'} />}
      />

      <dl className="ct-kv" style={{ margin: '0 0 16px' }}>
        {status.map((item) => (
          <div key={item.label}><dt>{item.label}</dt><dd>{item.value || '—'}</dd></div>
        ))}
      </dl>

      <div className="ct-console">
        <Section
          className="ct-span-6"
          title="Maintenance mode"
          description="Only developers can use the app while this is on."
          actions={<Switch checked={maintenanceOn} onChange={handleMaintenanceToggle} color="warning" inputProps={{ 'aria-label': 'Maintenance mode' }} />}
        >
          <TextField
            fullWidth
            label="Message shown to everyone"
            placeholder="Explain why the app is down and when it will be back…"
            value={maintMessage}
            onChange={(e) => setMaintMessage(e.target.value)}
            multiline
            minRows={3}
          />
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1.5 }}>
            <Button variant="outlined" onClick={() => toggleMaintenance(maintenance?.active, maintMessage)}>Update message</Button>
          </Box>
        </Section>

        <Section className="ct-span-6" title="Registry tools" description="Recalculate member departments from their current age.">
          <ul className="ct-rules">
            <li><span>Under 13</span><span className="mono">Children’s Court</span></li>
            <li><span>13 to 35</span><span className="mono">Youth Ministry</span></li>
          </ul>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
            <Button
              variant="outlined"
              disabled={syncing}
              onClick={handleSyncDepartments}
              startIcon={syncing ? <CircularProgress size={16} /> : <Users {...ICON} />}
            >
              {syncing ? 'Syncing registry…' : 'Sync member departments'}
            </Button>
            <Button
              variant="text"
              disabled={metadataSyncing}
              onClick={handleSyncMetadata}
              startIcon={metadataSyncing ? <CircularProgress size={16} /> : <Fingerprint {...ICON} />}
            >
              {metadataSyncing ? 'Refreshing…' : 'Refresh my Firebase profile'}
            </Button>
          </Box>
        </Section>

        <Section
          title="Identity mimicry"
          description="See the app exactly as another user does. Nothing is changed on their account."
          padding="none"
          actions={mimicData ? <Button size="small" variant="outlined" startIcon={<RotateCcw size={16} strokeWidth={1.75} />} onClick={stopMimicking}>Restore my identity</Button> : null}
        >
          <Box sx={{ p: 2, pb: 0 }}>
            {mimicData ? (
              <Alert severity="info" icon={<UserRound {...ICON} />}>
                Acting as <strong>{mimicData.name}</strong> · {mimicData.role} · {mimicData.branch}
              </Alert>
            ) : (
              <Alert severity="success" icon={<UserRound {...ICON} />}>Using your own identity{originalUser?.name ? `: ${originalUser.name}` : ''}.</Alert>
            )}
            <Box sx={{ mt: 2 }}>
              <Toolbar search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search users by name or email' }} />
            </Box>
          </Box>
          <div className="ct-list" role="list" aria-label="Users">
            {loading ? (
              <Box sx={{ px: 2, pb: 2 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={52} />)}</Box>
            ) : filteredUsers.length === 0 ? (
              <EmptyState compact icon={Users} title="No users found" />
            ) : filteredUsers.map((u) => (
              <div className="ct-list-row" role="listitem" key={u.email}>
                <UserAvatar name={u.name || u.email} size={32} />
                <div className="ct-list-main">
                  <strong>{u.name || u.email}</strong>
                  <span>{u.role} · {u.branch || 'No branch'} · <span className="mono">{u.email}</span></span>
                </div>
                <Button size="small" variant="outlined" onClick={() => startMimicking(u)} disabled={u.email === originalUser?.email}>
                  Mimic
                </Button>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </Box>
  );
};

export default Developer;
