import React from 'react';
import { Baby, Heart, ShieldAlert, UserRound } from 'lucide-react';
import StatusChip from '../../page/StatusChip';
import { Fact } from './ProfileOverview';

/** Household links: spouse, children, primary contact and pick-up permissions. */
export default function ProfileFamily({ member, directory = [] }) {
  const nameOf = (id, fallback) => directory.find((entry) => entry.id === id)?.name || fallback;
  const family = member.family || {};
  const spouseText = family.spouse || member.spouseName;
  const childrenText = family.children?.length ? family.children : (member.childrenNames ? [member.childrenNames] : []);
  const pickups = family.emergencyPickups || [];

  return (
    <div className="mp-stack">
      <section>
        <h3 className="mp-group-title">Household</h3>
        <dl className="mp-facts">
          <Fact icon={UserRound} label="Primary contact">{family.primaryContact || member.name}</Fact>
          <Fact icon={Heart} label="Spouse">
            {member.spouseId
              ? <StatusChip tone="brand" dot={false} label={nameOf(member.spouseId, 'Linked profile')} />
              : spouseText}
          </Fact>
          {member.spouseId && spouseText && <Fact icon={Heart} label="Spouse (noted)">{spouseText}</Fact>}
          <Fact icon={Baby} label="Children">
            {(member.childrenIds?.length > 0 || childrenText.length > 0) && (
              <>
                {(member.childrenIds || []).map((childId) => (
                  <StatusChip key={childId} tone="brand" dot={false} label={nameOf(childId, 'Child profile')} />
                ))}
                {childrenText.map((child, index) => <span key={`${child}-${index}`}>{child}</span>)}
              </>
            )}
          </Fact>
        </dl>
      </section>

      {pickups.length > 0 && (
        <section>
          <h3 className="mp-group-title">Emergency pick-up permissions</h3>
          <ul className="mp-list">
            {pickups.map((person, index) => (
              <li key={`${person}-${index}`}>
                <span className="mp-list-main"><strong>{person}</strong></span>
                <ShieldAlert size={16} strokeWidth={1.75} aria-hidden="true" color="var(--color-error)" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
