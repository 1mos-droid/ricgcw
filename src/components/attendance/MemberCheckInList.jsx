import React, { memo, useDeferredValue, useMemo, useState } from 'react';
import { Button, ButtonBase, Skeleton } from '@mui/material';
import { Check, Search, Users, X } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import EmptyState from '../page/EmptyState';
import './attendance.css';

const FILTERS = [
  { value: 'all', label: 'Everyone' },
  { value: 'present', label: 'Present' },
  { value: 'absent', label: 'Not yet' },
];

const matches = (member, query) => {
  if (!query) return true;
  return String(member.name || '').toLowerCase().includes(query)
    || String(member.memberId || '').toLowerCase().includes(query);
};

const MemberRow = memo(({ member, checked, onToggle }) => (
  <li>
    <ButtonBase
      className="att-row"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onToggle(member.id)}
      focusRipple
    >
      <UserAvatar name={member.name} size={40} />
      <span className="att-row-text">
        <span className="att-row-name">{member.name}</span>
        <span className="att-row-meta">{member.memberId || 'No member ID'}</span>
      </span>
      <span className="att-check" aria-hidden><Check size={16} strokeWidth={2.5} /></span>
    </ButtonBase>
  </li>
));
MemberRow.displayName = 'MemberRow';

/**
 * Fast member check-in list: one big search box, a Present / Not yet filter
 * and a check toggle per row.
 *
 * @param {object} props
 * @param {Array<object>} props.members - Roster for the selected branch.
 * @param {Set<string>} props.selected - Member ids marked present.
 * @param {(id: string) => void} props.onToggle
 * @param {(ids: string[]) => void} props.onSelectMany - Marks every listed member present.
 * @param {() => void} props.onClear
 * @param {boolean} props.loading
 * @param {string} [props.branch] - For the empty message.
 * @param {React.ReactNode} [props.scanner] - Scanner panel shown above the list.
 */
const MemberCheckInList = ({ members, selected, onToggle, onSelectMany, onClear, loading, branch, scanner }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const query = useDeferredValue(search.trim().toLowerCase());

  const searched = useMemo(() => members.filter((m) => matches(m, query)), [members, query]);
  const presentCount = useMemo(() => members.reduce((n, m) => n + (selected.has(m.id) ? 1 : 0), 0), [members, selected]);
  const visible = useMemo(() => {
    if (filter === 'present') return searched.filter((m) => selected.has(m.id));
    if (filter === 'absent') return searched.filter((m) => !selected.has(m.id));
    return searched;
  }, [searched, selected, filter]);

  const counts = { all: members.length, present: presentCount, absent: members.length - presentCount };

  return (
    <section className="att-roster" aria-label="Member check-in">
      <div className="att-roster-head">
        <div className="att-roster-top">
          <h2 className="att-roster-title">Members<span>{members.length}</span></h2>
          <div className="att-roster-bulk">
            <Button size="small" variant="text" onClick={() => onSelectMany(visible.map((m) => m.id))} disabled={visible.length === 0}>
              Mark all shown
            </Button>
            <Button size="small" variant="text" onClick={onClear} disabled={selected.size === 0}>
              Clear
            </Button>
          </div>
        </div>
        <div className="att-search" role="search">
          <Search size={18} strokeWidth={1.75} aria-hidden />
          <label htmlFor="att-member-search" className="visually-hidden">Search members</label>
          <input
            id="att-member-search"
            type="search"
            placeholder="Search by name or member ID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
            enterKeyHint="search"
          />
          {search && (
            <button type="button" className="att-search-clear" aria-label="Clear search" onClick={() => setSearch('')}>
              <X size={16} strokeWidth={2} />
            </button>
          )}
        </div>
        <div className="att-segment" role="group" aria-label="Show">
          {FILTERS.map((f) => (
            <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.label}<b>{counts[f.value]}</b>
            </button>
          ))}
        </div>
      </div>

      {scanner}

      {loading ? (
        <ul className="att-rows" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="att-row" style={{ cursor: 'default' }}>
              <Skeleton variant="circular" width={40} height={40} />
              <span className="att-row-text"><Skeleton width="60%" /><Skeleton width="30%" /></span>
            </li>
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <EmptyState
          compact
          icon={Users}
          title={members.length === 0 ? 'No members found' : 'No one matches'}
          description={members.length === 0
            ? (branch ? `No members registered for ${branch} branch.` : 'No members found in the registry.')
            : 'Try another name, or change the filter.'}
        />
      ) : (
        <ul className="att-rows">
          {visible.map((member) => (
            <MemberRow key={member.id} member={member} checked={selected.has(member.id)} onToggle={onToggle} />
          ))}
        </ul>
      )}
    </section>
  );
};

export default MemberCheckInList;
