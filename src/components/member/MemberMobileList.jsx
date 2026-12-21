import React, { useMemo } from 'react';
import { ButtonBase, Checkbox, Skeleton } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import { getDirectoryName, groupMembersByLetter } from '../../utils/memberDirectory';
import { getStatusMeta } from './memberOptions';
import './MemberDirectory.css';

const secondaryLine = (member) => [member.department, member.branch || 'Main'].filter(Boolean).join(' · ');

function MemberRow({ member, selectMode, selected, onOpen, onToggle }) {
  const name = getDirectoryName(member);
  const status = getStatusMeta(member.status);
  const activate = () => (selectMode ? onToggle(member.id) : onOpen(member));
  return (
    <li className="mm-item" data-selected={selected}>
      <ButtonBase className="mm-row" onClick={activate} aria-label={selectMode ? `Select ${name}` : `View ${name}`} aria-pressed={selectMode ? selected : undefined}>
        {selectMode && <Checkbox className="mm-check" size="small" checked={selected} tabIndex={-1} disableRipple slotProps={{ input: { 'aria-hidden': true } }} />}
        <UserAvatar name={name} src={member.photoURL || member.photoUrl || ''} size={36} />
        <span className="mm-text">
          <strong>{name}</strong>
          <span>{secondaryLine(member)}</span>
        </span>
        {status.tone !== 'success' && <span className="mm-dot" data-tone={status.tone} title={status.label} role="img" aria-label={`Status ${status.label}`} />}
        {!selectMode && <ChevronRight className="mm-chevron" size={16} strokeWidth={2} aria-hidden="true" />}
      </ButtonBase>
    </li>
  );
}

/**
 * Phone directory: an iOS Contacts style inset grouped list with one 56px row
 * per member, grouped under A-Z headings. A trailing dot appears only for
 * members who are not active; checkboxes only appear in select mode.
 */
export default function MemberMobileList({ members, loading = false, selectMode = false, selectedIds = [], onToggle, onOpen }) {
  const groups = useMemo(() => groupMembersByLetter(members), [members]);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  if (loading) {
    return (
      <div className="mm-wrap" aria-busy="true">
        <ul className="mm-group">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index} className="mm-item">
              <div className="mm-row mm-skeleton">
                <Skeleton variant="circular" width={36} height={36} />
                <span className="mm-text"><Skeleton width="55%" height={16} /><Skeleton width="35%" height={14} /></span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="mm-wrap">
      {groups.map((group) => (
        <section key={group.letter} aria-label={group.letter === '#' ? 'Other names' : `Names starting with ${group.letter}`}>
          <h3 className="mm-letter">{group.letter === '#' ? 'Other' : group.letter}</h3>
          <ul className="mm-group">
            {group.members.map((member) => (
              <MemberRow key={member.id} member={member} selectMode={selectMode} selected={selected.has(member.id)} onOpen={onOpen} onToggle={onToggle} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
