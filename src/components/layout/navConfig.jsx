import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Wallet,
  CalendarDays,
  BookOpen,
  BookOpenText,
  Images,
  FileText,
  Network,
  Trophy,
  UserCog,
  ArrowLeftRight,
  Terminal,
  Settings,
  LifeBuoy,
  Ellipsis,
  ScanLine,
} from 'lucide-react';

// Lucide defaults for the whole shell: 18px, 1.75 stroke.
const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true };

/**
 * Every navigable page. `group` drives the sidebar sections; items without a
 * group (Settings, Help) are pinned to the sidebar footer.
 */
export const NAV_ITEMS = [
  { text: 'Dashboard', icon: <LayoutDashboard {...ICON} />, path: '/', group: 'Operations' },
  { text: 'Members', icon: <Users {...ICON} />, path: '/members', group: 'Operations' },
  { text: 'Attendance', icon: <ClipboardCheck {...ICON} />, path: '/attendance', group: 'Operations' },
  { text: 'Financials', icon: <Wallet {...ICON} />, path: '/financials', group: 'Operations' },
  { text: 'Events', icon: <CalendarDays {...ICON} />, path: '/events', group: 'Ministry' },
  { text: 'Bible Studies', icon: <BookOpen {...ICON} />, path: '/bible-studies', group: 'Ministry' },
  { text: 'Live Bible', icon: <BookOpenText {...ICON} />, path: '/live-bible', group: 'Ministry' },
  { text: 'Gallery', icon: <Images {...ICON} />, path: '/gallery', group: 'Ministry' },
  { text: 'Reports', icon: <FileText {...ICON} />, path: '/reports', group: 'Insights & admin' },
  { text: 'Graph', icon: <Network {...ICON} />, path: '/graph', group: 'Insights & admin' },
  { text: 'Year in review', icon: <Trophy {...ICON} />, path: '/year-in-review', group: 'Insights & admin' },
  { text: 'Users', icon: <UserCog {...ICON} />, path: '/user-management', group: 'Insights & admin' },
  { text: 'Quick Switch', icon: <ArrowLeftRight {...ICON} />, path: '/quick-switch', group: 'Insights & admin' },
  { text: 'Developer', icon: <Terminal {...ICON} />, path: '/developer', group: 'Insights & admin' },
  { text: 'Settings', icon: <Settings {...ICON} />, path: '/settings' },
  { text: 'Help', icon: <LifeBuoy {...ICON} />, path: '/help' },
];

export const NAV_GROUPS = ['Operations', 'Ministry', 'Insights & admin'];

export const STAFF_ROLES = ['admin', 'branch_admin', 'developer'];

const MEMBER_PATHS = ['/', '/events', '/bible-studies', '/live-bible', '/gallery', '/settings', '/help'];

/**
 * Filters the navigation for a role. Route guards in Router.jsx remain the
 * real access control; this only hides links a role cannot open.
 * @param {string} role
 * @returns {Array<object>}
 */
export const getNavItemsForRole = (role) => NAV_ITEMS.filter((item) => {
  if (role === 'developer') return true;
  if (role === 'admin' || role === 'branch_admin') return item.path !== '/developer';
  return MEMBER_PATHS.includes(item.path);
});

export const MORE_PATH = '#more';

/** Window event the sidebar search button dispatches; TopAppBar owns the palette. */
export const OPEN_SEARCH_EVENT = 'ricgcw:open-search';

/**
 * Mobile tab bar: four tabs plus a raised centre primary action (Check-in).
 * Staff check people in on /attendance; members use the self check-in page.
 * The centre item is flagged with `primary: true`.
 * @param {string} role
 * @returns {Array<object>}
 */
export const getBottomNavItems = (role) => {
  const isStaff = STAFF_ROLES.includes(role);
  return [
    { text: 'Home', icon: <LayoutDashboard {...ICON} />, path: '/' },
    isStaff
      ? { text: 'Members', icon: <Users {...ICON} />, path: '/members' }
      : { text: 'Events', icon: <CalendarDays {...ICON} />, path: '/events' },
    { text: 'Check-in', icon: <ScanLine size={22} strokeWidth={2} aria-hidden />, path: isStaff ? '/attendance' : '/checkin', primary: true },
    isStaff
      ? { text: 'Finance', icon: <Wallet {...ICON} />, path: '/financials' }
      : { text: 'Bible', icon: <BookOpenText {...ICON} />, path: '/live-bible' },
    { text: 'More', icon: <Ellipsis {...ICON} />, path: MORE_PATH },
  ];
};

/**
 * Human title for a path (used by the canvas breadcrumb and the collapsed
 * mobile header).
 * @param {string} pathname
 * @returns {string}
 */
export const getPageTitle = (pathname) => {
  const match = NAV_ITEMS.find((item) => isPathActive(pathname, item.path));
  return match ? (match.path === '/' ? 'Dashboard' : match.text) : '';
};

/**
 * True when `pathname` belongs to the nav item at `path` (exact for "/").
 * @param {string} pathname
 * @param {string} path
 * @returns {boolean}
 */
export const isPathActive = (pathname, path) => (path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(`${path}/`));
