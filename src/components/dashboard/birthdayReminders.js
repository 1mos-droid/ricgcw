import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { safeParseDate, getISOStringDate } from '../../utils/dateUtils';

const CACHE_KEY = 'birthdaysLastChecked';

/**
 * Creates calendar reminders for member birthdays in the next 8 days (today
 * through today + 7). Runs at most once a day per browser (localStorage
 * cache) so opening the dashboard repeatedly does not hit Firestore again,
 * and skips any birthday that already has an event on its date.
 *
 * Only admins and branch admins create reminders.
 *
 * @param {{ members: object[], events: object[], userRole: string }} input
 * @returns {Promise<{ success: boolean, created: number, skipped?: string }>}
 */
export const createBirthdayReminders = async ({ members, events, userRole }) => {
  if (userRole !== 'admin' && userRole !== 'branch_admin') return { success: true, created: 0, skipped: 'role' };

  const today = new Date();
  // Timezone-safe local ISO string for today (YYYY-MM-DD)
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (localStorage.getItem(CACHE_KEY) === todayISO) return { success: true, created: 0, skipped: 'cached' };

  // "M-D" -> the target day's ISO date and the stored date string.
  const targetDayMap = new Map();
  for (let d = 0; d <= 7; d++) {
    const targetDate = new Date();
    targetDate.setDate(today.getDate() + d);
    const targetMonth = targetDate.getMonth() + 1;
    const targetDay = targetDate.getDate();
    const targetDateISO = `${targetDate.getFullYear()}-${String(targetMonth).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
    targetDayMap.set(`${targetMonth}-${targetDay}`, { targetDateISO, targetDateStr: `${targetDateISO}T00:00:00.000Z` });
  }

  // "eventName_YYYY-MM-DD" index of existing events for O(1) duplicate checks.
  const existingEvents = new Set();
  (events || []).forEach((e) => {
    if (e.name && e.date) existingEvents.add(`${e.name}_${getISOStringDate(e.date)}`);
  });

  let created = 0;
  for (const member of members || []) {
    if (!member.dob) continue;
    const dob = safeParseDate(member.dob);
    const targetInfo = targetDayMap.get(`${dob.getMonth() + 1}-${dob.getDate()}`);
    if (!targetInfo) continue;

    const eventName = `🎂 Birthday: ${member.name}`;
    const eventKey = `${eventName}_${targetInfo.targetDateISO}`;
    if (existingEvents.has(eventKey)) continue;

    try {
      await addDoc(collection(db, 'events'), {
        name: eventName,
        date: targetInfo.targetDateStr,
        time: '10:30',
        location: 'Main Auditorium',
        isOnline: false,
        description: `Happy Birthday to ${member.name}! This is an automatically generated reminder.`,
        branch: member.branch || 'Main',
        createdAt: new Date().toISOString(),
      });
      existingEvents.add(eventKey);
      created += 1;
    } catch (err) {
      console.error('Birthday reminder error:', err);
    }
  }

  localStorage.setItem(CACHE_KEY, todayISO);
  return { success: true, created };
};

/**
 * Runs `task` once the browser is idle (after first paint), falling back to
 * a timeout where requestIdleCallback is missing. Returns a cancel function.
 * @param {() => void} task
 * @param {number} [timeout] - Upper bound in ms before the task is forced.
 * @returns {() => void}
 */
export const runWhenIdle = (task, timeout = 2000) => {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(task, { timeout });
    return () => window.cancelIdleCallback?.(handle);
  }
  const handle = setTimeout(task, 1200);
  return () => clearTimeout(handle);
};
