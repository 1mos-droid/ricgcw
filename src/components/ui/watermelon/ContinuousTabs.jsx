// Adapted from Watermelon Continuous Tabs (base).
// Copyright (c) 2026 Watermelon Platform Contributors, MIT.
// MUI handles keyboard/focus; original shared-layout active pill retained.
import React, { useId } from 'react';
import { Tabs, Tab } from '@mui/material';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import '../ui.css';

export default function ContinuousTabs({ tabs, value, onChange, label = 'View', disabled = false }) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <LayoutGroup id={id}>
      <Tabs className="ui-seg" value={value} onChange={(_, next) => onChange(next)} aria-label={label} variant="fullWidth" slotProps={{ indicator: { style: { display: 'none' } } }}>
        {tabs.map((tab) => <Tab disabled={disabled || tab.disabled} key={tab.id} value={tab.id} label={<span className="ui-seg-label">{value === tab.id && <motion.span aria-hidden="true" className="ui-seg-pill" layoutId="active-pill" initial={false} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 30, mass: 0.9 }} />}<span>{tab.label}</span></span>} />)}
      </Tabs>
    </LayoutGroup>
  );
}
