/**
 * Attendance Service - Encapsulates check-ins, attendance tracking, and queries.
 * Decouples Firestore operations from React UI components per architectural decision D-03/D-04.
 *
 * @module services/attendanceService
 */

import { db } from '../firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  deleteDoc,
  updateDoc,
  increment,
  runTransaction,
} from 'firebase/firestore';

const ATTENDANCE_COLLECTION = 'attendance';

/** Anonymous visitor counter keys stored under `attendance/{id}.visitors`. */
export const VISITOR_KINDS = ['firstTime', 'returning'];

/**
 * Standard response shape returned by all service functions.
 * @typedef {Object} ServiceResponse
 * @property {boolean} success - Whether operation succeeded
 * @property {any} [data] - Returned payload on success
 * @property {string} [error] - Error message on failure
 */

/**
 * Validates attendance record payload.
 * @param {Object} data 
 * @returns {{ valid: boolean, error?: string }}
 */
export const validateAttendanceData = (data) => {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Attendance data must be an object' };
  }
  if (!data.date || typeof data.date !== 'string') {
    return { valid: false, error: 'Attendance date is required (YYYY-MM-DD)' };
  }
  return { valid: true };
};

/**
 * Records or updates an attendance entry.
 * Checks for duplicate check-ins if attendeeId is specified.
 * 
 * @param {Object} attendanceData - Attendance payload
 * @returns {Promise<ServiceResponse>} Standardized service response
 */
export const recordAttendance = async (attendanceData) => {
  try {
    const validation = validateAttendanceData(attendanceData);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    const recordId = attendanceData.id || `${attendanceData.date}_${attendanceData.serviceType || 'main'}`;
    const recordRef = doc(db, ATTENDANCE_COLLECTION, recordId);
    
    // Check if doc exists to detect duplicate check-ins
    const existingDoc = await getDoc(recordRef);
    if (existingDoc.exists() && attendanceData.newAttendee) {
      const existingAttendees = existingDoc.data().attendees || [];
      const newAtt = attendanceData.newAttendee;
      const isDuplicate = existingAttendees.some(a => {
        const matchId = a.id && newAtt.id && a.id === newAtt.id;
        const matchMemberId = a.memberId && newAtt.memberId && a.memberId === newAtt.memberId;
        return matchId || matchMemberId;
      });
      if (isDuplicate) {
        return { 
          success: false, 
          error: `Member is already checked in for this service (${attendanceData.date})` 
        };
      }
      
      const updatedAttendees = [...existingAttendees, attendanceData.newAttendee];
      const payload = {
        ...existingDoc.data(),
        attendees: updatedAttendees,
        count: updatedAttendees.length,
        updatedAt: new Date().toISOString()
      };
      await setDoc(recordRef, payload, { merge: true });
      return { success: true, data: { id: recordId, ...payload } };
    }

    const payload = {
      serviceType: 'main',
      branch: 'Main',
      recordedBy: 'system',
      createdAt: new Date().toISOString(),
      ...attendanceData,
      count: attendanceData.count ?? (attendanceData.attendees ? attendanceData.attendees.length : 0),
      attendees: attendanceData.attendees || (attendanceData.newAttendee ? [attendanceData.newAttendee] : []),
    };

    await setDoc(recordRef, payload, { merge: true });
    return { 
      success: true, 
      data: { id: recordId, ...payload } 
    };
  } catch (err) {
    console.error('attendanceService.recordAttendance error:', err);
    return { 
      success: false, 
      error: err.message || 'Failed to record attendance' 
    };
  }
};

/**
 * Fetches all attendance records.
 * 
 * @returns {Promise<ServiceResponse>} List of all attendance records
 */
export const getAttendanceRecords = async () => {
  try {
    const snapshot = await getDocs(collection(db, ATTENDANCE_COLLECTION));
    const records = snapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
    return { success: true, data: records };
  } catch (err) {
    console.error('attendanceService.getAttendanceRecords error:', err);
    return { 
      success: false, 
      error: err.message || 'Failed to fetch attendance records' 
    };
  }
};

/**
 * Fetches attendance records for a specific date or date range.
 * 
 * @param {string} date - Date in YYYY-MM-DD format
 * @returns {Promise<ServiceResponse>} List of attendance sessions on that date
 */
export const getAttendanceByDate = async (date) => {
  try {
    if (!date) {
      return { success: false, error: 'Date is required to fetch attendance' };
    }
    const snapshot = await getDocs(collection(db, ATTENDANCE_COLLECTION));
    const records = snapshot.docs
      .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }))
      .filter(record => record.date === date);

    return { success: true, data: records };
  } catch (err) {
    console.error(`attendanceService.getAttendanceByDate error for ${date}:`, err);
    return { 
      success: false, 
      error: err.message || 'Failed to fetch attendance for date' 
    };
  }
};

