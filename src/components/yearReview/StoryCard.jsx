import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { formatGHS } from '../finance/financeUtils';
import { formatNames, formatServiceDay, plural } from './yearReviewData';

const MAX_DOTS = 400;
const FULL_MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };

const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

/** Figure that counts up once; assistive tech only ever hears the final value. */
const CountUp = ({ value, format: display = (n) => Math.round(n).toLocaleString() }) => {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let frame;
    let start;
    const step = (time) => {
      start ??= time;
      const progress = Math.min((time - start) / 1100, 1);
      setShown(progress === 1 ? value : Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <>
      <span aria-hidden="true">{display(shown)}</span>
      <span className="visually-hidden">{display(value)}</span>
    </>
  );
};

const Card = ({ label, figure, long = false, children }) => (
  <>
    <p className="yr-label">{label}</p>
    <h2 className="yr-figure" data-long={long || undefined}>{figure}</h2>
    {children}
  </>
);

/** One dot per person in the room: checked-in members, then visitors in gold. */
const Crowd = ({ best }) => {
  const each = Math.ceil(best.total / MAX_DOTS);
  const dots = Math.ceil(best.total / each);
  const memberDots = Math.round(best.members / each);
  return (
    <>
      <div className="yr-crowd" aria-hidden="true">
        {Array.from({ length: dots }, (_, i) => (
          <i key={i} data-visitor={i >= memberDots || undefined} style={{ animationDelay: `${Math.round((i / dots) * 1100)}ms` }} />
        ))}
      </div>
      <p className="yr-key">
        <span><i />{plural(best.members, 'member')}</span>
        {best.visitors > 0 && <span><i data-visitor />{plural(best.visitors, 'visitor')}</span>}
        <span>{each === 1 ? 'Each dot is one person' : `Each dot is ${each} people`}</span>
      </p>
    </>
  );
};

const Months = ({ months, best }) => (
  <div className="yr-months" role="img" aria-label={`Income by month. Highest in ${FULL_MONTHS[best.label]}, ${formatGHS(best.income)}.`}>
    {months.map((m) => (
      <div key={m.key} className="yr-month" data-best={m.key === best.key || undefined}>
        <span className="yr-month-track"><span style={{ height: `${(m.income / best.income) * 100}%` }} /></span>
        <span>{m.label[0]}</span>
      </div>
    ))}
  </div>
);

/** Every service day of the year; the ones this person came to are filled. */
const Presence = ({ person, days }) => {
  const attended = new Set(person.days);
  return (
    <div className="yr-presence" role="img" aria-label={`Present on ${person.count} of ${days.length} service days`}>
      {days.map((d) => <i key={d.day} data-on={attended.has(d.day) || undefined} />)}
    </div>
  );
};

const Rows = ({ rows }) => (
  <ul className="yr-rows">
    {rows.map((row) => (
      <li key={row.key}>
        <span className="yr-row-label">{row.label}</span>
        <strong>{row.value}</strong>
        <span className="yr-row-note">{row.note}</span>
      </li>
    ))}
  </ul>
);

/** The content of one story card. Which cards exist is decided by getStoryCards(). */
export default function StoryCard({ id, review }) {
  const { year, complete, money, services, people, growth, branches } = review;
  const single = branches.length === 1 ? branches[0] : null;

  if (id === 'intro') {
    return (
      <Card label={single ? `RICGCW Word Assembly, ${single}` : 'RICGCW Word Assembly'} figure={year}>
        <p className="yr-line">
          {complete ? 'The year in review.' : `The year so far, up to ${format(new Date(), 'd MMMM')}.`}
          {services.count > 0 && ` ${plural(services.count, 'service day')}${single ? '' : ` across ${branches.length} branches`}.`}
        </p>
      </Card>
    );
  }

  if (id === 'income') {
    const { change } = money;
    return (
      <Card label={`Total income in ${year}`} long figure={<CountUp value={money.income} format={formatGHS} />}>
        <p className="yr-line">
          {formatGHS(money.expense)} went out in expenses, {money.net < 0 ? `${formatGHS(Math.abs(money.net))} more than came in` : `leaving ${formatGHS(money.net)}`}.
        </p>
        {change !== null && Math.round(change) !== 0 && (
          <p className="yr-line">That is {Math.abs(Math.round(change)).toLocaleString()}% {change > 0 ? 'more' : 'less'} income than {year - 1}.</p>
        )}
      </Card>
    );
  }

  if (id === 'months') {
    return (
      <Card label="Highest month for income" figure={FULL_MONTHS[money.bestMonth.label]}>
        <p className="yr-line">{formatGHS(money.bestMonth.income)} came in.</p>
        <Months months={money.months} best={money.bestMonth} />
      </Card>
    );
  }

  if (id === 'highest') {
    return (
      <Card label={single ? `Highest attendance in ${single}` : 'Highest attendance, all branches together'} figure={<CountUp value={services.best.total} />}>
        <p className="yr-line">people on {formatServiceDay(services.best.day)}.</p>
        <Crowd best={services.best} />
      </Card>
    );
  }

  if (id === 'highestByBranch') {
    return (
      <Card label="Highest attendance" long figure="In each branch">
        <Rows
          rows={services.byBranch.map((b) => ({
            key: b.name,
            label: b.name,
            value: b.best ? b.best.total.toLocaleString() : '0',
            note: b.best ? formatServiceDay(b.best.day) : 'No services recorded',
          }))}
        />
      </Card>
    );
  }

  if (id === 'peopleByBranch') {
    return (
      <Card label="Came most often" long figure="In each branch">
        <Rows
          rows={people.byBranch.map((b) => ({
            key: b.name,
            label: b.name,
            value: b.winners.length ? formatNames(b.winners) : 'Nobody yet',
            note: b.winners.length ? `${plural(b.winners[0].count, 'service')}${b.winners.length > 1 ? ' each' : ''}` : 'No check-ins recorded',
          }))}
        />
      </Card>
    );
  }

  if (id === 'champion') {
    const { winners } = people.overall;
    return (
      <Card label={single ? `Came most often in ${single}` : 'Came most often, all branches together'} long figure={formatNames(winners)}>
        <p className="yr-line">
          {winners.length > 1 ? 'Each present' : 'Present'} on {winners[0].count} of {plural(people.serviceDays, 'service day')}
          {winners.length === 1 && !single && winners[0].branch ? `, from ${winners[0].branch}` : ''}.
        </p>
        {winners.length === 1 && <Presence person={winners[0]} days={services.days} />}
      </Card>
    );
  }

  if (id === 'growth') {
    return (
      <Card label="New people" figure={<CountUp value={growth.newMembers} />}>
        <p className="yr-line">added to the member registry in {year}.</p>
        <Rows
          rows={[
            { key: 'first', label: 'First-time visitors', value: growth.firstTime.toLocaleString() },
            { key: 'back', label: 'Returning visitors', value: growth.returning.toLocaleString() },
            ...(growth.events > 0 ? [{ key: 'events', label: 'Events', value: growth.events.toLocaleString() }] : []),
          ]}
        />
      </Card>
    );
  }

  return (
    <Card label={complete ? 'That was' : 'So far in'} figure={year}>
      <Rows
        rows={[
          { key: 'income', label: 'Total income', value: formatGHS(money.income) },
          { key: 'highest', label: 'Highest attendance', value: services.best ? services.best.total.toLocaleString() : '0', note: services.best && formatServiceDay(services.best.day) },
          { key: 'champion', label: 'Came most often', value: formatNames(people.overall.winners) || 'Nobody yet' },
        ]}
      />
    </Card>
  );
}
