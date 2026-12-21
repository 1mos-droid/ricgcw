import { normalizeDirectoryText } from '../../utils/memberDirectory';
import { getDepartmentByAge } from '../../utils/dateUtils';

/** Branches a member can belong to. */
export const BRANCHES = ['Langma', 'Mallam', 'Kokrobitey', 'Diaspora'];

/** Departments offered in the member forms. */
export const DEPARTMENTS = ["Children's Court", 'Youth', 'Mens', 'Women'];

/** Church positions offered in the member forms. */
export const POSITIONS = ['Head Pastor', 'Branch Pastor', 'Youth Pastor', 'Instrumentalist', 'Singer', 'Prayer Warrior', 'Other'];

/** Membership statuses, in display order. */
export const STATUSES = [
  { value: 'active', label: 'Active', tone: 'success' },
  { value: 'inactive', label: 'Inactive', tone: 'warning' },
  { value: 'discontinued', label: 'Discontinued', tone: 'danger' },
];

/** Spiritual growth milestones tracked on a member's `growthPath`. */
export const GROWTH_STEPS = [
  { key: 'newConvert', label: 'New convert', description: 'Accepted Christ and joined the church.' },
  { key: 'waterBaptized', label: 'Water baptised', description: 'Baptised by immersion.' },
  { key: 'foundationSchool', label: 'Foundation school', description: 'Completed the discipleship course.' },
  { key: 'leader', label: 'Leader or worker', description: 'Serving in ministry leadership.' },
];

export const EMPTY_GROWTH_PATH = { newConvert: false, waterBaptized: false, foundationSchool: false, leader: false };

/**
 * Status descriptor for a stored status value (any letter case).
 * @param {string} status
 * @returns {{ value: string, label: string, tone: string }}
 */
export const getStatusMeta = (status) => {
  const key = normalizeDirectoryText(status || 'active');
  return STATUSES.find((entry) => entry.value === key) || { value: key, label: status || 'Unknown', tone: 'neutral' };
};

/**
 * True for member records created before the "Visitor" membership type was
 * retired. They are shown and filterable, but never changed automatically.
 * @param {object} member
 * @returns {boolean}
 */
export const isLegacyVisitor = (member) => normalizeDirectoryText(member?.membershipType) === 'visitor';

/**
 * Editable profile fields for a member, with safe defaults.
 * @param {object} member
 * @returns {object}
 */
export const buildMemberForm = (member = {}) => ({
  name: member.name || '',
  email: member.email || '',
  phone: member.phone || '',
  address: member.address || '',
  country: member.country || '',
  dob: member.dob || '',
  status: member.status || 'active',
  branch: member.branch || '',
  department: member.department || '',
  cellGroup: member.cellGroup || '',
  position: member.position || '',
  baptismDate: member.baptismDate || '',
  confirmationDate: member.confirmationDate || '',
  occupation: member.occupation || '',
  spouseId: member.spouseId || null,
  childrenIds: member.childrenIds || [],
  spouseName: member.spouseName || '',
  childrenNames: member.childrenNames || '',
  growthPath: { ...EMPTY_GROWTH_PATH, ...(member.growthPath || {}) },
});

/**
 * Apply one field change to a member form. Changing the date of birth
 * re-suggests the age-based department, as the registry always has.
 * @param {object} form
 * @param {string} name
 * @param {any} value
 * @returns {object} the next form state
 */
export const applyFieldChange = (form, name, value) => {
  const next = { ...form, [name]: value };
  if (name === 'dob' && value) {
    const suggested = getDepartmentByAge(value);
    if (suggested) next.department = suggested;
  }
  return next;
};
