import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, CircularProgress, TextField } from '@mui/material';
import { Clock, EyeOff, Heart, Lock, UserX } from 'lucide-react';
import {
  CONNECT_CARD_LIMITS,
  CONNECT_CARD_RETENTION_DAYS,
  CONNECT_INTERESTS,
  CONTACT_PREFERENCES,
  submitConnectCard,
} from '../services/visitorService';
import PublicShell from '../components/public/PublicShell';
import SuccessState from '../components/public/SuccessState';

const ICON = { size: 18, strokeWidth: 1.75, 'aria-hidden': true };

const PROMISES = [
  { icon: Lock, title: 'What we keep', text: 'Only what you choose to share below is saved. Your name and contact are optional.' },
  { icon: EyeOff, title: 'Who sees it', text: 'Only the church welcome team can read it.' },
  { icon: Clock, title: 'How long', text: `It is deleted automatically after ${CONNECT_CARD_RETENTION_DAYS} days.` },
  { icon: UserX, title: 'Not a sign-up', text: 'You are not added to the membership list.' },
];

const initialVisitType = (param) => (param === 'returning' ? 'returning' : 'first');

/**
 * Public connect card at /welcome. Visitors who want follow-up leave a short,
 * optional card on their own phone; it is stored apart from member records
 * and expires after 90 days.
 */
const Welcome = () => {
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState(() => ({
    visitType: initialVisitType(searchParams.get('visit')),
    firstName: '',
    contact: '',
    contactPreference: '',
    interests: [],
    prayerRequest: '',
    consent: false,
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = 'Welcome | RICGCW';
  }, []);

  const set = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const toggleInterest = (value) => {
    set('interests', form.interests.includes(value)
      ? form.interests.filter((i) => i !== value)
      : [...form.interests, value]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    const res = await submitConnectCard(form);
    setSubmitting(false);
    if (res.success) {
      setSent(true);
      window.scrollTo?.({ top: 0 });
      return;
    }
    if (res.field) setErrors((prev) => ({ ...prev, [res.field]: res.error }));
    else setSubmitError(res.error);
  };

  if (sent) {
    return (
      <PublicShell>
        <SuccessState tone="gold" icon={Heart} title="Thank you">
          <p>
            {form.contact.trim()
              ? 'Someone from our welcome team will be in touch soon.'
              : 'Your card has reached our welcome team. We are glad you came.'}
            {' '}It will be deleted after {CONNECT_CARD_RETENTION_DAYS} days.
          </p>
        </SuccessState>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="pub-intro">
        <span className="pub-eyebrow">Connect card</span>
        <h1 className="pub-title">We are glad you are here</h1>
        <p className="pub-lede">Leave a card if you would like us to get in touch or pray with you. It takes a minute.</p>
      </div>

      <section className="pub-card" data-tone="soft" aria-label="How we handle your card">
        <ul className="pub-promises">
          {PROMISES.map(({ icon, title, text }) => (
            <li key={title}>
              <span className="pub-promise-icon">{React.createElement(icon, ICON)}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form className="pub-card pub-form" noValidate onSubmit={handleSubmit}>
        <div>
          <p className="pub-label" id="visit-type-label">Is this your first visit?</p>
          <div className="pub-toggle" role="group" aria-labelledby="visit-type-label">
            <button type="button" aria-pressed={form.visitType === 'first'} onClick={() => set('visitType', 'first')}>Yes, first time</button>
            <button type="button" aria-pressed={form.visitType === 'returning'} onClick={() => set('visitType', 'returning')}>I have been before</button>
          </div>
        </div>

        <TextField
          label="First name"
          helperText={errors.firstName || 'Optional. Your first name is enough.'}
          error={Boolean(errors.firstName)}
          value={form.firstName}
          onChange={(e) => set('firstName', e.target.value)}
          inputProps={{ maxLength: CONNECT_CARD_LIMITS.firstName, autoComplete: 'given-name' }}
          fullWidth
        />

        <div>
          <TextField
            label="Phone or email"
            helperText={errors.contact || 'Optional. Only if you would like us to reach you.'}
            error={Boolean(errors.contact)}
            value={form.contact}
            onChange={(e) => set('contact', e.target.value)}
            inputProps={{ maxLength: CONNECT_CARD_LIMITS.contact }}
            fullWidth
          />
          {form.contact.trim() && (
            <div style={{ marginTop: 16 }}>
              <p className="pub-label">Best way to reach you</p>
              <div className="pub-pills">
                {CONTACT_PREFERENCES.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className="pub-pill"
                    aria-pressed={form.contactPreference === p.value}
                    onClick={() => set('contactPreference', form.contactPreference === p.value ? '' : p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <p className="pub-label">I would like</p>
          <div className="pub-pills">
            {CONNECT_INTERESTS.map((i) => (
              <button
                key={i.value}
                type="button"
                className="pub-pill"
                aria-pressed={form.interests.includes(i.value)}
                onClick={() => toggleInterest(i.value)}
              >
                {i.label}
              </button>
            ))}
          </div>
          {errors.interests && <p className="pub-error">{errors.interests}</p>}
        </div>

        <TextField
          label="Prayer request"
          helperText={errors.prayerRequest || `Optional. ${form.prayerRequest.length}/${CONNECT_CARD_LIMITS.prayerRequest}`}
          error={Boolean(errors.prayerRequest)}
          value={form.prayerRequest}
          onChange={(e) => set('prayerRequest', e.target.value)}
          inputProps={{ maxLength: CONNECT_CARD_LIMITS.prayerRequest }}
          multiline
          minRows={3}
          fullWidth
        />

        <div>
          <label className="pub-consent">
            <input type="checkbox" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} />
            <span>
              I agree that the church welcome team may keep this card for up to {CONNECT_CARD_RETENTION_DAYS} days to follow up with me.
            </span>
          </label>
          {errors.consent && <p role="alert" className="pub-error">{errors.consent}</p>}
        </div>

        {submitError && <p role="alert" className="pub-error">{submitError}</p>}

        <Button type="submit" variant="contained" className="pub-big" disabled={submitting} fullWidth>
          {submitting ? <CircularProgress size={20} color="inherit" /> : 'Send my card'}
        </Button>
      </form>

      <p className="pub-hint" style={{ textAlign: 'center' }}>
        Just counting yourself in? You do not need a card. Thank you for worshipping with us.
      </p>
    </PublicShell>
  );
};

export default Welcome;
