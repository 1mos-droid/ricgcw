/**
 * Dynamic importers for every lazily loaded page. Router.jsx wraps them in
 * React.lazy; the shell calls prefetchRoute() on link hover/focus so the
 * chunk is usually cached before the click lands. The browser module map
 * dedupes repeat imports, so prefetching never loads a page twice.
 */
export const PAGE_IMPORTERS = {
  Dashboard: () => import('../pages/Dashboard'),
  Members: () => import('../pages/Members'),
  Attendance: () => import('../pages/Attendance'),
  Financials: () => import('../pages/Financials'),
  Events: () => import('../pages/Events'),
  Reports: () => import('../pages/Reports'),
  UserManagement: () => import('../pages/UserManagement'),
  QuickSwitch: () => import('../pages/QuickSwitch'),
  Help: () => import('../pages/Help'),
  Settings: () => import('../pages/Settings'),
  BibleStudies: () => import('../pages/BibleStudies'),
  LiveBible: () => import('../pages/LiveBible'),
  Graph: () => import('../pages/Graph'),
  YearInReview: () => import('../pages/YearInReview'),
  Login: () => import('../pages/Login'),
  Developer: () => import('../pages/Developer'),
  Maintenance: () => import('../pages/Maintenance'),
  SelfCheckIn: () => import('../pages/SelfCheckIn'),
  Join: () => import('../pages/Join'),
  Welcome: () => import('../pages/Welcome'),
  Gallery: () => import('../pages/Gallery'),
  PrivacyPolicy: () => import('../pages/PrivacyPolicy'),
  TermsOfService: () => import('../pages/TermsOfService'),
  AccountDeletion: () => import('../pages/AccountDeletion'),
};

const PATH_TO_PAGE = {
  '/': 'Dashboard',
  '/members': 'Members',
  '/attendance': 'Attendance',
  '/financials': 'Financials',
  '/events': 'Events',
  '/reports': 'Reports',
  '/user-management': 'UserManagement',
  '/quick-switch': 'QuickSwitch',
  '/help': 'Help',
  '/settings': 'Settings',
  '/bible-studies': 'BibleStudies',
  '/live-bible': 'LiveBible',
  '/graph': 'Graph',
  '/year-in-review': 'YearInReview',
  '/developer': 'Developer',
  '/gallery': 'Gallery',
};

const prefetched = new Set();

/**
 * Starts downloading the chunk for an in-app path. Safe to call repeatedly;
 * failures are ignored because the real navigation will retry and surface them.
 * @param {string} path
 * @returns {void}
 */
export const prefetchRoute = (path) => {
  const page = PATH_TO_PAGE[path];
  if (!page || prefetched.has(page)) return;
  prefetched.add(page);
  PAGE_IMPORTERS[page]().catch(() => prefetched.delete(page));
};
