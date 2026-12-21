import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  useTheme,
  useMediaQuery,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  BottomNavigation,
  BottomNavigationAction,
  Drawer,
  IconButton,
} from '@mui/material';
import { LogOut, Moon, Sun, Settings as SettingsIcon, X } from 'lucide-react';

import { useColorMode } from '../theme';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import { useSessionTimeout } from '../hooks/useSessionTimeout';
import EventsGateway from './layout/EventsGateway';
import BrandLoader from './BrandLoader';
import SidebarNav from './layout/SidebarNav';
import TopAppBar from './layout/TopAppBar';
import UserAvatar from './atoms/UserAvatar';
import { NAV_GROUPS, MORE_PATH, getNavItemsForRole, getBottomNavItems, isPathActive } from './layout/navConfig';
import { prefetchRoute } from '../routes/pageImports';
import './layout/shell.css';

// Public pages render without the app chrome (and without the session timeout / events gateway).
const STANDALONE_PATHS = [
  '/login',
  '/join',
  '/checkin',
  '/welcome',
  '/maintenance',
  '/privacy-policy',
  '/privacy',
  '/terms-of-service',
  '/terms',
  '/delete-account',
  '/account-deletion',
  '/data-deletion',
];

const COLLAPSE_KEY = 'ricgcw_sidebar_collapsed';

