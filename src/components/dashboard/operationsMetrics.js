/**
 * Sunday operations figures for the staff dashboard: child safety check-ins,
 * the volunteer roster preview and the dual-custody deposit audit.
 *
 * @module components/dashboard/operationsMetrics
 */

import { format } from 'date-fns';
import { safeParseDate, getISOStringDate } from '../../utils/dateUtils';
import { autoAssignVolunteers } from '../../utils/autoRoster';
import { validateBatchDeposit } from '../../utils/dualCustody';

/**
 * Children (under 13) checked in at the latest recorded service and how many
 * of them carry allergy or medical notes.
 * @param {object[]} members
 * @param {object[]} attendance
 * @returns {{ checkedInCount: number, activeTokenCount: number, allergyAlerts: number }}
 */
export const getSafetyStatus = (members, attendance) => {
  let latestDateStr = null;
  let latestDateTime = 0;
  (attendance || []).forEach((record) => {
    if (!record.date) return;
    const time = safeParseDate(record.date).getTime();
    if (time > latestDateTime) {
      latestDateTime = time;
      latestDateStr = getISOStringDate(record.date);
    }
  });

  const checkedInMemberIds = new Set();
  if (latestDateStr) {
    attendance.forEach((record) => {
      if (record.date && getISOStringDate(record.date) === latestDateStr && Array.isArray(record.attendees)) {
        record.attendees.forEach((att) => { if (att && att.id) checkedInMemberIds.add(String(att.id)); });
      }
    });
  }

  const membersMap = new Map();
  (members || []).forEach((m) => { if (m.id) membersMap.set(String(m.id), m); });

  const checkedInChildren = [];
  const thisYear = new Date().getFullYear();
  checkedInMemberIds.forEach((id) => {
    const m = membersMap.get(id);
    if (m?.dob && thisYear - safeParseDate(m.dob).getFullYear() < 13) checkedInChildren.push(m);
  });

  return {
    checkedInCount: checkedInChildren.length,
    activeTokenCount: checkedInChildren.length,
    allergyAlerts: checkedInChildren.filter((m) => m.allergies || m.medicalNotes).length,
  };
};

/**
 * Usher and AV slots for the next three events, auto-assigned from members
 * who list a matching volunteer role.
 * @param {object[]} events - Upcoming events, soonest first.
 * @param {object[]} members
 * @returns {Array<{ id: string, role: string, serviceDate: string, dayOfWeek: string, eventName?: string, assignedName: string, status: 'Assigned'|'Vacant' }>}
 */
export const getVolunteerSlots = (events, members) => {
  const slots = [];
  (events || []).slice(0, 3).forEach((event) => {
    if (!event.date) return;
    const serviceDate = getISOStringDate(event.date);
    const dayOfWeek = format(safeParseDate(event.date), 'EEEE');
    slots.push({ id: `slot-${event.id}-usher`, role: 'Usher', serviceDate, dayOfWeek, eventName: event.name });
    slots.push({ id: `slot-${event.id}-av`, role: 'AV Sound Board', serviceDate, dayOfWeek, eventName: event.name });
  });

  const slotRoles = new Set(slots.map((s) => s.role));
  const potentialVolunteers = [];
  (members || []).forEach((m, i) => {
    const roles = m.volunteerRoles || ['Usher', 'AV Sound Board', 'Children Teacher', 'Musician'];
    if (!roles.some((r) => slotRoles.has(r))) return;
    potentialVolunteers.push({
      id: m.id || String(i),
      name: m.name || 'Anonymous',
      roles,
      availability: ['Sunday', 'Saturday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      lastServed: m.lastServed || '2026-05-24',
      gapWeeks: 1,
    });
  });

  const assignments = autoAssignVolunteers(slots, potentialVolunteers);
  return slots.map((slot) => {
    const match = assignments.find((a) => a.slotId === slot.id);
    return { ...slot, assignedName: match ? match.volunteerName : 'Unassigned', status: match ? 'Assigned' : 'Vacant' };
  });
};

/**
 * Dual-custody check of this month's Mallam contribution batch: it needs two
 * distinct signatures and a reconciled total before it can be finalised.
 * @param {object[]} transactions
 * @param {string} [userEmail]
 * @returns {{ batchId: string|null, total: number, signatures: string[], isValid: boolean, reason: string }}
 */
export const getPendingAudit = (transactions, userEmail) => {
  const batch = (transactions || []).filter((t) => t.type === 'contribution' && t.branch === 'Mallam');
  if (batch.length === 0) {
    return { batchId: null, total: 0, signatures: [], isValid: true, reason: 'No pending batches requiring audit.' };
  }
  const total = batch.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const signatures = [userEmail || 'admin@ricgcw.org'];
  const check = validateBatchDeposit(total, batch, signatures);
  return {
    batchId: `B-${format(new Date(), 'yyyy-MM')}`,
    total,
    signatures,
    isValid: check.success,
    reason: check.reason,
  };
};
