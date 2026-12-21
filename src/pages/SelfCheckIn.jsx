import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link as RouterLink } from 'react-router-dom';
import { Button, CircularProgress, Skeleton } from '@mui/material';
import { CalendarDays, ChevronRight, HeartHandshake, MapPin, Repeat2, Search, UserRoundPlus, X } from 'lucide-react';
import { db } from '../firebase';
import { collection, doc, getDocs, query, setDoc, updateDoc, where, arrayUnion } from 'firebase/firestore';
import { fetchCheckInDirectory } from '../utils/checkInDirectory';
import { recordAnonymousVisit } from '../services/attendanceService';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { format } from 'date-fns';
import { safeParseDate } from '../utils/dateUtils';
import PublicShell from '../components/public/PublicShell';
import SuccessState from '../components/public/SuccessState';
import ResponsiveDialog from '../components/page/ResponsiveDialog';
import UserAvatar from '../components/atoms/UserAvatar';

const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true };

const SelfCheckIn = () => {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated } = useAuth();
  const { showNotification } = useWorkspace();

  const dateParam = searchParams.get('date') || format(new Date(), 'yyyy-MM-dd');
  const branchParam = searchParams.get('branch') || 'All';

  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkedInName, setCheckedInName] = useState('');
  const [selectedMember, setSelectedMember] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Anonymous visitor path: counted, never named.
  const [visitKind, setVisitKind] = useState(null);
  const [visitSubmitting, setVisitSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Check in | RICGCW';
  }, []);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        // Names-only roster published by staff; member records are private
        const { data } = await fetchCheckInDirectory();

        // Filter by branch if specified and not 'All'
        const filtered = branchParam !== 'All'
          ? data.filter(m => String(m.branch).toLowerCase() === String(branchParam).toLowerCase())
          : data;

        setMembers(filtered);

        // Auto check-in if logged in: a signed-in member may read the one
        // registry record that carries their own email.
        if (isAuthenticated && user?.email) {
          const own = await getDocs(query(collection(db, "members"), where("email", "==", user.email)));
          const matched = filtered.find(m => own.docs.some(d => d.id === m.id));
          if (matched) {
            handleCheckIn(matched, true);
          }
        }
      } catch (err) {
        console.error("Fetch members error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [branchParam, isAuthenticated, user]);

  const filteredMembers = useMemo(() => {
    if (!searchTerm) return [];
    return members.filter(m =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.memberId && m.memberId.toLowerCase().includes(searchTerm.toLowerCase()))
    ).slice(0, 10);
  }, [members, searchTerm]);

  const handleCheckIn = async (member, isAuto = false) => {
    setSubmitting(true);
    try {
      const recordId = `${dateParam}_${branchParam}`;
      const recordRef = doc(db, "attendance", recordId);

      const isChild = String(member.department || '').toLowerCase().includes('child');
      const pickupTag = isChild ? Math.random().toString(36).substring(2, 8).toUpperCase() : null;

      // Member object as stored in attendance records
      const memberObj = {
        id: member.id,
        name: member.name,
        branch: member.branch || '',
        memberId: member.memberId || '',
        pickupTag: pickupTag || null
      };

      // Attendance records are not publicly readable, so this page cannot look
      // first. Append to today's record; if there is none yet, start it. If
      // someone else started it in between, append again.
      const appendAttendee = () => updateDoc(recordRef, { attendees: arrayUnion(memberObj) });
      try {
        await appendAttendee();
      } catch {
        const [year, month, day] = dateParam.split('-').map(Number);
        const recordDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
        try {
          await setDoc(recordRef, {
            date: recordDate.toISOString(),
            attendees: [memberObj],
            branch: branchParam,
            createdAt: new Date().toISOString()
          });
        } catch {
          await appendAttendee();
        }
      }

      setCheckedInName(member.name || '');
      setCheckedIn(pickupTag || true);
      if (!isAuto) {
        showNotification(`Check-in successful for ${member.name}!`, "success");
      }
    } catch (err) {
      console.error("Check-in error:", err);
      showNotification("Failed to check in. Please try again.", "error");
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const handleVisit = async (kind) => {
    const recordId = `${dateParam}_${branchParam}`;
    // One count per phone per service, so a double tap is not two visitors.
    const storageKey = `ricgcw_visit_${recordId}`;
    let alreadyCounted = false;
    try { alreadyCounted = Boolean(window.localStorage.getItem(storageKey)); } catch { /* storage blocked */ }
    if (alreadyCounted) {
      setVisitKind(kind);
      return;
    }
    setVisitSubmitting(true);
    const res = await recordAnonymousVisit(recordId, kind);
    setVisitSubmitting(false);
    if (!res.success) {
      showNotification(res.error, "error");
      return;
    }
    try { window.localStorage.setItem(storageKey, kind); } catch { /* storage blocked */ }
    setVisitKind(kind);
  };

  let serviceDay = dateParam;
  try { serviceDay = format(safeParseDate(dateParam), 'EEEE d MMMM'); } catch { /* keep raw */ }
  const serviceChips = (
    <div className="pub-chips">
      <span className="pub-meta"><CalendarDays size={15} strokeWidth={1.75} aria-hidden />{serviceDay}</span>
      <span className="pub-meta"><MapPin size={15} strokeWidth={1.75} aria-hidden />{branchParam === 'All' ? 'All branches' : branchParam}</span>
    </div>
  );

  if (visitKind) {
    return (
      <PublicShell>
        <SuccessState
          tone="gold"
          icon={HeartHandshake}
          title="Welcome, we are glad you came"
          actions={(
            <>
              <Button
                component={RouterLink}
                to={`/welcome?visit=${visitKind === 'returning' ? 'returning' : 'first'}`}
                variant="contained"
                className="pub-big"
              >
                Leave a connect card
              </Button>
              <Button variant="outlined" className="pub-big" onClick={() => window.close()}>No thanks</Button>
            </>
          )}
        >
          <p>
            You have been counted as a visitor. No name or details were taken.
            If you would like us to get in touch, you can leave a short connect card.
          </p>
        </SuccessState>
      </PublicShell>
    );
  }

  if (checkedIn) {
    const firstName = String(checkedInName).trim().split(/\s+/)[0];
    return (
      <PublicShell>
        <SuccessState
          title={firstName ? `You're checked in, ${firstName}` : "You're checked in"}
          actions={<Button variant="outlined" className="pub-big" onClick={() => window.close()}>Done</Button>}
        >
          <p>Welcome to the service. We are glad to have you with us today.</p>
          {serviceChips}
          {typeof checkedIn === 'string' && (
            <div className="pub-tag">
              <small>Child pickup tag</small>
              <b>{checkedIn}</b>
              <span>Show this tag to pick up your child after service.</span>
            </div>
          )}
        </SuccessState>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="pub-intro">
        <span className="pub-eyebrow">Self check-in</span>
        <h1 className="pub-title">Welcome home</h1>
        {serviceChips}
      </div>

      <section className="pub-card" aria-labelledby="find-name">
        <h2 id="find-name" className="pub-card-title">Find your name</h2>
        <p className="pub-card-text">Type a few letters of your name or member ID, then tap yourself.</p>
        <div className="pub-search" role="search">
          <Search size={22} strokeWidth={1.75} aria-hidden />
          <label htmlFor="checkin-search" className="visually-hidden">Search by name or member ID</label>
          <input
            id="checkin-search"
            type="search"
            placeholder="Your name"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="search"
            disabled={loading}
          />
          {searchTerm && (
            <button type="button" className="pub-search-clear" aria-label="Clear search" onClick={() => setSearchTerm('')}>
              <X size={18} strokeWidth={2} />
            </button>
          )}
        </div>

        {loading ? (
          <div className="pub-results" aria-busy="true">
            <Skeleton variant="rounded" height={64} sx={{ borderRadius: '12px' }} />
          </div>
        ) : searchTerm && filteredMembers.length === 0 ? (
          <p className="pub-hint">No matches found. Try another spelling, or ask an usher to help.</p>
        ) : filteredMembers.length > 0 ? (
          <ul className="pub-results" aria-label="Matching members">
            {filteredMembers.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className="pub-result"
                  onClick={() => {
                    setSelectedMember(m);
                    setConfirmOpen(true);
                  }}
                >
                  <UserAvatar name={m.name} size={44} />
                  <span className="pub-result-text">
                    <strong>{m.name}</strong>
                    <span>{m.memberId || 'Member'}</span>
                  </span>
                  <ChevronRight {...ICON} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="pub-card" aria-labelledby="visiting-today">
        <h2 id="visiting-today" className="pub-card-title">I am visiting today</h2>
        <p className="pub-card-text">Not a member? Tap one so we can count you in. We do not ask for your name.</p>
        <div className="pub-actions">
          <button type="button" className="pub-choice" disabled={visitSubmitting} onClick={() => handleVisit('firstTime')}>
            <span className="pub-choice-icon"><UserRoundPlus {...ICON} /></span>
            <span className="pub-choice-text">
              <strong>First time here</strong>
              <span>Welcome! This is my first visit</span>
            </span>
            <ChevronRight {...ICON} />
          </button>
          <button type="button" className="pub-choice" disabled={visitSubmitting} onClick={() => handleVisit('returning')}>
            <span className="pub-choice-icon"><Repeat2 {...ICON} /></span>
            <span className="pub-choice-text">
              <strong>I have been before</strong>
              <span>Visiting again, not a member</span>
            </span>
            <ChevronRight {...ICON} />
          </button>
        </div>
      </section>

      <ResponsiveDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Is this you?"
        description="We will mark you present for today's service."
        actions={(
          <>
            <Button variant="outlined" onClick={() => setConfirmOpen(false)} className="pub-big">Cancel</Button>
            <Button
              variant="contained"
              className="pub-big"
              onClick={() => handleCheckIn(selectedMember)}
              disabled={submitting}
            >
              {submitting ? <CircularProgress size={20} color="inherit" /> : 'Check me in'}
            </Button>
          </>
        )}
      >
        {selectedMember && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UserAvatar name={selectedMember.name} size={56} />
            <div>
              <div style={{ fontSize: 18, fontWeight: 600 }}>{selectedMember.name}</div>
              <div className="mono" style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>{selectedMember.memberId || 'Member'}</div>
            </div>
          </div>
        )}
      </ResponsiveDialog>
    </PublicShell>
  );
};

export default SelfCheckIn;
