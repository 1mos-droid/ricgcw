import React, { lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import BrandLoader from '../components/BrandLoader';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import VerifyEmailGate from '../components/VerifyEmailGate';
import { PAGE_IMPORTERS } from './pageImports';

// Roles allowed to open pages backed by staff-only data (see firestore.rules).
const STAFF_ROLES = ['admin', 'branch_admin', 'developer'];

// --- PAGE IMPORTS (Lazy Loaded) ---
const Dashboard = lazy(PAGE_IMPORTERS.Dashboard);
const Members = lazy(PAGE_IMPORTERS.Members);
const Attendance = lazy(PAGE_IMPORTERS.Attendance);
const Financials = lazy(PAGE_IMPORTERS.Financials);
const Events = lazy(PAGE_IMPORTERS.Events);
const Reports = lazy(PAGE_IMPORTERS.Reports);
const UserManagement = lazy(PAGE_IMPORTERS.UserManagement);
const QuickSwitch = lazy(PAGE_IMPORTERS.QuickSwitch);
const Help = lazy(PAGE_IMPORTERS.Help);
const Settings = lazy(PAGE_IMPORTERS.Settings);
const BibleStudies = lazy(PAGE_IMPORTERS.BibleStudies);
const LiveBible = lazy(PAGE_IMPORTERS.LiveBible);
const Graph = lazy(PAGE_IMPORTERS.Graph);
const YearInReview = lazy(PAGE_IMPORTERS.YearInReview);
const Login = lazy(PAGE_IMPORTERS.Login);
const Developer = lazy(PAGE_IMPORTERS.Developer);
const Maintenance = lazy(PAGE_IMPORTERS.Maintenance);
const SelfCheckIn = lazy(PAGE_IMPORTERS.SelfCheckIn);
const Join = lazy(PAGE_IMPORTERS.Join);
const Welcome = lazy(PAGE_IMPORTERS.Welcome);
const Gallery = lazy(PAGE_IMPORTERS.Gallery);
const PrivacyPolicy = lazy(PAGE_IMPORTERS.PrivacyPolicy);
const TermsOfService = lazy(PAGE_IMPORTERS.TermsOfService);
const AccountDeletion = lazy(PAGE_IMPORTERS.AccountDeletion);

// Route views fade in (CSS, ~200ms) and never animate out, so navigation is
// never held back by an exit transition. Keying by pathname replays the fade
// and remounts the page per path, as the previous keyed <Routes> did.
const RouteView = ({ children }) => {
  const { pathname } = useLocation();
  return <div key={pathname} className="route-view">{children}</div>;
};

const PageLoader = BrandLoader;

// 🟢 Unified Authentication & Authorization Guards
const RequireAuth = ({ children }) => {
  const { isAuthenticated, loading, user: originalUser } = useAuth();
  const { maintenance } = useWorkspace();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  // Maintenance Guard: ONLY users with the 'developer' role can bypass maintenance mode
  const isDeveloper = originalUser?.role === 'developer';
  if (maintenance?.active && !isDeveloper && location.pathname !== '/maintenance') {
    return <Navigate to="/maintenance" replace />;
  }

  // Prevent accessing maintenance page if not in maintenance mode (except for testing)
  if (!maintenance?.active && location.pathname === '/maintenance') {
    return <Navigate to="/" replace />;
  }

  // A staff role stays locked until the email address behind it is verified
  if (originalUser?.needsEmailVerification) return <VerifyEmailGate />;

  return children;
};

const RequireRole = ({ roles, children }) => {
  const { user, hasRole, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (!user || !hasRole(roles)) {
    return <Navigate to="/" replace />; // Unauthorized: back to dashboard
  }
  return children;
};

const staff = (page) => (
  <RequireAuth>
    <RequireRole roles={STAFF_ROLES}>
      <RouteView>{page}</RouteView>
    </RequireRole>
  </RequireAuth>
);

const member = (page) => (
  <RequireAuth>
    <RouteView>{page}</RouteView>
  </RequireAuth>
);

const AppRouter = () => (
  <Suspense fallback={<PageLoader delayed />}>
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<RouteView><Login /></RouteView>} />
      <Route path="/maintenance" element={<RouteView><Maintenance /></RouteView>} />
      <Route path="/checkin" element={<RouteView><SelfCheckIn /></RouteView>} />
      <Route path="/join" element={<RouteView><Join /></RouteView>} />
      <Route path="/welcome" element={<RouteView><Welcome /></RouteView>} />
      <Route path="/privacy-policy" element={<RouteView><PrivacyPolicy /></RouteView>} />
      <Route path="/privacy" element={<RouteView><PrivacyPolicy /></RouteView>} />
      <Route path="/terms-of-service" element={<RouteView><TermsOfService /></RouteView>} />
      <Route path="/terms" element={<RouteView><TermsOfService /></RouteView>} />
      <Route path="/delete-account" element={<RouteView><AccountDeletion /></RouteView>} />
      <Route path="/account-deletion" element={<RouteView><AccountDeletion /></RouteView>} />
      <Route path="/data-deletion" element={<RouteView><AccountDeletion /></RouteView>} />

      {/* Protected Routes (Authenticated) */}
      <Route path="/" element={member(<Dashboard />)} />
      <Route path="/members" element={staff(<Members />)} />
      <Route path="/attendance" element={staff(<Attendance />)} />
      <Route path="/financials" element={staff(<Financials />)} />
      <Route path="/events" element={member(<Events />)} />
      <Route path="/reports" element={staff(<Reports />)} />
      <Route path="/bible-studies" element={member(<BibleStudies />)} />
      <Route path="/live-bible" element={member(<LiveBible />)} />
      <Route path="/gallery" element={member(<Gallery />)} />
      <Route path="/settings" element={member(<Settings />)} />
      <Route path="/help" element={member(<Help />)} />

      {/* Admin Restricted Routes */}
      <Route path="/user-management" element={staff(<UserManagement />)} />
      <Route
        path="/developer"
        element={
          <RequireAuth>
            <RequireRole roles={['developer']}>
              <RouteView><Developer /></RouteView>
            </RequireRole>
          </RequireAuth>
        }
      />
      <Route path="/quick-switch" element={staff(<QuickSwitch />)} />
      <Route path="/graph" element={staff(<Graph />)} />
      <Route path="/year-in-review" element={staff(<YearInReview />)} />
    </Routes>
  </Suspense>
);

export default AppRouter;
