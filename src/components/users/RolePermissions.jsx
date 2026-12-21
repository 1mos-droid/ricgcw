import React from 'react';
import { Check, Minus } from 'lucide-react';
import Section from '../page/Section';
import StatusChip from '../page/StatusChip';
import './users.css';

const ROLES = [
  { id: 'developer', label: 'Developer' },
  { id: 'admin', label: 'System admin' },
  { id: 'branch_admin', label: 'Branch admin' },
  { id: 'guest', label: 'Viewer' },
];

// What each role can reach, mirroring the route guards and Firestore rules.
// true = full access, false = none, string = limited access (shown as a chip).
const CAPABILITIES = [
  { label: 'Dashboard, events, Bible studies and gallery', access: { developer: true, admin: true, branch_admin: true, guest: true } },
  { label: 'Member directory and profiles', access: { developer: true, admin: true, branch_admin: 'Own branch', guest: false } },
  { label: 'Attendance and check-in', access: { developer: true, admin: true, branch_admin: 'Own branch', guest: false } },
  { label: 'Giving, finances and reports', access: { developer: true, admin: true, branch_admin: 'Own branch', guest: false } },
  { label: 'Manage user accounts', access: { developer: true, admin: true, branch_admin: 'Up to branch admin', guest: false } },
  { label: 'Grant system admin', access: { developer: true, admin: true, branch_admin: false, guest: false } },
  { label: 'Developer console', access: { developer: true, admin: false, branch_admin: false, guest: false } },
];

function Cell({ value }) {
  if (value === true) return <span className="um-yes"><Check size={16} strokeWidth={2} aria-hidden="true" /><span className="visually-hidden">Yes</span></span>;
  if (value === false) return <span className="um-no"><Minus size={16} strokeWidth={1.75} aria-hidden="true" /><span className="visually-hidden">No</span></span>;
  return <StatusChip tone="info" dot={false} label={value} />;
}

/** Read-only summary of what each role can do. */
export default function RolePermissions() {
  return (
    <Section title="What each role can do" description="Access is enforced by the server, not only by what the app shows." padding="none">
      <div className="um-matrix-wrap">
        <table className="um-matrix">
          <thead>
            <tr>
              <th scope="col">Capability</th>
              {ROLES.map((role) => <th key={role.id} scope="col">{role.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {CAPABILITIES.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {ROLES.map((role) => <td key={role.id}><Cell value={row.access[role.id]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}
