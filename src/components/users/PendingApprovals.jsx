import React from 'react';
import { Button } from '@mui/material';
import { Check, Clock, X } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import Section from '../page/Section';
import RoleChip from './RoleChip';
import { getApprovalRole, getRoleMeta } from './usersMeta';
import './users.css';

const ICON = { size: 16, strokeWidth: 1.75 };

/**
 * Accounts waiting for an administrator, shown above the users table with
 * one-tap Approve and Reject.
 */
export default function PendingApprovals({ users, canGrantAdmin, onApprove, onReject, busyId }) {
  if (!users.length) return null;
  return (
    <Section
      title={`Awaiting approval · ${users.length}`}
      description="New sign-ups have no staff access until you approve them."
      padding="none"
      sx={{ mb: 3, borderColor: 'var(--color-warning)' }}
    >
      <ul className="um-pending">
        {users.map((user) => {
          const { role, downgraded } = getApprovalRole(user, canGrantAdmin);
          const busy = busyId === user.id;
          return (
            <li key={user.id}>
              <UserAvatar name={user.name || user.email} size={40} />
              <div className="um-pending-main">
                <strong>{user.name || user.email || user.id}</strong>
                <span>{user.email || user.id}</span>
                <span className="um-pending-request">
                  <Clock size={13} strokeWidth={1.75} aria-hidden="true" />
                  {user.requestedRole
                    ? <>Asked for <RoleChip role={user.requestedRole} /> · {user.requestedBranch === 'all' ? 'all branches' : (user.requestedBranch || 'all branches')}</>
                    : 'Signed in without a request'}
                </span>
                {downgraded && <span className="um-pending-note">Only a system admin can grant system admin, so approving gives branch admin.</span>}
              </div>
              <div className="um-pending-actions">
                <Button variant="outlined" color="error" size="small" startIcon={<X {...ICON} />} onClick={() => onReject(user)} disabled={busy}>Reject</Button>
                <Button variant="contained" size="small" startIcon={<Check {...ICON} />} onClick={() => onApprove(user, role)} disabled={busy}>
                  Approve as {getRoleMeta(role).label.toLowerCase()}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
