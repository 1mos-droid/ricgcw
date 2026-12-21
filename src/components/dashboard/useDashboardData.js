import { useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { safeParseDate } from '../../utils/dateUtils';
import { syncMemberDepartments } from '../../utils/syncDepartments';
import { createBirthdayReminders, runWhenIdle } from './birthdayReminders';
import { filterUpcomingEvents } from './dashboardMetrics';

const EMPTY = { members: [], transactions: [], events: [], attendance: [] };
const STAFF_ROLES = ['admin', 'branch_admin', 'developer'];

const toRows = (snapshot) => snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

/**
 * Loads the collections the dashboard needs for the signed-in role.
 *
 * Members only read shared events and the gifts recorded under their own
 * login; the registry, ledger and attendance are staff-only (firestore.rules).
 * Staff loads also create birthday reminders and, for admins, run the
 * age-based department sync once the browser is idle so it never delays
 * first paint.
 *
 * @param {{ userRole: string, email?: string }} input
 * @returns {{ data: { members: object[], transactions: object[], events: object[], attendance: object[] }, loading: boolean, isStaff: boolean }}
 */
export default function useDashboardData({ userRole, email }) {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const isStaff = STAFF_ROLES.includes(userRole);

  useEffect(() => {
    let active = true;
    let cancelSync = () => {};

    const load = async () => {
      try {
        setLoading(true);
        if (!isStaff) {
          const [eventsSnap, giftsSnap] = await Promise.all([
            getDocs(collection(db, 'events')),
            email
              ? getDocs(query(collection(db, 'transactions'), where('giverEmail', '==', email)))
              : Promise.resolve({ docs: [] }),
          ]);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          if (!active) return;
          setData({
            members: [],
            transactions: toRows(giftsSnap),
            events: toRows(eventsSnap)
              .filter((event) => event.date && safeParseDate(event.date) >= today)
              .sort((a, b) => safeParseDate(a.date) - safeParseDate(b.date)),
            attendance: [],
          });
          return;
        }

        const [membersSnap, txSnap, eventsSnap, attendanceSnap] = await Promise.all([
          getDocs(collection(db, 'members')),
          getDocs(collection(db, 'transactions')),
          getDocs(collection(db, 'events')),
          getDocs(collection(db, 'attendance')),
        ]);
        const members = toRows(membersSnap);
        const events = toRows(eventsSnap);

        createBirthdayReminders({ members, events, userRole })
          .catch((err) => console.error('Birthday reminder error:', err));

        if (!active) return;
        setData({
          members,
          transactions: toRows(txSnap),
          events: filterUpcomingEvents(events),
          attendance: toRows(attendanceSnap),
        });

        if (userRole === 'admin') {
          cancelSync = runWhenIdle(() => {
            syncMemberDepartments().catch((err) => console.error('Department sync error:', err));
          });
        }
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
      cancelSync();
    };
  }, [isStaff, userRole, email]);

  return { data, loading, isStaff };
}
