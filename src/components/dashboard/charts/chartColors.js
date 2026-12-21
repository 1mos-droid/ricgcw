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
  ? { series: ['#8B7DFF', '#C98A12', '#14A394'], grid: '#26262C', axis: '#8A8A99', surface: '#111114' }
  : { series: ['#5B4BDB', '#C98A12', '#0D9488'], grid: '#EDEDF1', axis: '#8A8A99', surface: '#FFFFFF' });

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
