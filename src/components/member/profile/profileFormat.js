import { format } from 'date-fns';
import { safeParseDate } from '../../../utils/dateUtils';

/**
 * Format a stored date (ISO string, Date or Firestore Timestamp) for the profile.
 * Returns the raw value when it cannot be parsed, and '' when it is empty.
 * @param {any} value
 * @param {string} [pattern]
 * @returns {string}
 */
export const formatProfileDate = (value, pattern = 'd MMM yyyy') => {
  if (!value) return '';
  try {
    return format(safeParseDate(value), pattern);
  } catch {
    return String(value);
  }
};
