import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Button, Skeleton } from '@mui/material';
import { HandCoins, CalendarDays, BookOpen, MessageCircleHeart } from 'lucide-react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import DashboardGreeting from './DashboardGreeting';
import QuickActions from './QuickActions';
import UpcomingEventsCard from './UpcomingEventsCard';
import MemberGivingCard from './MemberGivingCard';
import PrayerRequestCard from './PrayerRequestCard';
import { formatMoney } from './dashboardMetrics';
import './dashboard.css';

// Paystack is only needed once someone taps "Give online".
const DigitalGivingDialog = lazy(() => import('../DigitalGivingDialog'));

/**
 * Member home: greeting, shortcuts, a giving summary with "Give online",
 * upcoming events, recent gifts and a confidential prayer request form.
 * Members only read their own registry record (matched by email).
 */
export default function MemberDashboard({ user, transactions, events, loading = false }) {
  const [memberProfile, setMemberProfile] = useState(null);
  const [fetchingProfile, setFetchingProfile] = useState(Boolean(user?.email));
  const [givingOpen, setGivingOpen] = useState(false);

  useEffect(() => {
    if (!user?.email) return undefined;
    let active = true;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'members'), where('email', '==', user.email)));
        if (active) setMemberProfile(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))[0] || null);
      } catch (err) {
        console.error('Member profile lookup error:', err);
      } finally {
        if (active) setFetchingProfile(false);
      }
    })();
    return () => { active = false; };
  }, [user?.email]);

  // `transactions` already holds only the gifts recorded under this login.
  const personalTransactions = useMemo(() => (transactions || []).filter(
    (t) => !memberProfile || !t.memberId || String(t.memberId) === String(memberProfile.id),
  ), [memberProfile, transactions]);

  const totalGiving = useMemo(() => personalTransactions
    .filter((t) => t.type === 'contribution')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0), [personalTransactions]);

  const actions = [
    { label: 'Give online', icon: HandCoins, onClick: () => setGivingOpen(true), primary: true },
    { label: 'Events', icon: CalendarDays, to: '/events' },
    { label: 'Bible studies', icon: BookOpen, to: '/bible-studies' },
    {
      label: 'Prayer request',
      icon: MessageCircleHeart,
      onClick: () => document.getElementById('prayer-request')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    },
  ];

  return (
    <div className="db-page">
      <DashboardGreeting
        name={user?.name?.split(' ')[0] || 'friend'}
        context={user?.branch && user.branch !== 'all' ? `${user.branch} branch` : 'RICGCW Word Assembly'}
      />

      <QuickActions actions={actions} label="Shortcuts" />

      <section className="db-member-hero db-enter" aria-label="Your giving">
        <div style={{ display: 'grid', gap: 4, minWidth: 0 }}>
          <span className="db-member-total-label">Your giving to date</span>
          {fetchingProfile || loading ? <Skeleton variant="rounded" width={180} height={36} /> : <span className="db-member-total">{formatMoney(totalGiving)}</span>}
          <span className="db-sunday-note">
            <b>{personalTransactions.length}</b> gift{personalTransactions.length === 1 ? '' : 's'} recorded · thank you for your faithfulness
          </span>
        </div>
        <Button variant="contained" startIcon={<HandCoins size={18} strokeWidth={1.75} />} onClick={() => setGivingOpen(true)}>
          Give online
        </Button>
      </section>

      <div className="db-bento">
        <div className="db-span-7">
          <MemberGivingCard
            transactions={personalTransactions}
            loading={fetchingProfile || loading}
            linked={Boolean(memberProfile)}
            email={user?.email}
          />
        </div>
        <div className="db-span-5"><UpcomingEventsCard events={events} loading={loading} /></div>
        <div className="db-span-12"><PrayerRequestCard id="prayer-request" user={user} /></div>
      </div>

      {givingOpen && (
        <Suspense fallback={null}>
          <DigitalGivingDialog open={givingOpen} onClose={() => setGivingOpen(false)} user={user} memberProfile={memberProfile} />
        </Suspense>
      )}
    </div>
  );
}