const MobileMoreSheet = ({ open, onClose, items, pathname }) => {
  const groups = [...NAV_GROUPS, null].map((group) => ({
    name: group || 'Account & help',
    items: items.filter((item) => (item.group || null) === group),
  })).filter((group) => group.items.length > 0);

  return (
    <Drawer anchor="bottom" open={open} onClose={onClose} PaperProps={{ 'aria-label': 'All pages' }}>
      <div className="more-sheet">
        <div className="more-sheet-handle" aria-hidden="true" />
        <div className="more-sheet-head">
          <h2>Explore</h2>
          <IconButton aria-label="Close" onClick={onClose}><X size={18} strokeWidth={1.75} /></IconButton>
        </div>
        {groups.map((group) => (
          <section className="more-sheet-group" key={group.name}>
            <h3>{group.name}</h3>
            <ul className="more-sheet-grid">
              {group.items.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="more-sheet-link"
                    aria-current={isPathActive(pathname, item.path) ? 'page' : undefined}
                    onClick={onClose}
                    onTouchStart={() => prefetchRoute(item.path)}
                  >
                    {item.icon}
                    <span>{item.text}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Drawer>
  );
};

const AppLayout = ({ children }) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const { mode, toggleColorMode } = useColorMode();
  const { user, logout, loading: authLoading } = useAuth();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { userRole, workspace, currentDepartment } = useWorkspace();
  const scrollRef = useRef(null);

  const isStandalonePage = STANDALONE_PATHS.includes(location.pathname);
  const filteredNavItems = useMemo(() => getNavItemsForRole(userRole), [userRole]);
  const bottomNavItems = useMemo(() => getBottomNavItems(userRole), [userRole]);

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === 'true');
  const [anchorEl, setAnchorEl] = useState(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showEventsGate, setShowEventsGate] = useState(false);

  // Inactivity timeout: auto-logout after 15 minutes of user inactivity
  useSessionTimeout({
    timeoutMs: 15 * 60 * 1000,
    onTimeout: () => {
      logout();
      sessionStorage.removeItem('ricgcw_has_seen_events');
      navigate('/login');
    },
    isEnabled: !!user && !isStandalonePage,
  });

  // Controls displaying the upcoming events gateway screen post-login
  useEffect(() => {
    if (user && !isStandalonePage) {
      const hasSeen = sessionStorage.getItem('ricgcw_has_seen_events');
      if (!hasSeen) {
        setShowEventsGate(true);
      }
    } else {
      setShowEventsGate(false);
    }
  }, [user, isStandalonePage]);

  // The desktop canvas scrolls internally, so reset it on navigation too.
  useEffect(() => {
    scrollRef.current?.scrollTo?.(0, 0);
  }, [location.pathname]);

  const handleDismissEventsGate = () => {
    sessionStorage.setItem('ricgcw_has_seen_events', 'true');
    setShowEventsGate(false);
  };

  const handleMenu = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const handleLogout = () => {
    logout();
    sessionStorage.removeItem('ricgcw_has_seen_events');
    handleClose();
    navigate('/login');
  };

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      localStorage.setItem(COLLAPSE_KEY, String(!prev));
      return !prev;
    });
  };

  if (isStandalonePage) {
    return (
      <div className="app-standalone">
        <main>{children}</main>
      </div>
    );
  }

  // Until the session resolves the role is unknown; drawing the shell now
  // would flash the guest navigation before the real one replaces it.
  if (authLoading) {
    return <div className="app-standalone"><main><BrandLoader /></main></div>;
  }

  const bottomValue = bottomNavItems.find((item) => item.path !== MORE_PATH && isPathActive(location.pathname, item.path))?.path ?? MORE_PATH;
  const workspaceLabel = workspace === 'main' ? 'Main Sanctuary' : currentDepartment;
  const moreItems = filteredNavItems.filter((item) => !bottomNavItems.some((tab) => tab.path === item.path));

  return (
    <div className="app-shell" data-collapsed={!isMobile && collapsed}>
      <a href="#main-content" className="skip-link">Skip to content</a>

      {/* Upcoming Events Post-Login gateway */}
      <EventsGateway open={showEventsGate} onProceed={handleDismissEventsGate} />

      {!isMobile && (
        <aside className="app-sidebar">
          <SidebarNav
            navItems={filteredNavItems}
            user={user}
            userRole={userRole}
            onProfileClick={handleMenu}
            collapsed={collapsed}
            onToggleCollapsed={toggleCollapsed}
            workspaceLabel={workspaceLabel}
          />
        </aside>
      )}

      <div className="app-canvas">
        {!isMobile && (
          <TopAppBar
            open
            isMobile={false}
            workspace={workspace}
            currentDepartment={currentDepartment}
            user={user}
            onProfileClick={handleMenu}
          />
        )}
        <div className="app-canvas-scroll" ref={scrollRef}>
          {isMobile && (
            <TopAppBar
              isMobile
              workspace={workspace}
              currentDepartment={currentDepartment}
              user={user}
              onProfileClick={handleMenu}
            />
          )}
          <main id="main-content" className="app-content" tabIndex={-1}>
            <div className="app-content-inner">{children}</div>
          </main>
        </div>
      </div>

      {isMobile && (
        <>
          <nav className="tabbar" aria-label="Primary">
            <BottomNavigation
              showLabels
              value={bottomValue}
              onChange={(event, newValue) => {
                if (newValue === MORE_PATH) {
                  setMoreOpen(true);
                } else {
                  navigate(newValue);
                }
              }}
            >
              {bottomNavItems.map((item) => (
                <BottomNavigationAction
                  key={item.text}
                  label={item.text}
                  value={item.path}
                  icon={item.primary ? <span className="tabbar-primary-icon">{item.icon}</span> : item.icon}
                  className={item.primary ? 'tabbar-primary' : undefined}
                  onTouchStart={() => prefetchRoute(item.path)}
                />
              ))}
            </BottomNavigation>
          </nav>
          <MobileMoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} items={moreItems} pathname={location.pathname} />
        </>
      )}

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        anchorOrigin={{ horizontal: isMobile ? 'right' : 'left', vertical: isMobile ? 'bottom' : 'top' }}
        transformOrigin={{ horizontal: isMobile ? 'right' : 'left', vertical: isMobile ? 'top' : 'bottom' }}
      >
        <div className="profile-menu-head">
          <UserAvatar name={user?.name || user?.email || 'User'} size={40} />
          <div>
            <strong>{user?.name || 'My account'}</strong>
            <span>{user?.email || 'Manage preferences'}</span>
          </div>
        </div>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={() => { handleClose(); navigate('/settings'); }}>
          <ListItemIcon><SettingsIcon size={16} strokeWidth={1.75} /></ListItemIcon>
          Profile & security
        </MenuItem>
        <MenuItem onClick={toggleColorMode}>
          <ListItemIcon>{mode === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />}</ListItemIcon>
          {mode === 'dark' ? 'Light appearance' : 'Dark appearance'}
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        <MenuItem onClick={handleLogout} sx={{ color: 'error.main', '& .MuiListItemIcon-root': { color: 'error.main' } }}>
          <ListItemIcon><LogOut size={16} strokeWidth={1.75} /></ListItemIcon>
          Sign out
        </MenuItem>
      </Menu>
    </div>
  );
};

export default AppLayout;
