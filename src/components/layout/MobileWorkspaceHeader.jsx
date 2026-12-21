import React, { useEffect, useId, useState } from 'react';
import { IconButton, Menu, MenuItem, ListItemIcon, ListSubheader, Divider } from '@mui/material';
import { Search, MoreHorizontal, Moon, Sun, CalendarDays, MapPin, Check } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import './MobileWorkspaceHeader.css';

const CAMPUSES = ['Mallam', 'Kokrobitey', 'Langma', 'Diaspora'];

// iOS pattern: the page's own large title (PageHeader) scrolls away and the
// compact bar fades in a small centred title once the user has scrolled.
const useScrolled = (threshold = 28) => {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [threshold]);
  return scrolled;
};

export default function MobileWorkspaceHeader({ department, branch, canSwitchCampus, onCampusChange, user, pageTitle, onSearch, onProfileClick, mode, onToggleTheme, onUpdates, notificationCount = 0 }) {
  const [anchor, setAnchor] = useState(null);
  const id = useId();
  const scrolled = useScrolled();
  const campus = branch && branch !== 'all' ? branch : null;
  const contextLabel = campus ? [department, campus].filter(Boolean).join(' · ') : department;
  const choose = (action) => { setAnchor(null); action(); };
  const chooseCampus = (value) => {
    setAnchor(null);
    if ((branch || 'all') !== value) onCampusChange({ target: { value } });
  };
  return (
    <header className="mobile-topbar mobile-workspace-header" data-scrolled={scrolled}>
      <div className="mobile-header-primary">
        <div className="mobile-header-brand">
          <span className="mobile-header-mark"><img src="/ricgcw.png" alt="" width="22" height="22" /></span>
          <div className="mobile-header-context">
            <strong>RICGCW</strong>
            <span title={contextLabel}>{contextLabel || 'Church workspace'}</span>
          </div>
        </div>
        {pageTitle && <div className="mobile-header-title" aria-hidden={!scrolled}>{pageTitle}</div>}
        <div className="mobile-header-actions">
          <IconButton aria-label="Open Search" onClick={onSearch}><Search size={20} strokeWidth={1.75} /></IconButton>
          <IconButton aria-label="More header actions" aria-controls={anchor ? id : undefined} aria-haspopup="menu" aria-expanded={Boolean(anchor)} onClick={(event) => setAnchor(event.currentTarget)}><MoreHorizontal size={20} strokeWidth={1.75} /></IconButton>
          <IconButton aria-label="Open account menu" aria-haspopup="menu" onClick={onProfileClick}><UserAvatar name={user?.name || user?.email || 'User'} size={30} /></IconButton>
        </div>
      </div>
      <Menu id={id} anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        {canSwitchCampus && [
          <ListSubheader key="campus-head" className="mobile-menu-heading" disableSticky>Campus</ListSubheader>,
          ...['all', ...CAMPUSES].map((value) => {
            const selected = (branch || 'all') === value;
            return (
              <MenuItem key={value} role="menuitemradio" aria-checked={selected} aria-label={`Campus ${value === 'all' ? 'All campuses' : value}`} selected={selected} onClick={() => chooseCampus(value)}>
                <ListItemIcon>{selected ? <Check size={18} strokeWidth={2} /> : <MapPin size={18} strokeWidth={1.75} />}</ListItemIcon>
                {value === 'all' ? 'All campuses' : value}
              </MenuItem>
            );
          }),
          <Divider key="campus-divider" />,
        ]}
        <MenuItem aria-label="Toggle theme mode" onClick={() => choose(onToggleTheme)}>
          <ListItemIcon>{mode === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}</ListItemIcon>
          {mode === 'dark' ? 'Light appearance' : 'Dark appearance'}
        </MenuItem>
        <MenuItem onClick={() => choose(onUpdates)}>
          <ListItemIcon><CalendarDays size={18} strokeWidth={1.75} /></ListItemIcon>
          Events & updates{notificationCount > 0 ? ` (${notificationCount})` : ''}
        </MenuItem>
      </Menu>
    </header>
  );
}
