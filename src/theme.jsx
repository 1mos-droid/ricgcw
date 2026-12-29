import React, { createContext, useState, useMemo, useContext, useEffect } from 'react';
import { createTheme, ThemeProvider, alpha } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';

// 1. Context to manage the toggle state
const ColorModeContext = createContext({ toggleColorMode: () => {}, mode: 'light' });

// 2. Custom hook to use the theme switch anywhere
export const useColorMode = () => useContext(ColorModeContext);

/*
 * "Sanctuary" v2 tokens. Colours come from the church logo: Court green and
 * ocean blue from the globe, gold from the ring; greys lean green, never blue
 * or purple. Success is a yellower leaf green so it never reads as the brand.
 * Keep these values in sync with the CSS variables in
 * src/index.css (:root and .dark-theme).
 *
 * Contrast notes (WCAG AA): Court green #0F6B43 carries white text at
 * 6.5:1; dark mode #6DBB95 carries #101512 text at 8:1. Chip text colours (softText)
 * reach >= 4.5:1 on their 10% tints.
 */
const PALETTES = {
  light: {
    primary: { main: '#0F6B43', light: '#3F8D68', dark: '#0B5434', contrastText: '#FFFFFF', soft: '#E6F1EA', softText: '#0B5434' },
    secondary: { main: '#101512', light: '#2A322D', dark: '#000000', contrastText: '#FFFFFF', soft: '#EFF2EF', softText: '#2A322D' },
    gold: { main: '#F2B33D', light: '#F6C96E', dark: '#C98F1F', contrastText: '#101512', soft: '#FDF4E2', softText: '#7A5200' },
    success: { main: '#4A7F17', light: '#A3D65C', dark: '#3F6F12', contrastText: '#FFFFFF', soft: '#EEF6E1', softText: '#3F6F12' },
    error: { main: '#DC2626', light: '#F87171', dark: '#B91C1C', contrastText: '#FFFFFF', soft: '#FCE9E9', softText: '#B91C1C' },
    warning: { main: '#D97706', light: '#FBBF24', dark: '#B45309', contrastText: '#FFFFFF', soft: '#FCF1E4', softText: '#B45309' },
    info: { main: '#0C6E9F', light: '#5BB0DF', dark: '#0A5C86', contrastText: '#FFFFFF', soft: '#E4F1F8', softText: '#0A5C86' },
    text: { primary: '#101512', secondary: '#57605A', disabled: '#848C87' },
    background: { default: '#F3F5F3', paper: '#FFFFFF', canvas: '#FFFFFF', subtle: '#F7F8F6', raised: '#FFFFFF', hover: '#F3F5F3' },
    divider: '#E3E7E3',
    borderStrong: '#CED5D0',
    chart: ['#0F6B43', '#F2B33D', '#1B86B8', '#C2452F', '#6B756F'],
  },
  dark: {
    primary: { main: '#6DBB95', light: '#86CBA9', dark: '#54A67E', contrastText: '#101512', soft: '#15291F', softText: '#95D5B5' },
    secondary: { main: '#F3F6F4', light: '#FFFFFF', dark: '#CED5D0', contrastText: '#101512', soft: '#1F2421', softText: '#E2E7E3' },
    gold: { main: '#F2B33D', light: '#F6C96E', dark: '#C98F1F', contrastText: '#101512', soft: '#2B2312', softText: '#F6C96E' },
    success: { main: '#A3D65C', light: '#BFE58A', dark: '#83B83E', contrastText: '#16210A', soft: '#1E2A10', softText: '#B5DC7C' },
    error: { main: '#F87171', light: '#FCA5A5', dark: '#EF4444', contrastText: '#2A0A0A', soft: '#2F1416', softText: '#FCA5A5' },
    warning: { main: '#FBBF24', light: '#FCD34D', dark: '#F59E0B', contrastText: '#2A1E0B', soft: '#2D2410', softText: '#FCD06A' },
    info: { main: '#5BB0DF', light: '#8CCBEC', dark: '#3796C7', contrastText: '#071A26', soft: '#0F2533', softText: '#8CCBEC' },
    text: { primary: '#F3F6F4', secondary: '#A3ACA6', disabled: '#737C76' },
    background: { default: '#0A0D0B', paper: '#111412', canvas: '#111412', subtle: '#181C19', raised: '#181C19', hover: '#1D221E' },
    divider: '#272D29',
    borderStrong: '#353D37',
    chart: ['#4FA67D', '#F2B33D', '#1B86B8', '#C2452F', '#6B756F'],
  },
};

