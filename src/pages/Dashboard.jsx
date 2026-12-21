import React, { useCallback, useEffect, useMemo } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { useAuth } from '../context/AuthContext';
import useDashboardData from '../components/dashboard/useDashboardData';
import StaffDashboard from '../components/dashboard/StaffDashboard';
import MemberDashboard from '../components/dashboard/MemberDashboard';

/**
 * Home route. Admins, branch admins and developers get the staff bento;
 * everyone else gets their personal member home.
 */
const Dashboard = () => {
  const { user } = useAuth();
  const workspaceContext = useWorkspace();
  const workspace = workspaceContext?.workspace || 'main';
  const identity = useCallback((d) => d, []);
  const filterData = workspaceContext?.filterData || identity;
  const userRole = workspaceContext?.userRole || 'guest';

  const { data, loading, isStaff } = useDashboardData({ userRole, email: user?.email });

  useEffect(() => {
    document.title = 'Home | RICGCW';
  }, []);

  const scoped = useMemo(() => ({
    members: filterData(data.members || []) || [],
    transactions: filterData(data.transactions || []) || [],
    events: filterData(data.events || []) || [],
    attendance: data.attendance || [],
  }), [data, filterData]);

  if (!isStaff) {
    return <MemberDashboard user={user} transactions={data.transactions} events={data.events} loading={loading} />;
  }

  return (
    <StaffDashboard
      user={user}
      userRole={userRole}
      workspace={workspace}
      data={data}
      scoped={scoped}
      loading={loading}
    />
  );
};

export default Dashboard;
