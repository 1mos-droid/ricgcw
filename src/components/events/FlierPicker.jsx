import React from 'react';
import { Box, CircularProgress, IconButton, Typography } from '@mui/material';
import { ImagePlus, X } from 'lucide-react';

/**
 * Drop-zone style picker for an event flier image. Shows a thumbnail once a
 * file (or an existing flier URL) is present.
 */
const FlierPicker = ({ inputId, previewUrl, fileName, compressing, onSelect, onClear, isExisting = false }) => {
  const hasImage = Boolean(previewUrl);
  return (
    <Box className="pg-span-full">
      <input accept="image/*" style={{ display: 'none' }} id={inputId} type="file" onChange={onSelect} />
      <Box
        component="label"
        htmlFor={inputId}
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          minHeight: 64,
          p: 1.5,
          borderRadius: 'var(--radius-md)',
          border: '1px dashed',
          borderColor: hasImage ? 'primary.main' : 'var(--border-strong)',
          bgcolor: 'var(--bg-subtle)',
          cursor: 'pointer',
          transition: 'border-color 150ms ease, background-color 150ms ease',
          '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--bg-hover)' },
        }}
      >
        {compressing ? (
          <>
            <CircularProgress size={18} />
            <Typography variant="body2" color="text.secondary">Optimising image…</Typography>
          </>
        ) : hasImage ? (
          <>
            <Box
              component="img"
              src={previewUrl}
              alt=""
              crossOrigin="anonymous"
              sx={{ width: 48, height: 48, borderRadius: 'var(--radius-sm)', objectFit: 'cover', flexShrink: 0 }}
            />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" fontWeight={600} noWrap>{fileName || (isExisting ? 'Current flier' : 'Flier selected')}</Typography>
              <Typography variant="caption" color="text.secondary">Tap to replace</Typography>
            </Box>
            {onClear && (
              <IconButton
                size="small"
                aria-label="Remove flier"
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClear(); }}
              >
                <X size={16} strokeWidth={1.75} />
              </IconButton>
            )}
          </>
        ) : (
          <>
            <Box sx={{ width: 40, height: 40, borderRadius: 'var(--radius-sm)', display: 'grid', placeItems: 'center', bgcolor: 'var(--color-primary-soft)', color: 'var(--color-primary)', flexShrink: 0 }}>
              <ImagePlus size={18} strokeWidth={1.75} />
            </Box>
            <Box>
              <Typography variant="body2" fontWeight={600}>Add a flier</Typography>
              <Typography variant="caption" color="text.secondary">Optional. JPG or PNG, compressed before upload.</Typography>
            </Box>
          </>
        )}
      </Box>
    </Box>
  );
};

export default FlierPicker;
