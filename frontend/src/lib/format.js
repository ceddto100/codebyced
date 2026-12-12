// Number parsing and formatting helpers shared by the App Hub tools.
// Every formatter guards against NaN / Infinity so a broken value can never
// reach the screen.

const currencyFormatters = {};

const getCurrencyFormatter = (decimals) => {
  if (!currencyFormatters[decimals]) {
    currencyFormatters[decimals] = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return currencyFormatters[decimals];
};

/** Format a number as US dollars: 1234.5 -> "$1,234.50". Non-finite -> "$0.00". */
export function formatCurrency(value, decimals = 2) {
  const n = Number.isFinite(value) ? value : 0;
  // Avoid "-$0.00" for tiny negative rounding noise.
  const rounded = Math.abs(n) < 0.5 * 10 ** -decimals ? 0 : n;
  return getCurrencyFormatter(decimals).format(rounded);
}

/** Compact currency for chart axes: 12500 -> "$12.5K". */
export function formatCurrencyCompact(value) {
  const n = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

/** Format a percentage value (already in percent units): 12.3456 -> "12.35%". */
export function formatPercent(value, decimals = 2) {
  const n = Number.isFinite(value) ? value : 0;
  const rounded = Math.abs(n) < 0.5 * 10 ** -decimals ? 0 : n;
  return `${rounded.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

/** Format a plain number with commas: 1234.5 -> "1,234.5". */
export function formatNumber(value, decimals = 0) {
  const n = Number.isFinite(value) ? value : 0;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Parse and validate a numeric text input.
 * Accepts commas and a leading "$" or trailing "%" so pasted values work.
 *
 * @param {string|number} raw
 * @param {{min?: number, max?: number, integer?: boolean, label?: string, required?: boolean}} rules
 * @returns {{value: number|null, error: string|null}}
 */
export function parseNumberInput(raw, rules = {}) {
  const { min = -Infinity, max = Infinity, integer = false, label = 'This value' } = rules;
  const text = String(raw ?? '').trim().replace(/[$,%\s]/g, '');
  if (text === '') return { value: null, error: `${label} is required.` };
  if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return { value: null, error: `${label} must be a number.` };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) return { value: null, error: `${label} must be a number.` };
  if (integer && !Number.isInteger(value)) {
    return { value: null, error: `${label} must be a whole number.` };
  }
  if (value < min) return { value: null, error: `${label} must be at least ${formatNumber(min, integer ? 0 : 2).replace(/\.00$/, '')}.` };
  if (value > max) return { value: null, error: `${label} must be ${formatNumber(max, integer ? 0 : 2).replace(/\.00$/, '')} or less.` };
  return { value, error: null };
}
