import React, { useEffect, useMemo, useState } from 'react';
import { Button, IconButton, Skeleton, Tooltip } from '@mui/material';
import { Check, Inbox, Mail, MessageCircle, Phone, RefreshCw, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import ConfirmationDialog from '../ConfirmationDialog';
import EmptyState from '../page/EmptyState';
import StatusChip from '../page/StatusChip';
import {
  CONNECT_INTERESTS,
  CONTACT_PREFERENCES,
  deleteConnectCard,
  listConnectCards,
  markFollowedUp,
  toDate,
} from '../../services/visitorService';
import './visitors.css';

const ICON = { size: 18, strokeWidth: 1.75 };
const INTEREST_LABELS = Object.fromEntries(CONNECT_INTERESTS.map((i) => [i.value, i.label]));
const PREFERENCE_LABELS = Object.fromEntries(CONTACT_PREFERENCES.map((p) => [p.value, p.label]));
const PREFERENCE_ICONS = { call: Phone, text: MessageCircle, whatsapp: MessageCircle, email: Mail };

const FILTERS = [
  { value: 'new', label: 'New' },
  { value: 'followed_up', label: 'Done' },
  { value: 'all', label: 'All' },
];

const formatDay = (value) => {
  const d = toDate(value);
  return d ? format(d, 'd MMM yyyy') : '';
};

// A tappable link for the contact the visitor left: mailto for email, tel otherwise.
const contactHref = (contact) => {
  const value = String(contact || '').trim();
  if (!value) return null;
  if (value.includes('@')) return `mailto:${value}`;
  const digits = value.replace(/[^\d+]/g, '');
  return digits.length >= 6 ? `tel:${digits}` : null;
};

const ConnectCardItem = ({ card, busy, onFollowUp, onDelete }) => {
  const isNew = card.status !== 'followed_up';
  const ContactIcon = PREFERENCE_ICONS[card.contactPreference] || (String(card.contact || '').includes('@') ? Mail : Phone);
  const href = contactHref(card.contact);
  const received = formatDay(card.createdAt);
  const expires = formatDay(card.expiresAt);
  return (
    <li className="vf-card" data-done={!isNew}>
      <div className="vf-card-top">
        <div className="vf-card-who">
          <div className="vf-card-name">
            {card.firstName || 'Anonymous visitor'}
            <StatusChip tone={card.visitType === 'returning' ? 'info' : 'gold'} label={card.visitType === 'returning' ? 'Returning' : 'First visit'} />
            {!isNew && <StatusChip tone="success" label="Followed up" />}
          </div>
          <span className="vf-card-when">
            {received ? `Received ${received}` : 'Just received'}
            {expires && ` · deletes ${expires}`}
          </span>
        </div>
        <Tooltip title="Delete card">
          <span>
            <IconButton aria-label="Delete card" onClick={() => onDelete(card)} disabled={busy}>
              <Trash2 {...ICON} />
            </IconButton>
          </span>
        </Tooltip>
      </div>

      {card.contact ? (
        <div className="vf-contact">
          <ContactIcon size={16} strokeWidth={1.75} aria-hidden />
          {href ? <a href={href}>{card.contact}</a> : <strong>{card.contact}</strong>}
          {card.contactPreference && (
            <span>prefers {PREFERENCE_LABELS[card.contactPreference]?.toLowerCase() || card.contactPreference}</span>
          )}
        </div>
      ) : (
        <p className="vf-muted">No contact details left.</p>
      )}

      {Array.isArray(card.interests) && card.interests.length > 0 && (
        <div className="vf-tags">
          {card.interests.map((i) => <StatusChip key={i} tone="brand" dot={false} label={INTEREST_LABELS[i] || i} />)}
        </div>
      )}

      {card.prayerRequest && (
        <div className="vf-prayer">
          <strong>Prayer request</strong>
          <p>{card.prayerRequest}</p>
        </div>
      )}

      {(isNew || card.followedUpBy) && (
        <div className="vf-footer">
          {isNew ? (
            <Button variant="outlined" startIcon={<Check {...ICON} />} onClick={() => onFollowUp(card)} disabled={busy}>
              Mark followed up
            </Button>
          ) : (
            <small>
              Followed up by {card.followedUpBy}{formatDay(card.followedUpAt) && ` on ${formatDay(card.followedUpAt)}`}
            </small>
          )}
        </div>
      )}
    </li>
  );
};

/**
 * Staff inbox of opt-in visitor connect cards from /welcome.
 *
 * @param {object} props
 * @param {string} props.staffEmail - Recorded as `followedUpBy`.
 * @param {(message: string, severity: 'success'|'error') => void} [props.onNotify] - e.g. WorkspaceContext showNotification.
 */
const VisitorFollowUpInbox = ({ staffEmail, onNotify }) => {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState('new');
  const [busyId, setBusyId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    listConnectCards().then((res) => {
      if (cancelled) return;
      setCards(res.success ? res.data : []);
      setLoadError(res.success ? '' : 'Could not load connect cards.');
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [reloadKey]);

  const reload = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  const notify = (message, severity) => {
    if (onNotify) onNotify(message, severity);
  };

  const counts = useMemo(() => ({
    new: cards.filter((c) => c.status !== 'followed_up').length,
    followed_up: cards.filter((c) => c.status === 'followed_up').length,
    all: cards.length,
  }), [cards]);

  const visible = useMemo(() => {
    if (filter === 'all') return cards;
    if (filter === 'followed_up') return cards.filter((c) => c.status === 'followed_up');
    return cards.filter((c) => c.status !== 'followed_up');
  }, [cards, filter]);

  const handleFollowUp = async (card) => {
    setBusyId(card.id);
    const res = await markFollowedUp(card.id, staffEmail);
    setBusyId(null);
    if (!res.success) {
      notify('Could not update the card. Please try again.', 'error');
      return;
    }
    setCards((prev) => prev.map((c) => (c.id === card.id
      ? { ...c, status: 'followed_up', followedUpBy: res.data.followedUpBy, followedUpAt: new Date() }
      : c)));
    notify('Marked as followed up.', 'success');
  };

  const handleDelete = async () => {
    const card = pendingDelete;
    if (!card) return;
    setBusyId(card.id);
    const res = await deleteConnectCard(card.id);
    setBusyId(null);
    if (!res.success) {
      notify('Could not delete the card. Please try again.', 'error');
      return;
    }
    setCards((prev) => prev.filter((c) => c.id !== card.id));
    notify('Connect card deleted.', 'success');
  };

  return (
    <div>
      <div className="vf-toolbar">
        <div className="vf-intro">
          <h3>Visitor follow-up</h3>
          <p>Cards visitors chose to leave. They delete themselves after 90 days.</p>
        </div>
        <div className="vf-controls">
          <div className="vf-segment" role="group" aria-label="Filter connect cards">
            {FILTERS.map((f) => (
              <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
                {f.label}{f.value !== 'all' && <b>{counts[f.value]}</b>}
              </button>
            ))}
          </div>
          <Tooltip title="Refresh">
            <span>
              <IconButton aria-label="Refresh connect cards" onClick={reload} disabled={loading}>
                <RefreshCw {...ICON} />
              </IconButton>
            </span>
          </Tooltip>
        </div>
      </div>

      {loading ? (
        <ul className="vf-list" aria-busy="true">
          {[0, 1].map((i) => <li key={i}><Skeleton variant="rounded" height={132} sx={{ borderRadius: '12px' }} /></li>)}
        </ul>
      ) : loadError ? (
        <EmptyState compact icon={Inbox} title={loadError} description="Check your connection and try again." action={<Button variant="outlined" onClick={reload}>Try again</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState
          compact
          icon={Inbox}
          title={filter === 'new' ? 'No cards waiting for follow-up.' : 'No cards here.'}
          description="When a visitor fills in the connect card at /welcome, it shows up here."
        />
      ) : (
        <ul className="vf-list">
          {visible.map((card) => (
            <ConnectCardItem
              key={card.id}
              card={card}
              busy={busyId === card.id}
              onFollowUp={handleFollowUp}
              onDelete={setPendingDelete}
            />
          ))}
        </ul>
      )}

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete this connect card?"
        message="The card and anything the visitor wrote on it will be removed permanently."
        confirmText="Delete"
        onConfirm={handleDelete}
        onClose={() => setPendingDelete(null)}
      />
    </div>
  );
};

export default VisitorFollowUpInbox;
