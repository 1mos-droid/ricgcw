import React, { useId, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Tooltip } from '@mui/material';
import { ChevronDown, ChevronsUpDown, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import UserAvatar from '../atoms/UserAvatar';
import { NAV_ITEMS, NAV_GROUPS, OPEN_SEARCH_EVENT, isPathActive } from './navConfig';
import { prefetchRoute } from '../../routes/pageImports';

const ROLE_LABELS = {
  developer: 'Developer',
  admin: 'Administrator',
  branch_admin: 'Branch admin',
  minister: 'Minister',
  member: 'Member',
  guest: 'Guest',
};

// Items passed in without a group (e.g. from older callers) inherit it from NAV_ITEMS.
const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

const groupOf = (item) => item.group ?? NAV_ITEMS.find((nav) => nav.path === item.path)?.group;

const NavLink = ({ item, active, collapsed }) => {
  const link = (
    <Link
      to={item.path}
      className="sidebar-link"
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? item.text : undefined}
      onMouseEnter={() => prefetchRoute(item.path)}
      onFocus={() => prefetchRoute(item.path)}
    >
      {item.icon}
      <span className="sidebar-link-label">{item.text}</span>
    </Link>
  );
  return (
    <li>
      {collapsed ? <Tooltip title={item.text} placement="right" arrow={false}>{link}</Tooltip> : link}
    </li>
  );
};

/**
 * Desktop navigation rail. Role filtering happens upstream (Layout passes the
 * already-filtered `navItems`); this component only groups and renders them.
 */
const SidebarNav = ({
  navItems = [],
  user,
  userRole,
  onProfileClick,
  collapsed = false,
  onToggleCollapsed,
  workspaceLabel = 'Main Sanctuary',
}) => {
  const location = useLocation();
  const baseId = useId();
  const [closedGroups, setClosedGroups] = useState({});

  const { groups, pinned } = useMemo(() => {
    const byGroup = Object.fromEntries(NAV_GROUPS.map((name) => [name, []]));
    const footer = [];
    navItems.forEach((item) => {
      const group = groupOf(item);
      if (group && byGroup[group]) byGroup[group].push(item);
      else footer.push(item);
    });
    return { groups: byGroup, pinned: footer };
  }, [navItems]);

  const toggleGroup = (name) => setClosedGroups((prev) => ({ ...prev, [name]: !prev[name] }));
  const isMimicking = Boolean(localStorage.getItem('mimicData'));
  const displayName = user?.name || user?.email || 'User';

  return (
    <nav className="sidebar" data-collapsed={collapsed} aria-label="Main navigation">
      <div className="sidebar-head">
        <Link to="/" className="sidebar-brand" aria-label="RICGCW home" onMouseEnter={() => prefetchRoute('/')}>
          <span className="sidebar-brand-mark"><img src="/ricgcw.png" alt="" width="22" height="22" /></span>
          <span className="sidebar-brand-text">
            <strong>RICGCW</strong>
            <span>{workspaceLabel}</span>
          </span>
        </Link>
        <Tooltip title={collapsed ? 'Search' : ''} placement="right">
          <button
            type="button"
            className="sidebar-search"
            aria-label="Search pages and members"
            aria-keyshortcuts="Control+K Meta+K"
            onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT))}
          >
            <Search size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Search</span>
            <kbd className="kbd">{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
        </Tooltip>
      </div>

      <div className="sidebar-scroll">
        {NAV_GROUPS.map((name) => {
          const items = groups[name];
          if (!items.length) return null;
          const listId = `${baseId}-${name.replace(/\W+/g, '-')}`;
          const isOpen = !closedGroups[name];
          return (
            <div className="sidebar-group" key={name}>
              <button
                type="button"
                className="sidebar-group-toggle"
                aria-expanded={isOpen}
                aria-controls={listId}
                onClick={() => toggleGroup(name)}
              >
                <span>{name}</span>
                <ChevronDown size={13} strokeWidth={2} aria-hidden="true" />
              </button>
              <ul className="sidebar-list" id={listId} hidden={!isOpen}>
                {items.map((item) => (
                  <NavLink key={item.path} item={item} collapsed={collapsed} active={isPathActive(location.pathname, item.path)} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="sidebar-footer">
        {pinned.length > 0 && (
          <ul className="sidebar-list">
            {pinned.map((item) => (
              <NavLink key={item.path} item={item} collapsed={collapsed} active={isPathActive(location.pathname, item.path)} />
            ))}
          </ul>
        )}

        {isMimicking && <div className="sidebar-mimic" role="status">Viewing as another user</div>}

        <button type="button" className="sidebar-user" onClick={onProfileClick} aria-label={`Account menu for ${displayName}`}>
          <UserAvatar name={displayName} size={32} />
          <span className="sidebar-user-text">
            <strong>{user?.name || 'User'}</strong>
            <span>{ROLE_LABELS[userRole] || userRole || 'Member'}</span>
          </span>
          <ChevronsUpDown size={16} aria-hidden="true" />
        </button>

        <div className="sidebar-meta">
          <span className="sidebar-legal">
            <Link to="/privacy-policy">Privacy</Link>
            <Link to="/terms-of-service">Terms</Link>
          </span>
          {onToggleCollapsed && (
            <Tooltip title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} placement="right">
              <button type="button" className="sidebar-collapse" onClick={onToggleCollapsed} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
                {collapsed ? <PanelLeftOpen size={18} strokeWidth={1.75} /> : <PanelLeftClose size={18} strokeWidth={1.75} />}
              </button>
            </Tooltip>
          )}
        </div>
      </div>
    </nav>
  );
};

export default SidebarNav;
