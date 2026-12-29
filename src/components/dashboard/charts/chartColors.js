/**
 * Chart series colours, validated for lightness band, CVD separation and
 * contrast against each mode's canvas (dataviz validate_palette). Gold is
 * stepped darker than the brand accent because #F2B33D is too light to read
 * as a mark on white. Assign in this fixed order; never cycle.
 *
 * @param {'light'|'dark'} mode
 * @returns {{ series: string[], grid: string, axis: string, surface: string }}
 */
export const getChartColors = (mode) => (mode === 'dark'
  ? { series: ['#4FA67D', '#C98A12', '#3D9FD0'], grid: '#272D29', axis: '#848C87', surface: '#111412' }
  : { series: ['#0F6B43', '#C98A12', '#1B86B8'], grid: '#EBEEEB', axis: '#848C87', surface: '#FFFFFF' });

/**
 * Compact axis label for counts and cedi amounts (1.2k, 3.4M).
 * @param {number} value
 * @returns {string}
 */
export const compactNumber = (value) => {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`;
  if (Math.abs(n) >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.round(n));
};
