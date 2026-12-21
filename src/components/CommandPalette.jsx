import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Dialog } from '@mui/material';
import { Search, CornerDownLeft, User, ArrowUpDown } from 'lucide-react';
import { NAV_ITEMS } from './layout/navConfig';
import UserAvatar from './atoms/UserAvatar';

const MAX_MEMBERS = 8;

/**
 * Ctrl/Cmd+K spotlight: jump to a page or open a member profile.
 * `navItems` defaults to every page; TopAppBar passes the role-filtered list.
 */
const CommandPalette = ({ open, onClose, members = [], navItems = NAV_ITEMS, onNavigate, onSelectMember }) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  // Reset query when palette opens
  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  const needle = query.trim().toLowerCase();

  const filteredNavs = useMemo(() => {
    if (!needle) return navItems;
    return navItems.filter((item) => item.text.toLowerCase().includes(needle));
  }, [needle, navItems]);

  const filteredMembers = useMemo(() => {
    if (!needle) return [];
    return members.filter(
      (m) =>
        m.name?.toLowerCase().includes(needle) ||
        m.email?.toLowerCase().includes(needle) ||
        m.branch?.toLowerCase().includes(needle)
    ).slice(0, MAX_MEMBERS);
  }, [needle, members]);

  const results = useMemo(() => [
    ...filteredNavs.map((item) => ({ type: 'nav', key: `nav-${item.path}`, item })),
    ...filteredMembers.map((member) => ({ type: 'member', key: `member-${member.id}`, member })),
  ], [filteredNavs, filteredMembers]);

  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  const choose = (result) => {
    if (!result) return;
    if (result.type === 'nav') onNavigate(result.item.path);
    else onSelectMember(result.member);
    onClose();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(results[activeIndex]);
    }
  };

  const renderRow = (result, index) => {
    const isActive = index === activeIndex;
    const common = {
      key: result.key,
      id: `cmdk-${result.key}`,
      role: 'option',
      'aria-selected': isActive,
      'data-active': isActive,
      className: 'cmdk-item',
      onMouseMove: () => setActive(index),
      onClick: () => choose(result),
    };
    if (result.type === 'nav') {
      return (
        <li {...common}>
          <span className="cmdk-icon">{result.item.icon}</span>
          <span className="cmdk-label">{`Go to ${result.item.text}`}</span>
          {isActive && <CornerDownLeft size={14} className="cmdk-enter" aria-hidden="true" />}
        </li>
      );
    }
    const { member } = result;
    return (
      <li {...common}>
        <UserAvatar name={member.name || member.email || ''} size={24} />
        <span className="cmdk-label">
          {member.name}
          <small>{[member.branch, member.email].filter(Boolean).join(' · ')}</small>
        </span>
        {isActive && <CornerDownLeft size={14} className="cmdk-enter" aria-hidden="true" />}
      </li>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      sx={{ '& .MuiDialog-container': { alignItems: { xs: 'flex-end', sm: 'flex-start' } } }}
      PaperProps={{
        'data-testid': 'command-palette-backdrop',
        className: 'cmdk',
        onClick: (e) => {
          if (e.target === e.currentTarget) {
            onClose();
          }
        },
        sx: { mt: { sm: '12vh' }, overflow: 'hidden' },
      }}
    >
      <div className="cmdk-search">
        <Search size={18} strokeWidth={1.75} aria-hidden="true" />
        <input
          autoFocus
          placeholder="Type a command or search..."
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onKeyDown={handleKeyDown}
          aria-label="Search pages and members"
          role="combobox"
          aria-expanded="true"
          aria-controls="cmdk-results"
          aria-activedescendant={results[activeIndex] ? `cmdk-${results[activeIndex].key}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        <kbd className="kbd">Esc</kbd>
      </div>

      <div className="cmdk-results" ref={listRef}>
        <ul id="cmdk-results" role="listbox" aria-label="Results">
          {filteredNavs.length > 0 && <li role="presentation" className="cmdk-group">Pages</li>}
          {results.slice(0, filteredNavs.length).map((result, index) => renderRow(result, index))}
          {filteredMembers.length > 0 && <li role="presentation" className="cmdk-group">Members</li>}
          {results.slice(filteredNavs.length).map((result, index) => renderRow(result, index + filteredNavs.length))}
        </ul>
        {results.length === 0 && (
          <div className="cmdk-empty">
            <User size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>No results found for "{query}"</span>
          </div>
        )}
      </div>

      <div className="cmdk-foot" aria-hidden="true">
        <span><ArrowUpDown size={12} /> Navigate</span>
        <span><CornerDownLeft size={12} /> Open</span>
      </div>
    </Dialog>
  );
};

export default CommandPalette;
