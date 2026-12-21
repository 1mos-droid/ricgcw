import React, { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { adjustVisitorTally, getVisitorCounts } from '../../services/attendanceService';
import './visitors.css';

const ROWS = [
  { kind: 'firstTime', label: 'First time', hint: 'Never visited before' },
  { kind: 'returning', label: 'Returning', hint: 'Been here before' },
];

const NO_PENDING = { firstTime: 0, returning: 0 };

/**
 * Staff stepper for the anonymous visitor counts on one attendance record.
 * No names are recorded: ushers count heads, nothing else.
 *
 * Taps show at once and are saved one after another, so an usher at the door
 * can tap quickly without waiting for each save.
 *
 * @param {object} props
 * @param {string|null} props.recordId - `{YYYY-MM-DD}_{branch}`; null disables the stepper.
 * @param {{ firstTime?: number, returning?: number }} [props.visitors] - Current counts from the record.
 * @param {(visitors: { firstTime: number, returning: number }) => void} [props.onChange] - Called after a successful save.
 * @param {(message: string) => void} [props.onError] - Called when a save fails; otherwise shown inline.
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.hideHeading] - Leave out the "Visitors" title row.
 */
const VisitorTally = ({ recordId, visitors, onChange, onError, disabled = false, hideHeading = false }) => {
  const fromProps = getVisitorCounts({ visitors });
  const basis = `${recordId}:${fromProps.firstTime}:${fromProps.returning}`;
  // Saved counts are shown until the parent passes fresh ones.
  const [saved, setSaved] = useState(null);
  // Taps not yet confirmed by the server, per record.
  const [pending, setPending] = useState({ recordId: null, ...NO_PENDING });
  const [error, setError] = useState('');
  const queue = useRef(Promise.resolve());

  const base = saved && saved.basis === basis ? saved.visitors : fromProps;
  const waiting = pending.recordId === recordId ? pending : NO_PENDING;
  const counts = {
    firstTime: Math.max(0, base.firstTime + waiting.firstTime),
    returning: Math.max(0, base.returning + waiting.returning),
  };
  const total = counts.firstTime + counts.returning;
  const inactive = disabled || !recordId;

  const addPending = (id, kind, delta) => setPending((prev) => {
    const current = prev.recordId === id ? prev : { recordId: id, ...NO_PENDING };
    return { ...current, [kind]: current[kind] + delta };
  });

  const step = (kind, delta) => {
    const id = recordId;
    const tapBasis = basis;
    setError('');
    addPending(id, kind, delta);
    queue.current = queue.current.then(async () => {
      const res = await adjustVisitorTally(id, kind, delta);
      addPending(id, kind, -delta);
      if (!res.success) {
        if (onError) onError(res.error);
        else setError(res.error);
        return;
      }
      setSaved({ basis: tapBasis, visitors: res.data.visitors });
      if (onChange) onChange(res.data.visitors);
    });
  };

  return (
    <div className="vt">
      {!hideHeading ? (
        <div className="vt-head">
          <h3 className="vt-title">Visitors</h3>
          <span className="vt-total">{total} total</span>
        </div>
      ) : (
        <span className="visually-hidden">{total} total</span>
      )}
      <div className="vt-grid">
        {ROWS.map(({ kind, label, hint }) => (
          <div key={kind} className="vt-tile" data-kind={kind}>
            <div className="vt-tile-label">
              <strong>{label}</strong>
              <span>{hint}</span>
            </div>
            <output className="vt-count" aria-live="polite" aria-label={`${label} visitors`}>
              {counts[kind]}
            </output>
            <div className="vt-buttons">
              <button
                type="button"
                className="vt-btn"
                aria-label={`Remove one ${label.toLowerCase()} visitor`}
                onClick={() => step(kind, -1)}
                disabled={inactive || counts[kind] === 0}
              >
                <Minus size={20} strokeWidth={2} aria-hidden />
              </button>
              <button
                type="button"
                className="vt-btn vt-btn-add"
                aria-label={`Add one ${label.toLowerCase()} visitor`}
                onClick={() => step(kind, 1)}
                disabled={inactive}
              >
                <Plus size={22} strokeWidth={2} aria-hidden />
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="vt-note" data-error={Boolean(error)}>
        {error || (recordId ? 'Counts only. No names are stored.' : 'Pick a service date to count visitors.')}
      </p>
    </div>
  );
};

export default VisitorTally;
