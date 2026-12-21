import React from 'react';
import StatusChip from '../page/StatusChip';
import { getRoleMeta } from './usersMeta';

/** Tinted pill naming an account role. */
export default function RoleChip({ role }) {
  const meta = getRoleMeta(role);
  return <StatusChip tone={meta.tone} dot={false} label={meta.label} />;
}