const FONT_UI = '"Geist", ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

// One overlay elevation for menus, popovers and dialogs. Cards stay flat.
const overlayShadow = (isLight) => (isLight
  ? '0 1px 2px rgba(16, 21, 18, 0.06), 0 16px 40px -12px rgba(16, 21, 18, 0.22)'
  : '0 1px 2px rgba(0, 0, 0, 0.5), 0 20px 48px -12px rgba(0, 0, 0, 0.7)');

// Coarse pointers (touch) get 44px targets; mouse users get a denser 36px.
const COARSE = '@media (pointer: coarse)';

const getDesignTokens = (mode) => {
  const isLight = mode === 'light';
  const p = PALETTES[isLight ? 'light' : 'dark'];
  const overlay = overlayShadow(isLight);
  const hoverBg = p.background.hover;

  return {
    palette: {
      mode,
      primary: p.primary,
      secondary: p.secondary,
      gold: p.gold,
      // Legacy key kept for pages that still read palette.accent.
      accent: { main: p.gold.main },
      success: p.success,
      error: p.error,
      warning: p.warning,
      info: p.info,
      text: p.text,
      background: {
        default: p.background.default,
        paper: p.background.paper,
        canvas: p.background.canvas,
        subtle: p.background.subtle,
        raised: p.background.raised,
        // Legacy keys (glassmorphism is gone; these resolve to flat values).
        inset: p.background.subtle,
        elevated: p.background.raised,
        glass: p.background.paper,
        glassBorder: p.divider,
      },
      divider: p.divider,
      borderStrong: p.borderStrong,
      chart: p.chart,
      action: {
        hover: hoverBg,
        selected: alpha(p.primary.main, isLight ? 0.08 : 0.16),
        focus: alpha(p.primary.main, 0.16),
      },
    },
    shape: { borderRadius: 8 },
    shadows: ['none', 'none', 'none', 'none', ...Array(21).fill(overlay)],
    typography: {
      fontFamily: FONT_UI,
      fontSize: 14,
      htmlFontSize: 16,
      fontWeightLight: 400,
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 600,
      h1: { fontWeight: 650, fontSize: '1.75rem', lineHeight: 1.2, letterSpacing: '-0.02em' },
      h2: { fontWeight: 650, fontSize: '1.5rem', lineHeight: 1.25, letterSpacing: '-0.02em' },
      h3: { fontWeight: 600, fontSize: '1.25rem', lineHeight: 1.3, letterSpacing: '-0.015em' },
      h4: { fontWeight: 600, fontSize: '1.125rem', lineHeight: 1.35, letterSpacing: '-0.01em' },
      h5: { fontWeight: 600, fontSize: '1rem', lineHeight: 1.4, letterSpacing: '-0.01em' },
      // Section title (15px / 600).
      h6: { fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.4, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 500, fontSize: '0.9375rem', lineHeight: 1.45 },
      subtitle2: { fontWeight: 600, fontSize: '0.8125rem', lineHeight: 1.45 },
      body1: { fontSize: '0.875rem', lineHeight: 1.5 },
      body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
      caption: { fontSize: '0.78125rem', lineHeight: 1.4 },
      // Sentence case everywhere: no uppercase eyebrow labels.
      overline: { fontSize: '0.75rem', fontWeight: 500, lineHeight: 1.5, letterSpacing: 0, textTransform: 'none' },
      button: { fontSize: '0.875rem', fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
      mono: { fontFamily: FONT_UI, fontVariantNumeric: 'tabular-nums' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { colorScheme: mode },
          body: {
            backgroundColor: p.background.default,
            backgroundImage: 'none',
            color: p.text.primary,
            WebkitFontSmoothing: 'antialiased',
            MozOsxFontSmoothing: 'grayscale',
          },
          '::selection': { backgroundColor: alpha(p.primary.main, 0.22) },
        },
      },
      MuiButtonBase: {
        // Ripples add latency and visual noise; focus is shown by a ring.
        defaultProps: { disableRipple: true },
        styleOverrides: {
          root: { '&.Mui-focusVisible': { outline: `2px solid ${p.primary.main}`, outlineOffset: 2 } },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: ({ ownerState }) => ({
            borderRadius: 8,
            minHeight: 36,
            paddingInline: 14,
            boxShadow: 'none',
            whiteSpace: 'nowrap',
            transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
            '&:hover': { boxShadow: 'none' },
            '&:active': { boxShadow: 'none', transform: 'translateY(0.5px)' },
            [COARSE]: { minHeight: 44 },
            // Secondary = white with border; tertiary = ghost. Green is reserved
            // for the single contained primary action on a screen.
            ...(ownerState.variant === 'outlined' && (ownerState.color === 'primary' || ownerState.color === 'inherit' || ownerState.color === 'secondary') && {
              color: p.text.primary,
              borderColor: p.divider,
              backgroundColor: p.background.canvas,
              '&:hover': { borderColor: p.borderStrong, backgroundColor: p.background.subtle },
            }),
            ...(ownerState.variant === 'text' && (ownerState.color === 'primary' || ownerState.color === 'inherit') && {
              color: p.text.secondary,
              '&:hover': { backgroundColor: hoverBg, color: p.text.primary },
            }),
            ...(ownerState.variant === 'contained' && ownerState.color === 'primary' && {
              boxShadow: isLight ? 'inset 0 1px 0 rgba(255,255,255,0.12), 0 1px 2px rgba(15, 107, 67, 0.3)' : 'none',
              '&:hover': { backgroundColor: isLight ? p.primary.dark : p.primary.light, boxShadow: isLight ? 'inset 0 1px 0 rgba(255,255,255,0.12), 0 1px 2px rgba(15, 107, 67, 0.3)' : 'none' },
            }),
          }),
          sizeSmall: { minHeight: 30, paddingInline: 10, fontSize: '0.8125rem', [COARSE]: { minHeight: 40 } },
          sizeLarge: { minHeight: 44, paddingInline: 20, fontSize: '0.9375rem' },
          startIcon: { marginRight: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
          endIcon: { marginLeft: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            width: 36,
            height: 36,
            color: p.text.secondary,
            transition: 'background-color 150ms ease, color 150ms ease',
            '&:hover': { backgroundColor: hoverBg, color: p.text.primary },
            [COARSE]: { width: 44, height: 44 },
          },
          sizeSmall: { width: 30, height: 30, [COARSE]: { width: 40, height: 40 } },
          sizeLarge: { width: 44, height: 44 },
          edgeEnd: { marginRight: -6 },
          edgeStart: { marginLeft: -6 },
        },
      },
      MuiFab: { styleOverrides: { root: { boxShadow: overlay, textTransform: 'none' } } },
      MuiToggleButtonGroup: {
        styleOverrides: { root: { backgroundColor: p.background.subtle, borderRadius: 8, padding: 2, gap: 2, border: `1px solid ${p.divider}` }, grouped: { border: 0, borderRadius: '6px !important', margin: 0 } },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '0.8125rem',
            minHeight: 30,
            paddingInline: 12,
            color: p.text.secondary,
            border: 0,
            '&:hover': { backgroundColor: hoverBg },
            '&.Mui-selected': { backgroundColor: p.background.canvas, color: p.text.primary, boxShadow: isLight ? '0 1px 2px rgba(16,21,18,0.08)' : 'none' },
            '&.Mui-selected:hover': { backgroundColor: p.background.canvas },
            [COARSE]: { minHeight: 40 },
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { backgroundImage: 'none' },
          // Flat surfaces (the default) read as cards: canvas + hairline border.
          elevation0: { border: `1px solid ${p.divider}`, borderRadius: 12 },
          outlined: { borderColor: p.divider, borderRadius: 12 },
          elevation8: { backgroundColor: p.background.raised, border: `1px solid ${p.divider}` },
          elevation24: { backgroundColor: p.background.raised },
        },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { backgroundImage: 'none', borderRadius: 12, border: `1px solid ${p.divider}`, boxShadow: 'none', transition: 'border-color 150ms ease' },
        },
      },
      MuiCardActionArea: { styleOverrides: { root: { '&:hover .MuiCardActionArea-focusHighlight': { opacity: 0 } } } },
      MuiCardHeader: {
        styleOverrides: {
          root: { padding: '16px 20px' },
          title: { fontSize: '0.9375rem', fontWeight: 600, letterSpacing: '-0.01em' },
          subheader: { fontSize: '0.8125rem', color: p.text.secondary, marginTop: 2 },
          action: { margin: 0, alignSelf: 'center' },
        },
      },
      MuiCardContent: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: 16,
            '&:last-child': { paddingBottom: 16 },
            [theme.breakpoints.up('sm')]: { padding: 20, '&:last-child': { paddingBottom: 20 } },
          }),
        },
      },
      MuiCardActions: { styleOverrides: { root: { padding: '12px 20px', gap: 8 } } },
      MuiAppBar: {
        defaultProps: { elevation: 0, color: 'inherit' },
        styleOverrides: { root: { backgroundImage: 'none', border: 0, borderRadius: 0, boxShadow: 'none' } },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { backgroundImage: 'none', border: 0, borderRadius: 0, backgroundColor: p.background.canvas },
          paperAnchorBottom: { borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '92dvh' },
        },
      },
      MuiBackdrop: {
        styleOverrides: {
          root: { backgroundColor: isLight ? 'rgba(16, 21, 18, 0.36)' : 'rgba(0, 0, 0, 0.66)' },
          invisible: { backgroundColor: 'transparent' },
        },
      },
      MuiDialog: {
        styleOverrides: {
          // Below sm, every non-fullscreen dialog becomes a bottom sheet.
          container: ({ theme }) => ({ [theme.breakpoints.down('sm')]: { alignItems: 'flex-end' } }),
          paper: ({ theme }) => ({
            borderRadius: 16,
            border: `1px solid ${p.divider}`,
            backgroundColor: p.background.canvas,
            boxShadow: overlay,
            [theme.breakpoints.down('sm')]: {
              '&:not(.MuiDialog-paperFullScreen)': {
                margin: 0,
                width: '100%',
                maxWidth: '100%',
                maxHeight: '92dvh',
                borderRadius: '16px 16px 0 0',
                borderBottom: 0,
                paddingBottom: 'env(safe-area-inset-bottom)',
              },
            },
          }),
          paperFullScreen: { borderRadius: 0, border: 0 },
        },
      },
      MuiDialogTitle: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: '1.0625rem',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            lineHeight: 1.35,
            padding: '20px 24px 8px',
            [theme.breakpoints.down('sm')]: { padding: '18px 20px 8px' },
          }),
        },
      },
      MuiDialogContent: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: '8px 24px 16px',
            [theme.breakpoints.down('sm')]: { padding: '8px 20px 16px' },
          }),
          dividers: { padding: '16px 24px', borderColor: p.divider },
        },
      },
      MuiDialogContentText: { styleOverrides: { root: { color: p.text.secondary, fontSize: '0.875rem' } } },
      MuiDialogActions: {
        styleOverrides: {
          root: ({ theme }) => ({
            padding: '14px 24px',
            gap: 8,
            borderTop: `1px solid ${p.divider}`,
            '& > :not(style) ~ :not(style)': { marginLeft: 0 },
            [theme.breakpoints.down('sm')]: { padding: '12px 16px', '& > .MuiButton-root': { flex: '1 1 0' } },
          }),
        },
      },
      MuiPopover: {
        styleOverrides: { paper: { borderRadius: 12, border: `1px solid ${p.divider}`, boxShadow: overlay, backgroundColor: p.background.raised } },
      },
      MuiMenu: {
        styleOverrides: { paper: { marginTop: 4, minWidth: 180 }, list: { padding: 4 } },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            minHeight: 34,
            borderRadius: 6,
            fontSize: '0.875rem',
            paddingInline: 10,
            '&.Mui-focusVisible': { outlineOffset: -2 },
            '&:hover': { backgroundColor: hoverBg },
            '&.Mui-selected': { backgroundColor: p.primary.soft, color: p.primary.softText, fontWeight: 500 },
            '&.Mui-selected:hover, &.Mui-selected.Mui-focusVisible': { backgroundColor: p.primary.soft },
            '& .MuiListItemIcon-root': { minWidth: 28, color: p.text.secondary },
            [COARSE]: { minHeight: 44 },
          },
        },
      },
      MuiTooltip: {
        defaultProps: { enterDelay: 250 },
        styleOverrides: {
          tooltip: {
            backgroundColor: isLight ? '#101512' : '#F3F6F4',
            color: isLight ? '#FFFFFF' : '#101512',
            fontSize: '0.75rem',
            fontWeight: 500,
            borderRadius: 6,
            padding: '5px 8px',
          },
          arrow: { color: isLight ? '#101512' : '#F3F6F4' },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: ({ ownerState }) => {
            const color = ownerState.color && ownerState.color !== 'default' ? p[ownerState.color] : null;
            return {
              borderRadius: 999,
              fontWeight: 500,
              fontSize: '0.75rem',
              height: 24,
              ...(ownerState.variant !== 'outlined' && !color && { backgroundColor: p.background.subtle, color: p.text.secondary, border: `1px solid ${p.divider}` }),
              // Coloured chips are 10% tints with readable text, never saturated fills.
              ...(ownerState.variant !== 'outlined' && color && { backgroundColor: color.soft, color: color.softText }),
              ...(ownerState.variant === 'outlined' && !color && { borderColor: p.divider, color: p.text.secondary }),
              ...(ownerState.variant === 'outlined' && color && { borderColor: alpha(color.main, 0.4), color: color.softText }),
              '& .MuiChip-icon': { marginLeft: 8, fontSize: 14, color: 'inherit' },
              '& .MuiChip-deleteIcon': { color: 'inherit', opacity: 0.6, fontSize: 15, '&:hover': { color: 'inherit', opacity: 1 } },
            };
          },
          sizeSmall: { height: 22, fontSize: '0.71875rem' },
          label: { paddingInline: 10 },
          labelSmall: { paddingInline: 8 },
          clickable: { '&:hover': { filter: isLight ? 'brightness(0.97)' : 'brightness(1.15)' } },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: { minHeight: 40 },
          indicator: { height: 2, borderRadius: 2, backgroundColor: p.text.primary },
          flexContainer: { gap: 4 },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            minHeight: 40,
            minWidth: 'auto',
            paddingInline: 10,
            textTransform: 'none',
            fontWeight: 500,
            fontSize: '0.875rem',
            color: p.text.secondary,
            '&:hover': { color: p.text.primary },
            '&.Mui-selected': { color: p.text.primary },
            [COARSE]: { minHeight: 44 },
          },
        },
      },
      MuiTextField: { defaultProps: { fullWidth: true, variant: 'outlined' } },
      MuiFormControl: { styleOverrides: { root: { minWidth: 0 } } },
      MuiInputBase: {
        styleOverrides: {
          root: ({ theme }) => ({
            fontSize: '0.875rem',
            // 16px on phones stops iOS Safari from zooming into focused fields.
            [theme.breakpoints.down('sm')]: { fontSize: '1rem' },
          }),
          input: { '&::placeholder': { color: p.text.disabled, opacity: 1 } },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            backgroundColor: p.background.subtle,
            transition: 'box-shadow 150ms ease, background-color 150ms ease',
            '& .MuiOutlinedInput-notchedOutline': { borderColor: p.divider, transition: 'border-color 150ms ease' },
            '&:hover:not(.Mui-disabled):not(.Mui-focused) .MuiOutlinedInput-notchedOutline': { borderColor: p.borderStrong },
            '&.Mui-focused': { backgroundColor: p.background.canvas, boxShadow: `0 0 0 3px ${alpha(p.primary.main, 0.2)}` },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1, borderColor: p.primary.main },
            '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: p.error.main },
            '&.Mui-error.Mui-focused': { boxShadow: `0 0 0 3px ${alpha(p.error.main, 0.18)}` },
            '&.Mui-disabled': { opacity: 0.7 },
          },
          // 40px tall fields (MUI default is 56px); small = 36px.
          input: { padding: '10px 12px' },
          inputSizeSmall: { padding: '8px 10px' },
          multiline: { padding: '10px 12px' },
          inputMultiline: { padding: 0 },
          adornedStart: { paddingLeft: 10 },
          adornedEnd: { paddingRight: 6 },
        },
      },
      MuiFilledInput: {
        styleOverrides: { root: { borderRadius: 8, backgroundColor: p.background.subtle, '&::before, &::after': { display: 'none' } } },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: { fontSize: '0.875rem', color: p.text.secondary, '&.Mui-focused': { color: p.primary.main }, '&.Mui-error': { color: p.error.main } },
          outlined: {
            transform: 'translate(12px, 10px) scale(1)',
            '&.MuiInputLabel-sizeSmall': { transform: 'translate(10px, 8px) scale(1)' },
            '&.MuiInputLabel-shrink': { transform: 'translate(12px, -8px) scale(0.8)' },
          },
        },
      },
      MuiFormLabel: { styleOverrides: { root: { fontSize: '0.8125rem', fontWeight: 500, color: p.text.primary, '&.Mui-focused': { color: p.text.primary } } } },
      MuiFormHelperText: { styleOverrides: { root: { fontSize: '0.75rem', marginInline: 2, marginTop: 6, color: p.text.secondary } } },
      MuiFormControlLabel: { styleOverrides: { label: { fontSize: '0.875rem' } } },
      MuiSelect: { styleOverrides: { icon: { color: p.text.disabled } } },
      MuiAutocomplete: {
        styleOverrides: {
          inputRoot: { '&.MuiOutlinedInput-root:not(.MuiInputBase-sizeSmall)': { paddingTop: 3.5, paddingBottom: 3.5 } },
          paper: { borderRadius: 12, border: `1px solid ${p.divider}`, boxShadow: overlay, marginTop: 4 },
          option: { fontSize: '0.875rem', minHeight: 34, borderRadius: 6, marginInline: 4 },
          listbox: { padding: 4 },
        },
      },
      MuiCheckbox: { defaultProps: { color: 'primary' }, styleOverrides: { root: { color: p.borderStrong } } },
      MuiRadio: { defaultProps: { color: 'primary' }, styleOverrides: { root: { color: p.borderStrong } } },
      MuiSwitch: {
        styleOverrides: {
          root: { width: 46, height: 28, padding: 4 },
          switchBase: {
            padding: 6,
            '&.Mui-checked': { transform: 'translateX(18px)', color: '#FFFFFF' },
            '&.Mui-checked + .MuiSwitch-track': { opacity: 1, backgroundColor: p.primary.main },
          },
          thumb: { width: 16, height: 16, boxShadow: 'none', backgroundColor: '#FFFFFF' },
          track: { borderRadius: 999, backgroundColor: isLight ? '#CED5D0' : '#3F4842', opacity: 1 },
        },
      },
      MuiSlider: { styleOverrides: { thumb: { boxShadow: 'none', '&:hover, &.Mui-focusVisible': { boxShadow: `0 0 0 6px ${alpha(p.primary.main, 0.16)}` } } } },
      MuiTableContainer: { styleOverrides: { root: { WebkitOverflowScrolling: 'touch' } } },
      MuiTableCell: {
        styleOverrides: {
          root: { borderBottom: `1px solid ${p.divider}`, padding: '6px 12px', fontSize: '0.875rem', fontVariantNumeric: 'tabular-nums' },
          head: { height: 36, fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: p.text.disabled, whiteSpace: 'nowrap', lineHeight: 1.3, backgroundColor: p.background.canvas },
          body: { height: 44, color: p.text.primary },
          sizeSmall: { padding: '4px 12px', height: 36 },
          stickyHeader: { backgroundColor: p.background.canvas },
          paddingCheckbox: { width: 44, paddingLeft: 8 },
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: {
            '&.MuiTableRow-hover:hover': { backgroundColor: p.background.subtle },
            '&.Mui-selected, &.Mui-selected:hover': { backgroundColor: alpha(p.primary.main, isLight ? 0.06 : 0.12) },
            '&:last-child > .MuiTableCell-body': { borderBottom: 0 },
          },
        },
      },
      MuiTableSortLabel: {
        styleOverrides: {
          root: { '&:hover': { color: p.text.primary }, '&.Mui-active': { color: p.text.primary } },
          icon: { fontSize: 14 },
        },
      },
      MuiTablePagination: {
        styleOverrides: {
          root: { borderTop: `1px solid ${p.divider}`, color: p.text.secondary },
          toolbar: { minHeight: 48, paddingInline: 16 },
          selectLabel: { fontSize: '0.8125rem' },
          displayedRows: { fontSize: '0.8125rem', fontFamily: FONT_UI, fontVariantNumeric: 'tabular-nums' },
        },
      },
      MuiList: { styleOverrides: { padding: { paddingTop: 4, paddingBottom: 4 } } },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            '&.Mui-focusVisible': { outlineOffset: -2 },
            '&:hover': { backgroundColor: hoverBg },
            '&.Mui-selected': { backgroundColor: p.primary.soft, color: p.primary.softText },
            '&.Mui-selected:hover': { backgroundColor: p.primary.soft },
          },
        },
      },
      MuiListItemIcon: { styleOverrides: { root: { minWidth: 34, color: p.text.secondary } } },
      MuiListItemText: { styleOverrides: { primary: { fontSize: '0.875rem' }, secondary: { fontSize: '0.8125rem' } } },
      MuiListSubheader: { styleOverrides: { root: { fontSize: '0.75rem', fontWeight: 500, lineHeight: '32px', color: p.text.disabled, backgroundColor: 'transparent' } } },
      MuiDivider: { styleOverrides: { root: { borderColor: p.divider } } },
      MuiAvatar: {
        styleOverrides: {
          root: { fontWeight: 600, fontSize: '0.8125rem' },
          colorDefault: { backgroundColor: p.primary.soft, color: p.primary.softText },
        },
      },
      MuiBadge: { styleOverrides: { badge: { fontWeight: 600, fontSize: '0.6875rem', minWidth: 18, height: 18, fontFamily: FONT_UI } } },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 10, fontSize: '0.875rem', alignItems: 'flex-start', padding: '6px 14px' },
          standard: ({ ownerState }) => {
            const tone = p[ownerState.severity || 'info'] || p.info;
            return { backgroundColor: tone.soft, color: tone.softText, border: `1px solid ${alpha(tone.main, 0.22)}`, '& .MuiAlert-icon': { color: tone.main } };
          },
          outlined: { backgroundColor: p.background.canvas },
          icon: { paddingTop: 9, fontSize: 18, opacity: 1 },
          message: { paddingTop: 8, paddingBottom: 8 },
        },
      },
      MuiAlertTitle: { styleOverrides: { root: { fontWeight: 600, fontSize: '0.875rem', marginBottom: 2 } } },
      MuiSnackbar: { defaultProps: { anchorOrigin: { vertical: 'bottom', horizontal: 'right' } } },
      MuiSnackbarContent: {
        styleOverrides: { root: { borderRadius: 10, backgroundColor: isLight ? '#101512' : '#F3F6F4', color: isLight ? '#FFFFFF' : '#101512', fontSize: '0.875rem', boxShadow: overlay } },
      },
      MuiLinearProgress: {
        styleOverrides: { root: { height: 6, borderRadius: 999, backgroundColor: p.background.subtle }, bar: { borderRadius: 999 } },
      },
      MuiCircularProgress: { defaultProps: { thickness: 4 } },
      MuiSkeleton: {
        defaultProps: { animation: 'wave' },
        styleOverrides: {
          root: { backgroundColor: isLight ? '#EBEFEC' : '#1F2421' },
          rounded: { borderRadius: 8 },
          text: { borderRadius: 4 },
        },
      },
      MuiAccordion: {
        defaultProps: { disableGutters: true, elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${p.divider}`,
            borderRadius: 12,
            '&::before': { display: 'none' },
            '&:not(:last-of-type)': { marginBottom: 8 },
            '&:first-of-type, &:last-of-type': { borderRadius: 12 },
          },
        },
      },
      MuiAccordionSummary: { styleOverrides: { root: { minHeight: 48, paddingInline: 16 }, content: { margin: '12px 0', fontWeight: 500 } } },
      MuiAccordionDetails: { styleOverrides: { root: { padding: '0 16px 16px' } } },
      MuiBottomNavigation: { styleOverrides: { root: { height: 64, backgroundColor: 'transparent' } } },
      MuiBottomNavigationAction: {
        styleOverrides: {
          root: { minWidth: 0, padding: '6px 2px', gap: 3, color: p.text.disabled, '&.Mui-selected': { color: p.primary.main } },
          label: { fontSize: '0.6875rem', fontWeight: 500, '&.Mui-selected': { fontSize: '0.6875rem', fontWeight: 600 } },
        },
      },
      MuiStepIcon: { styleOverrides: { text: { fontWeight: 600 } } },
      MuiLink: {
        defaultProps: { underline: 'hover' },
        styleOverrides: { root: { fontWeight: 500, color: p.primary.main } },
      },
      MuiContainer: { styleOverrides: { root: { paddingInline: 16 } } },
    },
  };
};

/**
 * Builds the MUI theme for a colour mode. Exported for tests and for
 * components that need the tokens outside a ThemeProvider.
 * @param {'light'|'dark'} mode
 * @returns {import('@mui/material/styles').Theme}
 */
export const buildTheme = (mode) => createTheme(getDesignTokens(mode === 'dark' ? 'dark' : 'light'));

export default function ThemeConfig({ children }) {
  const [mode, setMode] = useState(() => localStorage.getItem('theme') || 'light');

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => {
          const newMode = prevMode === 'light' ? 'dark' : 'light';
          localStorage.setItem('theme', newMode);
          return newMode;
        });
      },
      mode,
    }),
    [mode]
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', mode);
    root.className = mode === 'light' ? 'light-theme' : 'dark-theme';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', mode === 'light' ? '#F3F5F3' : '#0A0D0B');
  }, [mode]);

  const theme = useMemo(() => buildTheme(mode), [mode]);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
