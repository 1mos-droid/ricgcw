import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Stack,
  Typography,
  Skeleton,
  Button,
  useTheme
} from '@mui/material';
import { Search, X, Filter } from 'lucide-react';

/**
 * SmartFilterBar Component
 * A highly accessible, responsive, and reusable filter manager.
 * Features:
 * - Local debounced search input to optimize performance under large data sets.
 * - Dynamic generation of select dropdowns based on schema configurations.
 * - Active filter tracking with removable chips.
 * - ARIA keyboard accessible focus management.
 * - Responsive grid mapping.
 */
const SmartFilterBar = ({
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  filterSchema = [], // Array of: { id, label, options: [{ value, label }] }
  activeFilters = {}, // Object of: { [filterId]: value }
  onFilterChange,
  onClearFilters,
  loading = false,
  totalResults = null,
  debounceMs = 300
}) => {
  const theme = useTheme();
  
  // Local state for search input to allow smooth, instant typing
  const [localSearch, setLocalSearch] = useState(searchValue);

  // Sync local search state with parent prop updates
  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  // Debounced search logic to prevent execution bottlenecks on keypress
  useEffect(() => {
    const handler = setTimeout(() => {
      if (onSearchChange && localSearch !== searchValue) {
        onSearchChange(localSearch);
      }
    }, debounceMs);

    return () => clearTimeout(handler);
  }, [localSearch, onSearchChange, debounceMs, searchValue]);

  const handleSearchChange = (e) => {
    setLocalSearch(e.target.value);
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    if (onSearchChange) {
      onSearchChange('');
    }
  };

  const handleRemoveFilter = (filterId) => {
    if (onFilterChange) {
      onFilterChange(filterId, '');
    }
  };

  // Determine if there is any active filter or search term
  const hasActiveFilters = Object.values(activeFilters).some((val) => val !== '') || localSearch !== '';

  if (loading) {
    return (
      <Box sx={{ width: '100%', mb: 2 }} data-testid="filter-bar-skeleton">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <Skeleton variant="rounded" height={40} sx={{ flexGrow: 3 }} />
          <Skeleton variant="rounded" height={40} sx={{ flexGrow: 1, minWidth: 150 }} />
          <Skeleton variant="rounded" height={40} sx={{ flexGrow: 1, minWidth: 150 }} />
        </Stack>
      </Box>
    );
  }

  return (
    <Box 
      component="section" 
      aria-label="Data filters" 
      sx={{ width: '100%', mb: 2 }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: hasActiveFilters ? 1.5 : 0 }}>
        {/* Search Input Container */}
        <Box role="search" sx={{ flexGrow: 3, width: '100%' }}>
          <TextField
            fullWidth
            placeholder={searchPlaceholder}
            value={localSearch}
            onChange={handleSearchChange}
            aria-label={searchPlaceholder}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} strokeWidth={1.75} color={theme.palette.text.disabled} />
                </InputAdornment>
              ),
              endAdornment: localSearch && (
                <InputAdornment position="end">
                  <IconButton 
                    size="small" 
                    onClick={handleClearSearch}
                    aria-label="Clear search text"
                    sx={{ color: 'text.secondary' }}
                  >
                    <X size={16} />
                  </IconButton>
                </InputAdornment>
              ),
              sx: { height: 40 }
            }}
          />
        </Box>

        {/* Dynamic Select Filters */}
        {filterSchema.map((filter) => (
          <FormControl 
            key={filter.id} 
            sx={{ 
              minWidth: { xs: '100%', md: 160 },
              flexGrow: 1 
            }}
          >
            <InputLabel id={`label-${filter.id}`}>{filter.label}</InputLabel>
            <Select
              labelId={`label-${filter.id}`}
              id={`select-${filter.id}`}
              value={activeFilters[filter.id] || ''}
              onChange={(e) => onFilterChange(filter.id, e.target.value)}
              label={filter.label}
              sx={{ height: 40 }}
            >
              <MenuItem value="">All {filter.label.toLowerCase()}s</MenuItem>
              {filter.options.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        ))}
      </Stack>

      {/* Active Filter Chips & Results Count */}
      {hasActiveFilters && (
        <Box 
          sx={{ 
            display: 'flex', 
            flexWrap: 'wrap', 
            alignItems: 'center', 
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            <Filter size={14} strokeWidth={1.75} color={theme.palette.text.disabled} aria-hidden="true" />

            {/* Render search term chip */}
            {localSearch && (
              <Chip
                label={`Search: "${localSearch}"`}
                size="small"
                onDelete={handleClearSearch}
                color="primary"
              />
            )}

            {/* Render filter values chips */}
            {Object.entries(activeFilters).map(([filterId, val]) => {
              if (!val) return null;
              const schema = filterSchema.find(f => f.id === filterId);
              const option = schema?.options.find(o => o.value === val);
              const label = option ? option.label : val;
              
              return (
                <Chip
                  key={filterId}
                  label={`${schema?.label}: ${label}`}
                  size="small"
                  onDelete={() => handleRemoveFilter(filterId)}
                  color="primary"
                />
              );
            })}

            {/* Clear All button */}
            <Button size="small" onClick={onClearFilters} aria-label="Clear all active filters">
              Clear all
            </Button>
          </Stack>

          {/* Results Tracker */}
          {totalResults !== null && (
            <Typography variant="body2" color="text.secondary" aria-live="polite" className="mono">
              Found {totalResults} {totalResults === 1 ? 'result' : 'results'}
            </Typography>
          )}
        </Box>
      )}
    </Box>
  );
};

export default SmartFilterBar;
