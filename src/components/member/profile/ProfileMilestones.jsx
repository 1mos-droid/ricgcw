import React from 'react';
import { Check, Cross, Waves } from 'lucide-react';
import StatusChip from '../../page/StatusChip';
import { EMPTY_GROWTH_PATH, GROWTH_STEPS } from '../memberOptions';
import { Fact } from './ProfileOverview';
import { formatProfileDate } from './profileFormat';

function ChipGroup({ title, items, tone }) {
  return (
    <section>
      <h3 className="mp-group-title">{title}</h3>
      {items?.length
        ? <div className="mp-chip-row">{items.map((item, index) => <StatusChip key={`${item}-${index}`} tone={tone} dot={false} label={item} />)}</div>
        : <p className="mp-muted">None recorded</p>}
    </section>
  );
}

/** Growth path, sacraments, church journey and engagement for one member. */
export default function ProfileMilestones({ member }) {
  const growth = { ...EMPTY_GROWTH_PATH, ...(member.growthPath || {}) };
  const completed = GROWTH_STEPS.filter((step) => growth[step.key]).length;
  const timeline = member.timeline || [{ date: member.createdAt || new Date().toISOString(), event: 'Profile created' }];

  return (
    <div className="mp-stack">
      <section>
        <h3 className="mp-group-title">Growth path · {completed} of {GROWTH_STEPS.length}</h3>
        <ol className="mp-growth">
          {GROWTH_STEPS.map((step) => (
            <li key={step.key} data-done={growth[step.key]}>
              <span className="mp-growth-icon">{growth[step.key] && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}</span>
              <strong>{step.label}</strong>
              <small>{step.description}</small>
              <span className="visually-hidden">{growth[step.key] ? 'Completed' : 'Not yet'}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3 className="mp-group-title">Sacraments</h3>
        <dl className="mp-facts">
          <Fact icon={Waves} label="Baptism">{formatProfileDate(member.baptismDate)}</Fact>
          <Fact icon={Cross} label="Confirmation">{formatProfileDate(member.confirmationDate)}</Fact>
        </dl>
      </section>

      <section>
        <h3 className="mp-group-title">Church journey</h3>
        <ol className="mp-timeline">
          {timeline.map((item, index) => (
            <li key={`${item.event}-${index}`}>
              <strong>{item.event}</strong>
              {item.date && <span>{formatProfileDate(item.date, 'MMMM dd, yyyy')}</span>}
            </li>
          ))}
        </ol>
      </section>

      <ChipGroup title="Completed classes" items={member.completedClasses} tone="brand" />
      <ChipGroup title="Volunteer roles" items={member.volunteerRoles} tone="gold" />
      <ChipGroup title="Spiritual gifts" items={member.spiritualGifts} tone="info" />
    </div>
  );
}
