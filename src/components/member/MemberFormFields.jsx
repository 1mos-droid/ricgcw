import React, { useMemo } from 'react';
import { Autocomplete, MenuItem, TextField } from '@mui/material';
import FormSection from '../page/FormSection';
import { BRANCHES, DEPARTMENTS, GROWTH_STEPS, POSITIONS, STATUSES } from './memberOptions';
import './MemberProfile.css';

const dateProps = { type: 'date', slotProps: { inputLabel: { shrink: true } } };

/**
 * The member record form, split into titled sections. Used by Add member and
 * by the profile's edit mode so both stay identical.
 *
 * `onField(name, value)` receives every change; the parent owns the state.
 */
export default function MemberFormFields({
  form,
  errors = {},
  onField,
  directory = [],
  excludeId,
  branchLocked = false,
  departmentLocked = false,
  showStatus = false,
  showGrowthPath = false,
  autoFocus = false,
}) {
  const field = (name) => ({
    name,
    value: form[name] ?? '',
    onChange: (event) => onField(name, event.target.value),
    fullWidth: true,
  });
  const linkable = useMemo(() => directory.filter((entry) => entry.id !== excludeId), [directory, excludeId]);
  const spouse = linkable.find((entry) => entry.id === form.spouseId) || null;
  const children = linkable.filter((entry) => (form.childrenIds || []).includes(entry.id));

  return (
    <div className="mp-form">
      <FormSection title="Identity and contact" description="How the church reaches this person.">
        <TextField {...field('name')} label="Full name" required autoFocus={autoFocus} error={Boolean(errors.name)} helperText={errors.name} className="pg-span-full" autoComplete="off" />
        <TextField {...field('phone')} label="Phone" type="tel" placeholder="+233 XX XXX XXXX" inputMode="tel" />
        <TextField {...field('email')} label="Email" type="email" placeholder="name@example.com" />
        <TextField {...field('dob')} label="Date of birth" {...dateProps} helperText="Sets the age-based department" />
        <TextField {...field('address')} label="Address" placeholder="House number, street, town" />
        {form.branch === 'Diaspora' && (
          <TextField {...field('country')} label="Country of residence" className="pg-span-full" />
        )}
      </FormSection>

      <FormSection title="Church life">
        <TextField {...field('branch')} select label="Branch" required disabled={branchLocked} error={Boolean(errors.branch)} helperText={errors.branch}>
          {BRANCHES.map((branch) => <MenuItem key={branch} value={branch}>{branch}</MenuItem>)}
        </TextField>
        <TextField {...field('department')} select label="Department" disabled={departmentLocked}>
          <MenuItem value=""><em>None</em></MenuItem>
          {DEPARTMENTS.map((dept) => <MenuItem key={dept} value={dept}>{dept}</MenuItem>)}
        </TextField>
        <TextField {...field('position')} select label="Position">
          <MenuItem value=""><em>None</em></MenuItem>
          {POSITIONS.map((position) => <MenuItem key={position} value={position}>{position}</MenuItem>)}
          {form.position && !POSITIONS.includes(form.position) && <MenuItem value={form.position}>{form.position}</MenuItem>}
        </TextField>
        <TextField {...field('cellGroup')} label="Cell or group" />
        {showStatus && (
          <TextField {...field('status')} select label="Status">
            {STATUSES.map((status) => <MenuItem key={status.value} value={status.value}>{status.label}</MenuItem>)}
            {form.status && !STATUSES.some((s) => s.value === form.status) && <MenuItem value={form.status}>{form.status}</MenuItem>}
          </TextField>
        )}
      </FormSection>

      <FormSection title="Milestones">
        <TextField {...field('baptismDate')} label="Baptism date" {...dateProps} />
        <TextField {...field('confirmationDate')} label="Confirmation date" {...dateProps} />
        {showGrowthPath && (
          <div className="pg-span-full mp-growth-edit" role="group" aria-label="Growth path">
            {GROWTH_STEPS.map((step) => {
              const done = Boolean(form.growthPath?.[step.key]);
              return (
                <button
                  key={step.key}
                  type="button"
                  className="mp-growth-toggle"
                  aria-pressed={done}
                  onClick={() => onField('growthPath', { ...form.growthPath, [step.key]: !done })}
                >
                  <span className="mp-growth-check" aria-hidden="true" />
                  <span><strong>{step.label}</strong><small>{step.description}</small></span>
                </button>
              );
            })}
          </div>
        )}
      </FormSection>

      <FormSection title="Family and work" description="Link relatives who are already in the directory, or type their names.">
        <TextField {...field('occupation')} label="Occupation" className="pg-span-full" />
        <Autocomplete
          options={linkable}
          getOptionLabel={(option) => option.name || ''}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          value={spouse}
          onChange={(_, value) => onField('spouseId', value ? value.id : null)}
          renderInput={(params) => <TextField {...params} label="Spouse (linked)" placeholder="Search members" />}
        />
        <TextField {...field('spouseName')} label="Spouse name" placeholder="If not in the directory" />
        <Autocomplete
          multiple
          options={linkable}
          getOptionLabel={(option) => option.name || ''}
          isOptionEqualToValue={(option, value) => option.id === value.id}
          value={children}
          onChange={(_, value) => onField('childrenIds', value.map((entry) => entry.id))}
          renderInput={(params) => <TextField {...params} label="Children (linked)" placeholder="Search members" />}
        />
        <TextField {...field('childrenNames')} label="Children's names" placeholder="If not in the directory" />
      </FormSection>
    </div>
  );
}