/**
 * Updates an existing attendance record.
 * 
 * @param {string} recordId
 * @param {Object} updateData
 * @returns {Promise<ServiceResponse>}
 */
export const updateAttendanceRecord = async (recordId, updateData) => {
  try {
    if (!recordId) {
      return { success: false, error: 'Record ID is required for update' };
    }
    const recordRef = doc(db, ATTENDANCE_COLLECTION, recordId);
    const payload = {
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    if (payload.attendees) {
      payload.count = payload.attendees.length;
    }
    Object.keys(payload).forEach(key => payload[key] === undefined && delete payload[key]);
    await setDoc(recordRef, payload, { merge: true });
    return { success: true, data: { id: recordId, ...payload } };
  } catch (err) {
    console.error(`attendanceService.updateAttendanceRecord error for ${recordId}:`, err);
    return { 
      success: false, 
      error: err.message || 'Failed to update attendance record' 
    };
  }
};

/**
 * Saves the attendee list edited on the Attendance page without losing anyone
 * who checked in on their own phone after the page was opened: people on the
 * stored record that the page had not seen are kept.
 *
 * @param {string} recordId - `{YYYY-MM-DD}_{branch}`.
 * @param {Object} data - Record fields, including the edited `attendees`.
 * @param {string[]} knownIds - Attendee ids the page had loaded for this record.
 * @returns {Promise<ServiceResponse>} data: the saved fields.
 */
export const saveAttendees = async (recordId, data, knownIds) => {
  try {
    const recordRef = doc(db, ATTENDANCE_COLLECTION, recordId);
    const known = new Set(knownIds);
    const edited = new Set(data.attendees.map((attendee) => attendee.id));
    const saved = await runTransaction(db, async (tx) => {
      const snap = await tx.get(recordRef);
      const stored = (snap.exists() && snap.data().attendees) || [];
      const unseen = stored.filter((attendee) => attendee?.id && !known.has(attendee.id) && !edited.has(attendee.id));
      const attendees = [...data.attendees, ...unseen];
      const now = new Date().toISOString();
      const payload = {
        ...(snap.exists() ? {} : { serviceType: 'main', recordedBy: 'system', createdAt: now }),
        ...data,
        attendees,
        count: attendees.length,
        updatedAt: now,
      };
      Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);
      tx.set(recordRef, payload, { merge: true });
      return payload;
    });
    return { success: true, data: { id: recordId, ...saved } };
  } catch (err) {
    console.error(`attendanceService.saveAttendees error for ${recordId}:`, err);
    return { success: false, error: err.message || 'Failed to save attendance' };
  }
};

/**
 * Deletes an attendance record by document ID.
 * 
 * @param {string} recordId 
 * @returns {Promise<ServiceResponse>} Standardized service response
 */
export const deleteAttendanceRecord = async (recordId) => {
  try {
    if (!recordId) {
      return { success: false, error: 'Record ID is required for deletion' };
    }
    await deleteDoc(doc(db, ATTENDANCE_COLLECTION, recordId));
    return { success: true, data: { id: recordId } };
  } catch (err) {
    console.error(`attendanceService.deleteAttendanceRecord error for ${recordId}:`, err);
    return { 
      success: false, 
      error: err.message || 'Failed to delete attendance record' 
    };
  }
};

// ---------------------------------------------------------------------------
// Anonymous visitor tally
// ---------------------------------------------------------------------------
// Visitors are counted, never named: each attendance record may carry
// `visitors: { firstTime: number, returning: number }`. Staff adjust the
// counts with a stepper; the public check-in page may add exactly one.

/**
 * Builds an attendance record id using the convention shared by the
 * Attendance page and the public check-in page: `{YYYY-MM-DD}_{branch}`.
 * @param {string} day - Date in YYYY-MM-DD format.
 * @param {string} [branch] - Branch name; defaults to 'All'.
 * @returns {string}
 */
export const buildAttendanceRecordId = (day, branch) => `${day}_${branch || 'All'}`;

/**
 * Splits an attendance record id into its day and branch parts.
 * @param {string} recordId - `{YYYY-MM-DD}_{branch}`.
 * @returns {{ day: string, branch: string } | null} null when malformed.
 */
export const parseAttendanceRecordId = (recordId) => {
  const match = /^(\d{4}-\d{2}-\d{2})_(.{1,80})$/.exec(String(recordId || ''));
  return match ? { day: match[1], branch: match[2] } : null;
};

/**
 * Reads the visitor counters of one attendance record, defaulting to 0.
 * @param {object} record - Attendance record.
 * @returns {{ firstTime: number, returning: number }}
 */
export const getVisitorCounts = (record) => {
  const v = (record && record.visitors) || {};
  const safe = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.floor(Number(n)) : 0);
  return { firstTime: safe(v.firstTime), returning: safe(v.returning) };
};

