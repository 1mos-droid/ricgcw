import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Checkbox, FormControlLabel, InputAdornment, MenuItem, Skeleton, TextField } from '@mui/material';
import { AlertCircle, CheckCircle2, HandCoins } from 'lucide-react';
import { addDoc, collection, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase';
import { useWorkspace } from '../../../context/WorkspaceContext';
import EmptyState from '../../page/EmptyState';
import StatusChip from '../../page/StatusChip';
import YearSelect from '../../page/YearSelect';
import { getCurrentYear, getRecordYear, listYears } from '../../../utils/yearUtils';
import { formatProfileDate } from './profileFormat';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const currentMonth = () => `${MONTHS[new Date().getMonth()]} ${new Date().getFullYear()}`;
const monthsThisYear = () => MONTHS.map((month) => `${month} ${new Date().getFullYear()}`);
const today = () => new Date().toISOString().split('T')[0];
const blankEntry = () => ({ type: 'tithe', amount: '', description: '', date: today(), month: currentMonth(), tithePaid: true });

// A tithe counts for the year of the month it pays, even when logged later:
// December's tithe entered in January still belongs to the old year.
const entryYear = (item) => {
  const paidYear = item.type === 'tithe' ? /\b(\d{4})$/.exec(item.month || '') : null;
  return paidYear ? Number(paidYear[1]) : getRecordYear(item.date);
};

/** Tithe months and welfare/other gifts recorded against this member. */
export default function ProfileGiving({ member }) {
  const { showNotification } = useWorkspace();
  const [contributions, setContributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState(blankEntry);
  const months = useMemo(monthsThisYear, []);
  const [year, setYear] = useState(() => getCurrentYear());

  const fetchContributions = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await getDocs(collection(db, 'transactions'));
      const all = snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
      setContributions(all.filter((item) => String(item.memberId) === String(member.id)));
    } catch (err) {
      console.log('Error fetching contributions:', err);
      setContributions([]);
    } finally {
      setLoading(false);
    }
  }, [member.id]);

  useEffect(() => { fetchContributions(); }, [fetchContributions]);

  const years = useMemo(
    () => listYears(contributions.map(entryYear).filter(Boolean).map(String)),
    [contributions],
  );
  const shown = year === 'all' ? contributions : contributions.filter((c) => entryYear(c) === year);
  const tithes = shown.filter((c) => c.type === 'tithe');
  const totalWelfare = shown.filter((c) => c.type === 'welfare').reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const isMonthAlreadyPaid = contributions.some((c) => c.type === 'tithe' && c.month === entry.month);
  const isTithe = entry.type === 'tithe';

  const handleAdd = async () => {
    if (isTithe) {
      if (!entry.tithePaid) return;
      if (isMonthAlreadyPaid) {
        showNotification(`Tithe for ${entry.month} has already been logged.`, 'warning');
        return;
      }
    } else if (!entry.amount) return;

    const base = { date: entry.date || today(), memberId: String(member.id), memberName: member.name, isPrivateMemberRecord: true };
    const payload = isTithe
      ? { type: 'tithe', amount: 0, month: entry.month, description: `Tithe paid for ${entry.month}`, ...base }
      : { type: entry.type, amount: Number(entry.amount), description: entry.description || '', ...base };

    try {
      await addDoc(collection(db, 'transactions'), payload);
      setEntry(blankEntry());
      fetchContributions();
      showNotification('Contribution recorded successfully', 'success');
    } catch (err) {
      console.error('Firestore save failed:', err);
      showNotification('Failed to save contribution', 'error');
    }
  };

  const changeType = (type) => setEntry((previous) => ({
    ...previous,
    type,
    amount: '',
    ...(type === 'tithe' ? { month: currentMonth(), tithePaid: true } : { description: '' }),
  }));

  return (
    <div className="mp-stack">
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <YearSelect years={years} value={year} onChange={setYear} allowAll />
      </div>
      <div className="mp-kpis">
        <div className="mp-kpi"><span>Tithe months</span><strong>{loading ? '…' : tithes.length}</strong></div>
        <div className="mp-kpi"><span>Welfare</span><strong>GHC{totalWelfare.toLocaleString()}</strong></div>
        <div className="mp-kpi"><span>Entries</span><strong>{loading ? '…' : shown.length}</strong></div>
      </div>

      <section className="mp-log" aria-label="Log a contribution">
        <h3 className="mp-group-title" style={{ margin: 0 }}>Log a contribution</h3>
        <div className="mp-log-grid">
          <TextField select label="Type" value={entry.type} onChange={(event) => changeType(event.target.value)} fullWidth>
            <MenuItem value="tithe">Tithe</MenuItem>
            <MenuItem value="welfare">Welfare</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>
          {isTithe ? (
            <>
              <TextField select label="Month" value={entry.month} onChange={(event) => setEntry({ ...entry, month: event.target.value })} fullWidth>
                {months.map((month) => <MenuItem key={month} value={month}>{month}</MenuItem>)}
              </TextField>
              <FormControlLabel
                control={<Checkbox checked={!isMonthAlreadyPaid && Boolean(entry.tithePaid)} disabled={isMonthAlreadyPaid} onChange={(event) => setEntry({ ...entry, tithePaid: event.target.checked })} />}
                label="Tithe paid"
              />
            </>
          ) : (
            <TextField
              label="Amount"
              type="number"
              value={entry.amount}
              onChange={(event) => setEntry({ ...entry, amount: event.target.value })}
              slotProps={{ input: { startAdornment: <InputAdornment position="start">GHC</InputAdornment> }, htmlInput: { inputMode: 'decimal', min: 0 } }}
              fullWidth
              sx={{ gridColumn: 'span 2' }}
            />
          )}
        </div>
        {isTithe && (
          <div className="mp-callout" data-tone={isMonthAlreadyPaid ? 'warning' : 'success'}>
            {isMonthAlreadyPaid ? <AlertCircle size={16} strokeWidth={1.75} /> : <CheckCircle2 size={16} strokeWidth={1.75} />}
            {isMonthAlreadyPaid ? `Tithe for ${entry.month} is already logged.` : `Nothing logged for ${entry.month} yet.`}
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={handleAdd} disabled={isTithe && (isMonthAlreadyPaid || !entry.tithePaid)}>Save entry</Button>
        </div>
      </section>

      <section>
        <h3 className="mp-group-title">Recent entries</h3>
        {loading ? (
          <Skeleton variant="rounded" height={96} />
        ) : shown.length === 0 ? (
          <EmptyState compact icon={HandCoins} title={year === 'all' ? 'No contributions recorded' : `No contributions in ${year}`} description="Entries you log here are private to this member's record." />
        ) : (
          <ul className="mp-list" style={{ maxHeight: 320, overflowY: 'auto' }}>
            {shown.map((c, index) => (
              <li key={c.id || index}>
                <span className="mp-list-main">
                  <strong>{c.type === 'tithe' ? `Paid for ${c.month || 'month'}` : `GHC${Number(c.amount).toLocaleString()}`}</strong>
                  <span>{formatProfileDate(c.date || Date.now(), 'd MMM yyyy')}{c.description && c.type !== 'tithe' ? ` · ${c.description}` : ''}</span>
                </span>
                <StatusChip tone={c.type === 'tithe' ? 'brand' : 'success'} dot={false} label={String(c.type || 'other').replace(/^./, (ch) => ch.toUpperCase())} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
