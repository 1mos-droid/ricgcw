import React from 'react';
import { MenuItem, TextField } from '@mui/material';
import { BarChart3, Wallet, Users, CalendarCheck } from 'lucide-react';
import Section from '../page/Section';
import { BRANCHES, MONTHS, RANGE_PRESETS, REPORT_TYPES } from './reportData';
import './reports.css';

const TYPE_ICONS = { general: BarChart3, financial: Wallet, members: Users, attendance: CalendarCheck };

/**
 * Report builder form: report type tiles, date range and branch. Fully
 * controlled; the page owns the state so the preview stays in sync.
 */
export default function ReportControls({ type, onType, range, onRange, branch, onBranch, branchLocked }) {
  const years = React.useMemo(() => {
    const y = new Date().getFullYear();
    return Array.from({ length: 6 }, (_, i) => y - i);
  }, []);
  const setRange = (patch) => onRange({ ...range, ...patch });

  return (
    <Section title="Build a report" description="Pick what to include, then check the preview." sx={{ height: '100%' }}>
      <div className="rp-controls">
        <fieldset className="rp-field">
          <legend className="rp-label">Report type</legend>
          <div className="rp-types" role="radiogroup" aria-label="Report type">
            {REPORT_TYPES.map((t) => {
              const Icon = TYPE_ICONS[t.id];
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={type === t.id}
                  className="rp-type"
                  data-active={type === t.id ? 'true' : undefined}
                  onClick={() => onType(t.id)}
                >
                  <span className="rp-type-icon"><Icon size={18} strokeWidth={1.75} aria-hidden="true" /></span>
                  <span className="rp-type-text">
                    <span className="rp-type-title">{t.title}</span>
                    <span className="rp-type-desc">{t.description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="rp-field">
          <span className="rp-label">Date range</span>
          <TextField select size="small" fullWidth value={range.preset} onChange={(e) => setRange({ preset: e.target.value })} inputProps={{ 'aria-label': 'Date range' }}>
            {RANGE_PRESETS.map((p) => <MenuItem key={p.id} value={p.id}>{p.label}</MenuItem>)}
          </TextField>
          {range.preset === 'month' && (
            <div className="rp-pair">
              <TextField select size="small" value={range.month} onChange={(e) => setRange({ month: Number(e.target.value) })} inputProps={{ 'aria-label': 'Month' }}>
                {MONTHS.map((m) => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
              </TextField>
              <TextField select size="small" value={range.year} onChange={(e) => setRange({ year: Number(e.target.value) })} inputProps={{ 'aria-label': 'Year' }}>
                {years.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
              </TextField>
            </div>
          )}
          {range.preset === 'custom' && (
            <div className="rp-pair">
              <TextField size="small" type="date" label="From" value={range.from || ''} onChange={(e) => setRange({ from: e.target.value })} InputLabelProps={{ shrink: true }} />
              <TextField size="small" type="date" label="To" value={range.to || ''} onChange={(e) => setRange({ to: e.target.value })} InputLabelProps={{ shrink: true }} />
            </div>
          )}
        </div>

        <div className="rp-field">
          <span className="rp-label">Branch</span>
          <TextField select size="small" fullWidth value={branch} disabled={branchLocked} onChange={(e) => onBranch(e.target.value)} inputProps={{ 'aria-label': 'Branch' }}>
            <MenuItem value="all">All branches</MenuItem>
            {BRANCHES.map((b) => <MenuItem key={b} value={b}>{b}</MenuItem>)}
          </TextField>
          {branchLocked && <span className="rp-hint">Your account is limited to this branch.</span>}
        </div>
      </div>
    </Section>
  );
}
