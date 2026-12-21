import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Button, Divider, IconButton, ListItemIcon, Menu, MenuItem, useMediaQuery, useTheme } from '@mui/material';
import { MoreHorizontal, ShieldCheck, ShieldOff, UserPlus, UserX } from 'lucide-react';
import { collection, deleteDoc, doc, getDocs, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import NewUserDialog from '../components/NewUserDialog';
import PageHeader from '../components/page/PageHeader';
import Section from '../components/page/Section';
import Toolbar from '../components/page/Toolbar';
import DataList from '../components/page/DataList';
import EmptyState from '../components/page/EmptyState';
import StatusChip from '../components/page/StatusChip';
import UserAvatar from '../components/atoms/UserAvatar';
import PendingApprovals from '../components/users/PendingApprovals';
import RolePermissions from '../components/users/RolePermissions';
import RoleChip from '../components/users/RoleChip';
import UsersMobileList from '../components/users/UsersMobileList';
import { getAccountState } from '../components/users/usersMeta';
import '../components/users/users.css';

const ICON = { size: 18, strokeWidth: 1.75 };

const formatDate = (value) => {
  if (!value || value === 'Never') return '—';
  try {
    return format(new Date(value), 'd MMM yyyy');
  } catch {
    return '—';
  }
};

const UserManagement = () => {
  const theme = useTheme();
  const isCompact = useMediaQuery(theme.breakpoints.down('md'));
  const { showNotification, showConfirmation } = useWorkspace();
  const { user: currentUser } = useAuth();
  const canGrantAdmin = currentUser?.role === 'admin' || currentUser?.role === 'developer';

  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [menu, setMenu] = useState({ anchor: null, user: null });
  const [busyId, setBusyId] = useState(null);
  const [isNewUserDialogOpen, setIsNewUserDialogOpen] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'users'));
      setUsers(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('User Fetch Error:', err);
      showNotification('Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showNotification]);

  useEffect(() => { document.title = 'Users and roles | RICGCW'; }, []);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const closeMenu = () => setMenu({ anchor: null, user: null });

  const onUserAdded = (newUser) => {
    setUsers((prev) => [newUser, ...prev]);
    showNotification('System access granted successfully!', 'success');
  };

  // Grants or removes staff access. Self-registered accounts arrive as
  // 'guest' with the branch they asked for in `requestedBranch`.
  const applyRole = async (target, role) => {
    setBusyId(target.id);
    try {
      const changes = { role, status: 'Active' };
      if (role !== 'guest' && target.requestedBranch && (!target.branch || target.status === 'Pending')) {
        changes.branch = target.requestedBranch;
      }
      await updateDoc(doc(db, 'users', target.id), changes);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? { ...u, ...changes } : u)));
      showNotification(`${target.name || target.id} is now ${role.replace('_', ' ')}.`, 'success');
    } catch (err) {
      console.error('Role Update Error:', err?.code || err?.message);
      showNotification('Failed to update access. You may not have permission to change this account.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetRole = (role) => {
    const target = menu.user;
    closeMenu();
    if (target) applyRole(target, role);
  };

  // Rejecting keeps the account but leaves it without staff access.
  const handleReject = (target) => applyRole(target, 'guest');

  const handleDelete = () => {
    const target = menu.user;
    closeMenu();
    if (!target) return;
    showConfirmation({
      title: 'Revoke access',
      message: `Permanently remove access for ${target.name}? This will only remove the user record from the system registry, not their authentication account.`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'users', target.id));
          showNotification('Access revoked.');
          fetchUsers();
        } catch {
          showNotification('Failed to revoke access.', 'error');
        }
      },
    });
  };

  const filteredUsers = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return users.filter((u) => [u.name, u.email, u.firebaseUid, u.appwriteId].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [users, searchTerm]);
  const pending = useMemo(() => filteredUsers.filter((u) => u.status === 'Pending'), [filteredUsers]);
  const others = useMemo(() => filteredUsers.filter((u) => u.status !== 'Pending'), [filteredUsers]);

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (u) => (
        <span className="um-person">
          <UserAvatar name={u.name || u.email} size={32} />
          <span className="um-person-text"><strong>{u.name || '(no name)'}</strong><span>{u.email || u.id}</span></span>
        </span>
      ),
    },
    { key: 'role', label: 'Role', render: (u) => <RoleChip role={u.role} /> },
    { key: 'branch', label: 'Branch', hideBelow: 'md', render: (u) => (u.branch === 'all' ? 'All branches' : (u.branch || <span className="um-muted">—</span>)) },
    {
      key: 'status',
      label: 'Status',
      render: (u) => { const state = getAccountState(u); return <StatusChip tone={state.tone} label={state.label} />; },
    },
    {
      key: 'labels',
      label: 'Labels',
      hideBelow: 'lg',
      mobile: 'hidden',
      render: (u) => (u.labels?.length ? <span className="um-labels">{u.labels.map((label) => <StatusChip key={label} tone="neutral" dot={false} label={label} />)}</span> : <span className="um-muted">—</span>),
    },
    {
      key: 'access',
      label: 'Last access',
      hideBelow: 'lg',
      render: (u) => (getAccountState(u).isLinked ? (u.accessedAt ? formatDate(u.accessedAt) : 'Recent') : formatDate(u.lastActive)),
    },
  ];

  const emptyUsers = <EmptyState compact icon={UserX} title={searchTerm ? 'No users match your search' : 'No other accounts yet'} description={searchTerm ? 'Try a different name or email.' : 'Accounts you grant access to will appear here.'} />;

  return (
    <div style={{ paddingBottom: 48 }}>
      <PageHeader
        title="Users and roles"
        description="Approve new sign-ups and decide who can manage the church."
        meta={!loading && <StatusChip tone="neutral" dot={false} label={`${users.length} accounts`} />}
        actions={<Button variant="contained" startIcon={<UserPlus {...ICON} />} onClick={() => setIsNewUserDialogOpen(true)}>Grant access</Button>}
      />

      <PendingApprovals users={pending} canGrantAdmin={canGrantAdmin} busyId={busyId} onApprove={applyRole} onReject={handleReject} />

      <Toolbar search={{ value: searchTerm, onChange: setSearchTerm, placeholder: 'Search name, email or ID' }} />

      <Section padding="none">
        {isCompact ? (
          <UsersMobileList users={others} loading={loading} empty={emptyUsers} onMenu={(event, u) => setMenu({ anchor: event.currentTarget, user: u })} />
        ) : (
          <DataList
            ariaLabel="User accounts"
            columns={columns}
            rows={others}
            loading={loading}
            empty={emptyUsers}
            rowActions={(u) => <IconButton size="small" aria-label={`Actions for ${u.name || u.id}`} onClick={(event) => setMenu({ anchor: event.currentTarget, user: u })}><MoreHorizontal {...ICON} /></IconButton>}
          />
        )}
      </Section>

      <div style={{ marginTop: 24 }}><RolePermissions /></div>

      <Menu anchorEl={menu.anchor} open={Boolean(menu.anchor)} onClose={closeMenu}>
        {menu.user?.requestedRole && menu.user?.status === 'Pending' && (
          <MenuItem disabled sx={{ fontSize: '0.75rem', opacity: '1 !important' }}>
            Requested: {String(menu.user.requestedRole).replace('_', ' ')} · {menu.user.requestedBranch || 'all'}
          </MenuItem>
        )}
        <MenuItem onClick={() => handleSetRole('branch_admin')} disabled={menu.user?.role === 'branch_admin'}>
          <ListItemIcon><ShieldCheck {...ICON} /></ListItemIcon>Make branch admin
        </MenuItem>
        {canGrantAdmin && (
          <MenuItem onClick={() => handleSetRole('admin')} disabled={menu.user?.role === 'admin'}>
            <ListItemIcon><ShieldCheck {...ICON} /></ListItemIcon>Make system admin
          </MenuItem>
        )}
        <MenuItem onClick={() => handleSetRole('guest')} disabled={(menu.user?.role || 'guest') === 'guest'}>
          <ListItemIcon><ShieldOff {...ICON} /></ListItemIcon>Remove staff access
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}><UserX {...ICON} /></ListItemIcon>Revoke access
        </MenuItem>
      </Menu>

      <NewUserDialog open={isNewUserDialogOpen} onClose={() => setIsNewUserDialogOpen(false)} onUserAdded={onUserAdded} />
    </div>
  );
};

export default UserManagement;
