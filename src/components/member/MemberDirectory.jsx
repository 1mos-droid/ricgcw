import React, { useMemo } from 'react';
import { ButtonBase, Checkbox, IconButton } from '@mui/material';
import { MoreHorizontal, Phone } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import StatusChip from '../page/StatusChip';
import { getDirectoryName, groupMembersByLetter } from '../../utils/memberDirectory';
import { getStatusMeta, isLegacyVisitor } from './memberOptions';
import './MemberDirectory.css';

function MemberCard({ member, selected, onSelect, onOpen, onMenu }) {
  const name = getDirectoryName(member);
  const status = getStatusMeta(member.status);
  return (
    <li className="md-card" data-selected={selected}>
      <div className="md-card-tools">
        <Checkbox size="small" checked={selected} onChange={() => onSelect(member.id)} slotProps={{ input: { 'aria-label': `Select ${name}` } }} />
        <IconButton size="small" aria-label={`Actions for ${name}`} onClick={(event) => onMenu(event, member)}>
          <MoreHorizontal size={18} strokeWidth={1.75} />
        </IconButton>
      </div>
      <ButtonBase className="md-card-open" onClick={() => onOpen(member)} aria-label={`View ${name}`}>
        <UserAvatar name={name} src={member.photoURL || member.photoUrl || ''} size={56} />
        <strong className="md-card-name" title={name}>{name}</strong>
        <span className="md-card-meta"><span className="md-mono">{member.memberId || 'ID pending'}</span> · {member.branch || 'Main'}</span>
        <span className="md-card-phone">{member.phone ? <><Phone size={13} strokeWidth={1.75} aria-hidden="true" />{member.phone}</> : 'No phone'}</span>
        <span className="md-card-chips">
          <StatusChip tone={status.tone} label={status.label} />
          {member.department && <StatusChip tone="brand" dot={false} label={member.department} />}
          {isLegacyVisitor(member) && <StatusChip tone="neutral" dot={false} label="Legacy visitor" />}
        </span>
      </ButtonBase>
    </li>
  );
}

/**
 * Card grid of members grouped under A–Z headings. Selection is controlled by
 * the parent (`selectedIds` / `onSelectionChange`).
 */
export default function MemberDirectory({ members, selectedIds = [], onSelectionChange, onOpen, onMenu }) {
  const groups = useMemo(() => groupMembersByLetter(members), [members]);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const toggle = (memberId) => onSelectionChange(selected.has(memberId)
    ? selectedIds.filter((value) => value !== memberId)
    : [...selectedIds, memberId]);

  return (
    <div className="md-grid-wrap">
      {groups.map((group) => (
        <section key={group.letter} className="md-group" aria-label={group.letter === '#' ? 'Other names' : `Names starting with ${group.letter}`}>
          <h3 className="md-letter">{group.letter === '#' ? 'Other' : group.letter}<span>{group.members.length}</span></h3>
          <ul className="md-grid">
            {group.members.map((member) => (
              <MemberCard key={member.id} member={member} selected={selected.has(member.id)} onSelect={toggle} onOpen={onOpen} onMenu={onMenu} />
            ))}
          </ul>
        </section>
      ))}
      <p className="md-end">{members.length} {members.length === 1 ? 'member' : 'members'} · A to Z</p>
    </div>
  );
}
