import React, { useState } from 'react';
import Section from '../page/Section';
import { formatMoney } from './dashboardMetrics';
import './dashboard.css';

const METRICS = [
  { key: 'members', label: 'Members', format: (v) => v.toLocaleString() },
  { key: 'giving', label: 'Giving', format: formatMoney },
];

/**
 * Campus comparison as horizontal bars, switchable between member count and
 * giving in `year`. One measure at a time keeps a single honest axis.
 */
export default function BranchBreakdownCard({ branches, year }) {
  const [metric, setMetric] = useState('members');
  const active = METRICS.find((m) => m.key === metric);
  const max = Math.max(1, ...branches.map((b) => b[metric]));

  return (
    <Section
      title="Campuses"
      description={metric === 'giving' && year ? `Giving by branch in ${year}` : `${active.label} by branch`}
      actions={(
        <div className="db-seg" role="group" aria-label="Measure">
          {METRICS.map((m) => (
            <button key={m.key} type="button" aria-pressed={metric === m.key} onClick={() => setMetric(m.key)}>{m.label}</button>
          ))}
        </div>
      )}
      sx={{ height: '100%' }}
    >
      <div className="db-branches">
        {branches.map((b) => (
          <div key={b.name} className="db-branch">
            <span className="db-branch-name">{b.name}</span>
            <span className="db-branch-track" aria-hidden="true">
              <span className="db-branch-fill" style={{ width: `${(b[metric] / max) * 100}%`, display: 'block' }} />
            </span>
            <span className="db-branch-value">{active.format(b[metric])}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}
