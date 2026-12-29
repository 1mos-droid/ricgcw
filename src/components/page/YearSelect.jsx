import React from 'react';
import { MenuItem, TextField } from '@mui/material';

/**
 * Year picker shared by every page whose totals restart on 1 January.
 * `years` comes from listYears(), newest first. `value` is a year number, or
 * 'all' when `allowAll` is set.
 */
export default function YearSelect({ years, value, onChange, allowAll = false, label = 'Year', sx }) {
  // Keep the chosen year selectable even while its records are still loading.
  const options = value === 'all' || years.includes(value) ? years : [...years, value].sort((a, b) => b - a);
  return (
    <TextField
      select
      fullWidth={false}
      size="small"
      value={value}
      onChange={(event) => onChange(event.target.value === 'all' ? 'all' : Number(event.target.value))}
      slotProps={{ select: { SelectDisplayProps: { 'aria-label': label } } }}
      sx={{ width: 'auto', minWidth: 112, ...sx }}
    >
      {options.map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
      {allowAll && <MenuItem value="all">All time</MenuItem>}
    </TextField>
  );
}
