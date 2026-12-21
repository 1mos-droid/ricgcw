/**
 * Visitor Service - opt-in visitor connect cards.
 *
 * Visitors are never added to `members` or the public `checkin_directory`.
 * A visitor who wants follow-up fills a short card at /welcome on their own
 * phone; it lands in the separate `visitor_connections` collection, which the
 * public may only create (strictly validated in firestore.rules) and staff
 * may read, mark followed up, and delete.
 *
 * Retention: every card carries `expiresAt` (about 90 days after creation, a
 * Firestore Timestamp). A TTL policy on `visitor_connections.expiresAt` must
 * be enabled for the deletion to happen: Firebase console > Firestore >
 * Time-to-live > Create policy (collection group `visitor_connections`,
 * field `expiresAt`), or deploy the field override in firestore.indexes.json.
 * TTL deletion typically runs within 24 hours of expiry.
 *
 * @module services/visitorService
 */

import { db } from '../firebase';
import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';

const CONNECTIONS_COLLECTION = 'visitor_connections';

/** Days a connect card is kept before the TTL policy deletes it. */
export const CONNECT_CARD_RETENTION_DAYS = 90;

/** Limits mirrored from firestore.rules. Keep both in step. */
export const CONNECT_CARD_LIMITS = {
  firstName: 40,
  contact: 120,
  prayerRequest: 1000,
  interests: 6,
};

/** Fixed interest options; firestore.rules accepts only these values. */
export const CONNECT_INTERESTS = [
  { value: 'membership', label: 'Learning more about the church' },
  { value: 'pastor', label: 'Talking with a pastor' },
  { value: 'prayer', label: 'Someone to pray with me' },
  { value: 'groups', label: 'Joining a cell group' },
  { value: 'serving', label: 'Serving or volunteering' },
  { value: 'children', label: 'Children and youth ministry' },
];

/** Fixed contact preferences; firestore.rules accepts only these values. */
export const CONTACT_PREFERENCES = [
  { value: 'call', label: 'Phone call' },
  { value: 'text', label: 'Text message' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'email', label: 'Email' },
];

export const VISIT_TYPES = ['first', 'returning'];

const INTEREST_VALUES = CONNECT_INTERESTS.map((i) => i.value);
const PREFERENCE_VALUES = CONTACT_PREFERENCES.map((p) => p.value);
const DAY_MS = 24 * 60 * 60 * 1000;

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * Validates connect card input with the same limits the security rules use.
 * @param {object} input - Raw form values.
 * @returns {{ success: true } | { success: false, field: string, reason: string }}
 */
export const validateConnectCard = (input) => {
  const data = input || {};
  if (data.consent !== true) {
    return { success: false, field: 'consent', reason: 'Please tick the box to agree before sending.' };
  }
  if (!VISIT_TYPES.includes(data.visitType)) {
    return { success: false, field: 'visitType', reason: 'Let us know if this is your first visit.' };
  }
  if (clean(data.firstName).length > CONNECT_CARD_LIMITS.firstName) {
    return { success: false, field: 'firstName', reason: `First name must be ${CONNECT_CARD_LIMITS.firstName} characters or fewer.` };
  }
  if (clean(data.contact).length > CONNECT_CARD_LIMITS.contact) {
    return { success: false, field: 'contact', reason: `Contact must be ${CONNECT_CARD_LIMITS.contact} characters or fewer.` };
  }
  if (clean(data.prayerRequest).length > CONNECT_CARD_LIMITS.prayerRequest) {
    return { success: false, field: 'prayerRequest', reason: `Prayer request must be ${CONNECT_CARD_LIMITS.prayerRequest} characters or fewer.` };
  }
  const interests = data.interests || [];
  if (!Array.isArray(interests) || interests.length > CONNECT_CARD_LIMITS.interests
    || new Set(interests).size !== interests.length
    || interests.some((i) => !INTEREST_VALUES.includes(i))) {
    return { success: false, field: 'interests', reason: 'Please choose from the listed interests.' };
  }
  if (data.contactPreference && !PREFERENCE_VALUES.includes(data.contactPreference)) {
    return { success: false, field: 'contactPreference', reason: 'Please choose a listed contact method.' };
  }
  return { success: true };
};

