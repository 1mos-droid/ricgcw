import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';

const EMPTY = { members: [], transactions: [], attendance: [], events: [] };
const toRows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

/**
 * Reads the four collections a report can draw on, once per mount, so the
 * live preview recomputes locally as the controls change (no re-reads).
 *
 * @param {(message: string, severity?: string) => void} [onError]
 * @returns {{ sources: typeof EMPTY, loading: boolean, reload: () => Promise<void> }}
 */
export default function useReportSources(onError) {
  const [sources, setSources] = useState(EMPTY);
  const [loading, setLoading] = useState(true);
  const onErrorRef = useRef(onError);
  useEffect(() => { onErrorRef.current = onError; }, [onError]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [members, transactions, attendance, events] = await Promise.all([
        getDocs(collection(db, 'members')),
        getDocs(collection(db, 'transactions')),
        getDocs(collection(db, 'attendance')),
        getDocs(collection(db, 'events')),
      ]);
      setSources({
        members: toRows(members),
        transactions: toRows(transactions),
        attendance: toRows(attendance),
        events: toRows(events),
      });
    } catch (err) {
      console.error('Reports load error:', err);
      onErrorRef.current?.('Failed to load report data.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { sources, loading, reload: load };
}
