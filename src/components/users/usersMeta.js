/** Display metadata for each account role. */
export const ROLE_META = {
  developer: { label: 'Developer', tone: 'gold' },
  admin: { label: 'System admin', tone: 'brand' },
  branch_admin: { label: 'Branch admin', tone: 'info' },
  moderator: { label: 'Moderator', tone: 'neutral' },
  guest: { label: 'Viewer', tone: 'neutral' },
};

/**
 * Role label and chip tone for a stored role value.
 * @param {string} role
 * @returns {{ label: string, tone: string }}
 */
export const getRoleMeta = (role) => {
  const key = String(role || 'guest').toLowerCase();
  return ROLE_META[key] || { label: key.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), tone: 'neutral' };
};

/**
 * Account state for the users table: pending approval, linked, invited, etc.
 * @param {object} user
 * @returns {{ label: string, tone: string, isLinked: boolean, isPending: boolean }}
 */
export const getAccountState = (user) => {
  const isLinked = Boolean(user?.firebaseUid || user?.appwriteId);
  const isPending = user?.status === 'Pending';
  const hasActivity = Boolean(user?.lastActive && user.lastActive !== 'Never');
  if (isPending) return { label: 'Awaiting approval', tone: 'warning', isLinked, isPending };
  if (!isLinked) return { label: hasActivity ? 'Active, not linked' : 'Invited', tone: 'neutral', isLinked, isPending };
  if (user.status === 'Active') return { label: user.verified === false ? 'Active, email unverified' : 'Active', tone: 'success', isLinked, isPending };
  return { label: user.status || 'Offline', tone: 'neutral', isLinked, isPending };
};

/**
 * The role an approval grants: the requested staff role when the approver
 * may grant it, otherwise branch admin (for a system admin request) or viewer.
 * @param {object} user
 * @param {boolean} canGrantAdmin
 * @returns {{ role: string, downgraded: boolean }}
 */
export const getApprovalRole = (user, canGrantAdmin) => {
  const requested = user?.requestedRole;
  if (requested === 'admin') return canGrantAdmin ? { role: 'admin', downgraded: false } : { role: 'branch_admin', downgraded: true };
  if (requested === 'branch_admin') return { role: 'branch_admin', downgraded: false };
  return { role: 'guest', downgraded: false };
};