/**
 * Builds the exact document the rules accept. Empty optional fields are left
 * out so nothing is stored that the visitor did not choose to give.
 * A contact preference is only kept when contact details were given.
 * @param {object} input - Validated form values.
 * @param {Date} [now] - Clock, injectable for tests.
 * @returns {object} Firestore payload.
 */
export const buildConnectCardPayload = (input, now = new Date()) => {
  const payload = {
    visitType: input.visitType,
    consent: true,
    status: 'new',
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(now.getTime() + CONNECT_CARD_RETENTION_DAYS * DAY_MS),
  };
  const firstName = clean(input.firstName);
  const contact = clean(input.contact);
  const prayerRequest = clean(input.prayerRequest);
  if (firstName) payload.firstName = firstName;
  if (contact) payload.contact = contact;
  if (contact && input.contactPreference) payload.contactPreference = input.contactPreference;
  if (prayerRequest) payload.prayerRequest = prayerRequest;
  if (input.interests && input.interests.length) payload.interests = [...input.interests];
  return payload;
};

/**
 * Public: submits a connect card from /welcome.
 * @param {object} input - `{ firstName?, contact?, contactPreference?, interests?, prayerRequest?, visitType, consent }`.
 * @returns {Promise<{ success: boolean, data?: { id: string }, error?: string, field?: string }>}
 */
export const submitConnectCard = async (input) => {
  const validation = validateConnectCard(input);
  if (!validation.success) {
    return { success: false, error: validation.reason, field: validation.field };
  }
  try {
    const ref = await addDoc(collection(db, CONNECTIONS_COLLECTION), buildConnectCardPayload(input));
    return { success: true, data: { id: ref.id } };
  } catch (err) {
    console.error('visitorService.submitConnectCard error:', err?.code || err?.message);
    return { success: false, error: 'We could not send your card. Please try again.' };
  }
};

/**
 * Staff: lists connect cards, newest first.
 * @param {{ max?: number }} [options]
 * @returns {Promise<{ success: boolean, data?: Array<object>, error?: string }>}
 */
export const listConnectCards = async ({ max = 200 } = {}) => {
  try {
    const snapshot = await getDocs(query(
      collection(db, CONNECTIONS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(max),
    ));
    return { success: true, data: snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) };
  } catch (err) {
    console.error('visitorService.listConnectCards error:', err?.code || err?.message);
    return { success: false, error: err?.message || 'Failed to load connect cards' };
  }
};

/**
 * Staff: marks a connect card as followed up.
 * @param {string} id - Card id.
 * @param {string} staffEmail - Email of the staff member who followed up.
 * @returns {Promise<{ success: boolean, data?: object, error?: string }>}
 */
export const markFollowedUp = async (id, staffEmail) => {
  if (!id) return { success: false, error: 'Card ID is required' };
  try {
    const update = {
      status: 'followed_up',
      followedUpBy: String(staffEmail || '').slice(0, 320),
      followedUpAt: serverTimestamp(),
    };
    await updateDoc(doc(db, CONNECTIONS_COLLECTION, id), update);
    return { success: true, data: { id, status: update.status, followedUpBy: update.followedUpBy } };
  } catch (err) {
    console.error(`visitorService.markFollowedUp error for ${id}:`, err?.code || err?.message);
    return { success: false, error: err?.message || 'Failed to update the card' };
  }
};

/**
 * Staff: deletes a connect card permanently.
 * @param {string} id - Card id.
 * @returns {Promise<{ success: boolean, data?: { id: string }, error?: string }>}
 */
export const deleteConnectCard = async (id) => {
  if (!id) return { success: false, error: 'Card ID is required' };
  try {
    await deleteDoc(doc(db, CONNECTIONS_COLLECTION, id));
    return { success: true, data: { id } };
  } catch (err) {
    console.error(`visitorService.deleteConnectCard error for ${id}:`, err?.code || err?.message);
    return { success: false, error: err?.message || 'Failed to delete the card' };
  }
};

/**
 * Converts a Firestore Timestamp, Date or ISO string to a Date (or null).
 * @param {any} value
 * @returns {Date|null}
 */
export const toDate = (value) => {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate();
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
