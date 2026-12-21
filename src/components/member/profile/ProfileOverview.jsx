import React from 'react';
import { Briefcase, Building2, Cake, CalendarDays, Globe, Hash, Mail, MapPin, Phone, UserRound, Users } from 'lucide-react';
import { calculateAge } from '../../../utils/dateUtils';
import { formatProfileDate } from './profileFormat';

const ICON = { size: 16, strokeWidth: 1.75, 'aria-hidden': true };

/** Definition-list row; renders "Not added" when the value is empty. */
export function Fact({ icon: Icon, label, children }) {
  const empty = children === null || children === undefined || children === '' || children === false;
  return (
    <div className="mp-fact">
      <dt>{Icon && <Icon {...ICON} />}{label}</dt>
      <dd data-empty={empty}>{empty ? 'Not added' : children}</dd>
    </div>
  );
}

/** Contact details and church placement for one member. */
export default function ProfileOverview({ member }) {
  const age = member.dob ? calculateAge(member.dob) : null;
  return (
    <div className="mp-stack">
      <section>
        <h3 className="mp-group-title">Contact</h3>
        <dl className="mp-facts">
          <Fact icon={Phone} label="Phone">{member.phone && <a href={`tel:${member.phone}`}>{member.phone}</a>}</Fact>
          <Fact icon={Mail} label="Email">{member.email && <a href={`mailto:${member.email}`}>{member.email}</a>}</Fact>
          <Fact icon={MapPin} label="Address">{member.address}</Fact>
          {(member.country || member.branch === 'Diaspora') && <Fact icon={Globe} label="Country">{member.country}</Fact>}
          <Fact icon={Cake} label="Date of birth">
            {member.dob && <>{formatProfileDate(member.dob)}{age !== null && !Number.isNaN(age) && <span className="mp-muted">· {age} years</span>}</>}
          </Fact>
        </dl>
      </section>

      <section>
        <h3 className="mp-group-title">Church life</h3>
        <dl className="mp-facts">
          <Fact icon={Building2} label="Branch">{member.branch}</Fact>
          <Fact icon={Users} label="Department">{member.department}</Fact>
          <Fact icon={Users} label="Cell or group">{member.cellGroup}</Fact>
          <Fact icon={UserRound} label="Position">{member.position}</Fact>
          <Fact icon={Briefcase} label="Occupation">{member.occupation}</Fact>
          <Fact icon={Hash} label="Member ID">{member.memberId && <span className="mp-mono">{member.memberId}</span>}</Fact>
          <Fact icon={CalendarDays} label="Joined">{member.createdAt && formatProfileDate(member.createdAt)}</Fact>
        </dl>
      </section>
    </div>
  );
}