/**
 * Sums the anonymous visitor counters across attendance records, for
 * dashboards and reports.
 * @param {Array<object>} records - Attendance records.
 * @returns {{ firstTime: number, returning: number, total: number }}
 */
export const getVisitorTotals = (records) => {
  const totals = (records || []).reduce((acc, record) => {
    const { firstTime, returning } = getVisitorCounts(record);
    return { firstTime: acc.firstTime + firstTime, returning: acc.returning + returning };
  }, { firstTime: 0, returning: 0 });
  return { ...totals, total: totals.firstTime + totals.returning };
};

// Noon UTC keeps the stored ISO date on the same calendar day everywhere,
// matching how the Attendance and check-in pages write `date`.
const noonUtcIso = (day) => {
  const [year, month, dayOfMonth] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, dayOfMonth, 12, 0, 0)).toISOString();
};

/**
 * Staff stepper: changes one visitor counter by `delta`, never below 0.
 * Creates the attendance record (same id convention) when it does not exist.
 * Runs in a transaction so concurrent ushers do not overwrite each other.
 *
 * @param {string} recordId - `{YYYY-MM-DD}_{branch}`.
 * @param {'firstTime'|'returning'} kind - Counter to change.
 * @param {number} delta - Signed whole number, e.g. 1 or -1.
 * @returns {Promise<ServiceResponse>} data: `{ id, visitors }`.
 */
export const adjustVisitorTally = async (recordId, kind, delta) => {
  try {
    const parsed = parseAttendanceRecordId(recordId);
    if (!parsed) return { success: false, error: 'A valid attendance record is required.' };
    if (!VISITOR_KINDS.includes(kind)) return { success: false, error: 'Unknown visitor type.' };
    if (!Number.isInteger(delta) || delta === 0) return { success: false, error: 'Change must be a whole number.' };

    const recordRef = doc(db, ATTENDANCE_COLLECTION, recordId);
    const visitors = await runTransaction(db, async (tx) => {
      const snap = await tx.get(recordRef);
      const current = getVisitorCounts(snap.exists() ? snap.data() : null);
      const next = { ...current, [kind]: Math.max(0, current[kind] + delta) };
      if (next[kind] === current[kind]) return current;

      if (snap.exists()) {
        tx.update(recordRef, {
          [`visitors.${kind}`]: next[kind],
          updatedAt: new Date().toISOString(),
        });
      } else {
        tx.set(recordRef, {
          date: noonUtcIso(parsed.day),
          branch: parsed.branch,
          serviceType: 'main',
          attendees: [],
          count: 0,
          visitors: next,
          createdAt: new Date().toISOString(),
        });
      }
      return next;
    });
    return { success: true, data: { id: recordId, visitors } };
  } catch (err) {
    console.error(`attendanceService.adjustVisitorTally error for ${recordId}:`, err);
    return { success: false, error: err.message || 'Failed to update the visitor count' };
  }
};

/**
 * Public check-in: adds one anonymous visitor to today's record.
 *
 * Attendance records are not publicly readable, so this cannot look first.
 * It increments in place; if the record does not exist yet it creates it in
 * the exact shape `firestore.rules` accepts for a public create
 * (`{ date, branch, createdAt, attendees: [], visitors }`); if someone else
 * created it in between, it increments again. A single merge-set is not used
 * because a merge carrying `attendees: []` would wipe the attendee list of an
 * existing record, and one without it would leave a record that member
 * check-in can no longer append to.
 *
 * @param {string} recordId - `{YYYY-MM-DD}_{branch}` (must be today ±1 day).
 * @param {'firstTime'|'returning'} kind - Counter to increment.
 * @returns {Promise<ServiceResponse>}
 */
export const recordAnonymousVisit = async (recordId, kind) => {
  const parsed = parseAttendanceRecordId(recordId);
  if (!parsed) return { success: false, error: 'A valid attendance record is required.' };
  if (!VISITOR_KINDS.includes(kind)) return { success: false, error: 'Unknown visitor type.' };

  const recordRef = doc(db, ATTENDANCE_COLLECTION, recordId);
  const bump = () => updateDoc(recordRef, { [`visitors.${kind}`]: increment(1) });
  try {
    try {
      await bump();
    } catch {
      try {
        await setDoc(recordRef, {
          date: noonUtcIso(parsed.day),
          branch: parsed.branch,
          createdAt: new Date().toISOString(),
          attendees: [],
          visitors: { firstTime: kind === 'firstTime' ? 1 : 0, returning: kind === 'returning' ? 1 : 0 },
        });
      } catch {
        await bump();
      }
    }
    return { success: true, data: { id: recordId, kind } };
  } catch (err) {
    console.error(`attendanceService.recordAnonymousVisit error for ${recordId}:`, err?.code || err?.message);
    return { success: false, error: 'We could not record your visit. Please try again.' };
  }
};
