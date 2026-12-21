import React from 'react';
import { IconButton, Skeleton } from '@mui/material';
import { MoreHorizontal } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import { getAccountState, getRoleMeta } from './usersMeta';
import './users.css';

const branchLabel = (user) => (user.branch === 'all' ? 'All branches' : user.branch);

/**
 * Phone list of accounts: an inset grouped list with avatar, name, email and
 * one "Role · Branch · Status" line, plus a menu button per row.
 */
export default function UsersMobileList({ users, loading = false, empty, onMenu }) {
  if (loading) {
    return (
      <ul className="um-m-list" aria-busy="true" aria-label="User accounts">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="um-m-row">
            <Skeleton variant="circular" width={40} height={40} />
            <span className="um-m-text"><Skeleton width="50%" height={16} /><Skeleton width="70%" height={14} /></span>
          </li>
        ))}
      </ul>
    );
  }
  if (users.length === 0) return empty;
  return (
    <ul className="um-m-list" aria-label="User accounts">
      {users.map((user) => {
        const label = user.name || user.email || user.id;
        const state = getAccountState(user);
        const meta = [getRoleMeta(user.role).label, branchLabel(user), state.label].filter(Boolean).join(' · ');
        return (
          <li key={user.id} className="um-m-row">
            <UserAvatar name={user.name || user.email} size={40} />
            <span className="um-m-text">
              <strong>{user.name || '(no name)'}</strong>
              <span>{user.email || user.id}</span>
              <span className="um-m-meta" data-tone={state.tone}>{meta}</span>
            </span>
            <IconButton size="small" aria-label={`Actions for ${label}`} onClick={(event) => onMenu(event, user)}><MoreHorizontal size={18} strokeWidth={1.75} /></IconButton>
          </li>
        );
      })}
    </ul>
  );
}
