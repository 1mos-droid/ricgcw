import React from 'react';
import { FormControl, FormHelperText, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import './public.css';

export const JOIN_STEPS = [
  { key: 'about', label: 'About you', title: 'About you', text: 'How we can reach you. Only your name is required.' },
  { key: 'church', label: 'Church life', title: 'Church life', text: 'Which branch you worship at and where you serve.' },
  { key: 'milestones', label: 'Milestones', title: 'Milestones and family', text: 'All optional. Skip anything you would rather not share.' },
];

const grid = { display: 'grid', gap: 16 };

/**
 * Progress indicator for the stepped join form.
 * @param {object} props
 * @param {number} props.step - Zero-based current step.
 */
export const StepProgress = ({ step }) => {
  const stateOf = (i) => (i < step ? 'done' : i === step ? 'current' : 'todo');
  return (
    <div className="pub-steps" style={{ '--steps': JOIN_STEPS.length }}>
      <div className="pub-steps-row">
        <strong>{JOIN_STEPS[step].title}</strong>
        <span>Step {step + 1} of {JOIN_STEPS.length}</span>
      </div>
      <div
        className="pub-steps-bar"
        role="progressbar"
        aria-label="Registration progress"
        aria-valuemin={1}
        aria-valuemax={JOIN_STEPS.length}
        aria-valuenow={step + 1}
      >
        {JOIN_STEPS.map((s, i) => <span key={s.key} data-state={stateOf(i)} />)}
      </div>
      <div className="pub-steps-labels" aria-hidden>
        {JOIN_STEPS.map((s, i) => <span key={s.key} data-state={stateOf(i)}>{s.label}</span>)}
      </div>
    </div>
  );
};

/** Step 1: identity and contact. */
export const AboutYouStep = ({ formData, errors, onChange }) => (
  <div style={grid}>
    <TextField
      label="Full name"
      name="name"
      fullWidth
      required
      autoComplete="name"
      value={formData.name}
      onChange={onChange}
      error={!!errors.name}
      helperText={errors.name}
    />
    <TextField label="Email address" name="email" type="email" autoComplete="email" fullWidth value={formData.email} onChange={onChange} />
    <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" fullWidth value={formData.phone} onChange={onChange} placeholder="+233 XX XXX XXXX" />
    <TextField
      label="Date of birth"
      name="dob"
      type="date"
      fullWidth
      value={formData.dob}
      onChange={onChange}
      InputLabelProps={{ shrink: true }}
      helperText="Helps us place you in the right ministry."
    />
    <TextField label="Home address" name="address" autoComplete="street-address" fullWidth value={formData.address} onChange={onChange} placeholder="House number, street, city" />
    <TextField label="Occupation" name="occupation" fullWidth value={formData.occupation} onChange={onChange} placeholder="e.g. Teacher, nurse, trader" />
  </div>
);

/** Step 2: branch, ministry and role. */
export const ChurchLifeStep = ({ formData, errors, onChange }) => (
  <div style={grid}>
    <FormControl fullWidth required error={!!errors.branch}>
      <InputLabel id="join-branch">Branch</InputLabel>
      <Select labelId="join-branch" label="Branch" name="branch" value={formData.branch} onChange={onChange}>
        <MenuItem value="Langma">Langma</MenuItem>
        <MenuItem value="Mallam">Mallam</MenuItem>
        <MenuItem value="Kokrobitey">Kokrobitey</MenuItem>
        <MenuItem value="Diaspora">Diaspora</MenuItem>
      </Select>
      {errors.branch && <FormHelperText>{errors.branch}</FormHelperText>}
    </FormControl>

    {formData.branch === 'Diaspora' && (
      <TextField label="Country of residence" name="country" autoComplete="country-name" fullWidth value={formData.country} onChange={onChange} />
    )}

    <FormControl fullWidth>
      <InputLabel id="join-department">Department</InputLabel>
      <Select labelId="join-department" label="Department" name="department" value={formData.department} onChange={onChange}>
        <MenuItem value=""><em>None</em></MenuItem>
        <MenuItem value="Children's Court">Children's Court</MenuItem>
        <MenuItem value="Youth">Youth</MenuItem>
        <MenuItem value="Mens">Mens</MenuItem>
        <MenuItem value="Women">Women</MenuItem>
      </Select>
      <FormHelperText>Filled in from your date of birth. Change it if it is not right.</FormHelperText>
    </FormControl>

    <FormControl fullWidth>
      <InputLabel id="join-position">Position (if any)</InputLabel>
      <Select labelId="join-position" label="Position (if any)" name="position" value={formData.position} onChange={onChange}>
        <MenuItem value=""><em>None</em></MenuItem>
        <MenuItem value="Instrumentalist">Instrumentalist</MenuItem>
        <MenuItem value="Singer">Singer</MenuItem>
        <MenuItem value="Prayer Warrior">Prayer Warrior</MenuItem>
        <MenuItem value="Other">Other</MenuItem>
      </Select>
    </FormControl>
  </div>
);

/** Step 3: spiritual milestones and family. */
export const MilestonesStep = ({ formData, onChange }) => (
  <div style={grid}>
    <TextField label="Baptism date" name="baptismDate" type="date" fullWidth value={formData.baptismDate} onChange={onChange} InputLabelProps={{ shrink: true }} />
    <TextField label="Confirmation date" name="confirmationDate" type="date" fullWidth value={formData.confirmationDate} onChange={onChange} InputLabelProps={{ shrink: true }} />
    <TextField label="Spouse's name" name="spouseName" fullWidth value={formData.spouseName} onChange={onChange} placeholder="If married" />
    <TextField label="Children's names" name="childrenNames" fullWidth value={formData.childrenNames} onChange={onChange} placeholder="Separate names with commas" />
  </div>
);
