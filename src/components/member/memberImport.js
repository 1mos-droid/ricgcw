import { BRANCHES } from './memberOptions';

// Accepted spreadsheet headings for each member field (compared lower-case,
// ignoring spaces and punctuation).
const HEADINGS = {
  name: ['name', 'fullname', 'membername'],
  email: ['email', 'emailaddress'],
  phone: ['phone', 'phonenumber', 'mobile', 'telephone', 'contact'],
  branch: ['branch', 'location'],
  department: ['department', 'dept', 'ministry'],
  status: ['status'],
  dob: ['dob', 'dateofbirth', 'birthday', 'birthdate'],
  address: ['address', 'homeaddress'],
  occupation: ['occupation', 'profession', 'job'],
  position: ['position', 'role'],
};

const keyOf = (heading) => String(heading || '').toLowerCase().replace(/[^a-z]/g, '');

const toIsoDate = (value) => {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  const text = String(value).trim();
  return /^\d{4}-\d{2}-\d{2}/.test(text) ? text.slice(0, 10) : text || null;
};

/**
 * Map raw spreadsheet rows (objects keyed by heading) to member payloads and
 * sort them into importable, duplicate and invalid rows.
 * @param {Array<object>} rawRows
 * @param {{ existingNames: Set<string>, forcedBranch?: string }} options
 * @returns {{ ready: object[], duplicates: object[], invalid: number }}
 */
export const mapImportRows = (rawRows, { existingNames, forcedBranch } = {}) => {
  const seen = new Set(existingNames || []);
  const ready = [];
  const duplicates = [];
  let invalid = 0;
  (rawRows || []).forEach((raw) => {
    const byKey = Object.fromEntries(Object.entries(raw || {}).map(([heading, value]) => [keyOf(heading), value]));
    const pick = (field) => {
      const hit = HEADINGS[field].find((alias) => byKey[alias] !== undefined && byKey[alias] !== '');
      return hit ? String(byKey[hit]).trim() : '';
    };
    const name = pick('name').replace(/\s+/g, ' ');
    if (!name) { invalid += 1; return; }
    const branchText = pick('branch');
    const branch = forcedBranch || BRANCHES.find((entry) => entry.toLowerCase() === branchText.toLowerCase()) || branchText || 'Main';
    const member = {
      name,
      email: pick('email') || null,
      phone: pick('phone') || null,
      branch,
      department: pick('department') || null,
      status: (pick('status') || 'active').toLowerCase(),
      dob: toIsoDate(byKey[HEADINGS.dob.find((alias) => byKey[alias])]),
      address: pick('address') || null,
      occupation: pick('occupation') || null,
      position: pick('position') || null,
      membershipType: 'Member',
    };
    const nameKey = name.toLowerCase();
    if (seen.has(nameKey)) { duplicates.push(member); return; }
    seen.add(nameKey);
    ready.push(member);
  });
  return { ready, duplicates, invalid };
};
