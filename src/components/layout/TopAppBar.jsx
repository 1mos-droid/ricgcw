import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IconButton, Select, MenuItem, FormControl, Tooltip } from '@mui/material';
import { Moon, Sun, ChevronRight, Church, MapPin } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import UserAvatar from '../atoms/UserAvatar';
import MobileWorkspaceHeader from './MobileWorkspaceHeader';
import CommandPalette from '../CommandPalette';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import { useColorMode } from '../../theme';
import { db } from '../../firebase';
import { getNavItemsForRole, getPageTitle, OPEN_SEARCH_EVENT, STAFF_ROLES } from './navConfig';
import { prefetchRoute } from '../../routes/pageImports';

const CAMPUSES = ['Mallam', 'Kokrobitey', 'Langma', 'Diaspora'];

/**
 * Desktop: the canvas top bar (workspace › page breadcrumb, campus switch,
 * theme toggle, account). Mobile: the iOS-style compact header.
 * Owns the command palette (Ctrl/Cmd+K, or the sidebar search button).
 * `open` is still accepted from older callers and ignored.
 */
const TopAppBar = ({
  isMobile,
  workspace,
  currentDepartment,
  onProfileClick,
  notificationCount = 0,
}) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { mode, toggleColorMode } = useColorMode();
  const { user } = useAuth();
  const { userBranch, userRole, startMimicking, stopMimicking } = useWorkspace();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const membersRequested = useRef(false);

  const canSwitchCampus = userRole === 'admin' || userRole === 'developer';
  const isStaff = STAFF_ROLES.includes(userRole);
  const department = workspace === 'main' ? 'Main Sanctuary' : currentDepartment;
  const contextLabel = !canSwitchCampus && userBranch && userBranch !== 'all'
    ? [department, userBranch].filter(Boolean).join(' · ')
    : department;
  const pageTitle = getPageTitle(pathname);
  const paletteItems = useMemo(() => getNavItemsForRole(userRole), [userRole]);

  // Global shortcut Cmd+K / Ctrl+K and the sidebar's search button.
  useEffect(() => {
    const open = () => setPaletteOpen(true);
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key?.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener(OPEN_SEARCH_EVENT, open);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener(OPEN_SEARCH_EVENT, open);
    };
  }, []);

  // Members feed the palette's people search. They are fetched the first time
  // the palette opens instead of on every page load, saving a full collection
  // read for staff who never search.
  useEffect(() => {
    if (!paletteOpen || membersRequested.current) return;
    if (!user || !STAFF_ROLES.includes(user.role)) return;
    membersRequested.current = true;
    const fetchMembers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, 'members'));
        setMembers(querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        membersRequested.current = false;
        console.error('TopAppBar members fetch error:', err);
      }
    };
    fetchMembers();
  }, [paletteOpen, user]);

  const handleCampusChange = (e) => {
    const val = e.target.value;
    if (val === 'all') {
      stopMimicking();
    } else {
      startMimicking({
        role: userRole,
        branch: val,
        name: user?.name || 'Administrator',
        email: user?.email,
      });
    }
  };

  const handleSelectMember = (member) => {
    navigate('/members', { state: { selectedMemberId: member.id } });
  };

  const palette = (
    <CommandPalette
      open={paletteOpen}
      onClose={() => setPaletteOpen(false)}
      members={members}
      navItems={paletteItems}
      onNavigate={(path) => navigate(path)}
      onSelectMember={handleSelectMember}
    />
  );

  if (isMobile) {
    return (
      <>
        <MobileWorkspaceHeader
          department={department}
          branch={userBranch}
          canSwitchCampus={canSwitchCampus}
          onCampusChange={handleCampusChange}
          user={user}
          pageTitle={pageTitle}
          onSearch={() => setPaletteOpen(true)}
          onProfileClick={onProfileClick}
          mode={mode}
          onToggleTheme={toggleColorMode}
          onUpdates={() => navigate('/events')}
          notificationCount={notificationCount}
        />
        {palette}
      </>
    );
  }

  const workspaceContent = (
    <>
      <Church size={15} strokeWidth={1.75} aria-hidden="true" />
      <span>{contextLabel}</span>
    </>
  );

  return (
    <>
      <header className="topbar">
        <nav className="topbar-crumbs" aria-label="Location">
          {isStaff ? (
            <Tooltip title="Switch workspace">
              <Link to="/quick-switch" className="topbar-workspace" onMouseEnter={() => prefetchRoute('/quick-switch')}>
                {workspaceContent}
              </Link>
            </Tooltip>
          ) : (
            <span className="topbar-workspace">{workspaceContent}</span>
          )}
          {pageTitle && (
            <>
              <ChevronRight size={14} aria-hidden="true" />
              <span className="topbar-page" aria-current="page">{pageTitle}</span>
            </>
          )}
        </nav>

        <div className="topbar-actions">
          {canSwitchCampus && (
            <FormControl size="small" className="topbar-campus">
              <Select
                id="campus-select"
                value={userBranch || 'all'}
                onChange={handleCampusChange}
                inputProps={{ 'aria-label': 'Select Campus' }}
                startAdornment={<MapPin size={14} strokeWidth={1.75} style={{ marginLeft: 8, color: 'var(--text-tertiary)' }} aria-hidden="true" />}
                MenuProps={{ anchorOrigin: { vertical: 'bottom', horizontal: 'right' }, transformOrigin: { vertical: 'top', horizontal: 'right' } }}
              >
                <MenuItem value="all">All campuses</MenuItem>
                {CAMPUSES.map((campus) => <MenuItem key={campus} value={campus}>{campus}</MenuItem>)}
              </Select>
            </FormControl>
          )}

          <Tooltip title={mode === 'dark' ? 'Light appearance' : 'Dark appearance'}>
            <IconButton onClick={toggleColorMode} aria-label="Toggle theme mode">
              {mode === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
            </IconButton>
          </Tooltip>

          <span className="topbar-divider" aria-hidden="true" />

          <IconButton className="topbar-avatar" aria-label="Open account menu" aria-haspopup="menu" onClick={onProfileClick}>
            <UserAvatar name={user?.name || user?.email || 'User'} size={30} />
          </IconButton>
        </div>
      </header>
      {palette}
    </>
  );
};

export default TopAppBar;
