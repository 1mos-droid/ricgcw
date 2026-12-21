import React from 'react';
import { Avatar } from '@mui/material';

// Tinted backgrounds with matching readable text; picked deterministically from the name.
const TONES = [
  { bg: 'var(--color-primary-soft)', fg: 'var(--color-primary-soft-text)' },
  { bg: 'var(--color-gold-soft)', fg: 'var(--color-gold-text)' },
  { bg: 'var(--color-success-soft)', fg: 'var(--color-success-text)' },
  { bg: 'var(--color-info-soft)', fg: 'var(--color-info-text)' },
  { bg: 'var(--color-error-soft)', fg: 'var(--color-error-text)' },
];

const getInitials = (name) => {
  if (!name) return '?';
  // Ignore tags like "(YOUTH)" or "(S.S)" and any non-letters, so
  // "Albert Numenyo (YOUTH)" gives "AN", not "A(".
  const parts = String(name)
    .replace(/\([^)]*\)/g, ' ')
    .split(/[\s@._-]+/)
    .map((part) => part.replace(/[^\p{L}]/gu, ''))
    .filter(Boolean);
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?';
};

const toneFor = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return TONES[Math.abs(hash) % TONES.length];
};

/**
 * Initials avatar on a tinted background (or a photo when `src` is set).
 * Recommended sizes: 24, 32, 40, 56.
 */
const UserAvatar = ({ name = '', src = '', size = 32, sx, ...props }) => {
  const tone = toneFor(name);
  return (
    <Avatar
      src={src || undefined}
      alt={name}
      {...props}
      sx={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.38)),
        fontWeight: 600,
        letterSpacing: '-0.01em',
        bgcolor: src ? 'transparent' : tone.bg,
        color: tone.fg,
        border: 0,
        ...sx,
      }}
    >
      {!src && getInitials(name)}
    </Avatar>
  );
};

export default UserAvatar;
