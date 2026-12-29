import { endOfMonth, format, startOfMonth, subDays, subMonths } from 'date-fns';
import { safeParseDate } from '../../utils/dateUtils';
import { getRecordYear, rangeToYear } from '../../utils/yearUtils';
import { validateBatchDeposit } from '../../utils/dualCustody';

/** Branch locations used as the transaction `category`. */
export const BRANCHES = ['Mallam', 'Langma', 'Kokrobitey', 'Diaspora'];

/**
 * Rolling ranges for the ledger filter. Calendar years ("year:2026") sit
 * beside these in the period select; the ledger opens on the current year.
 */
export const DATE_RANGES = [
  { value: 'month', label: 'This month' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

/**
 * Human label for a period value, e.g. "2026" or "Last 30 days".
 * @param {string} range
 * @returns {string}
 */
export const getRangeLabel = (range) => (
  String(rangeToYear(range) ?? DATE_RANGES.find((r) => r.value === range)?.label ?? 'All time')
);

/**
 * Formats a number as Ghana cedis, e.g. "GHC 1,250".
 * @param {number} value
 * @param {{ sign?: boolean }} [options] - prefix + / − for non-zero values
 * @returns {string}
 */
export const formatGHS = (value, { sign = false } = {}) => {
  const n = Number(value) || 0;
  // Whole cedis stay whole ("GHC 100"); any pesewas always show two places
  // ("GHC 226.50", never "GHC 226.5").
  const abs = Math.abs(n);
  const digits = Number.isInteger(Math.round(abs * 100) / 100) ? 0 : 2;
  const body = `GHC ${abs.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  if (!sign || n === 0) return n < 0 ? `−${body}` : body;
  return `${n > 0 ? '+' : '−'}${body}`;
};

/**
 * Compact cedis for small KPI tiles, e.g. 81887.4 -> "GHC 81.9k" and 333211 ->
 * "GHC 333k". Values under 1,000 keep their full form; show the full value in a title attribute.
 * @param {number} value
 * @returns {string}
 */
export const formatGHSCompact = (value) => {
  const n = Number(value) || 0;
  const abs = Math.abs(n);
  if (abs < 1000) return formatGHS(n);
  // 999,500 rounds up to a million rather than reading "1000k".
  const [divisor, suffix] = abs >= 999500 ? [1e6, 'M'] : [1e3, 'k'];
  const reduced = abs / divisor;
  const scaled = `${reduced >= 99.95 ? Math.round(reduced) : Math.round(reduced * 10) / 10}${suffix}`;
  return `${n < 0 ? '−' : ''}GHC ${scaled}`;
};

/**
 * Display meta for a transaction type.
 * @param {string} type
 * @returns {{ label: string, tone: string, direction: 1|-1|0 }}
 */
export const getTxTypeMeta = (type) => {
  if (type === 'contribution') return { label: 'Income', tone: 'success', direction: 1 };
  if (type === 'expense') return { label: 'Expense', tone: 'danger', direction: -1 };
  if (type === 'batch_deposit') return { label: 'Deposit batch', tone: 'brand', direction: 0 };
  return { label: type ? String(type).replace(/_/g, ' ') : 'Other', tone: 'neutral', direction: 0 };
};

/**
 * Human label for a giving category / fund (tithe, offering…), or ''.
 * @param {object} tx
 * @returns {string}
 */
export const getTxFund = (tx) => {
  const raw = tx?.givingType || '';
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '';
};

/**
 * Start date for a rolling range (inclusive), or null for "all".
 * @param {string} range
 * @param {Date} [now]
 * @returns {Date|null}
 */
export const getRangeStart = (range, now = new Date()) => {
  switch (range) {
    case 'month': return startOfMonth(now);
    case '30d': return subDays(now, 30);
    case '90d': return subDays(now, 90);
    default: return null;
  }
};

/**
 * Applies the toolbar filters. Branch and type filtering keep the page's
 * original rules (`category === branch`, contribution/expense tabs).
 * @param {Array<object>} transactions
 * @param {{ branch?: string|null, type?: 'all'|'income'|'expense', range?: string, fund?: string, query?: string, now?: Date }} filters
 * @returns {Array<object>}
 */
export const filterTransactions = (transactions, { branch = null, type = 'all', range = 'all', fund = 'all', query = '', now = new Date() } = {}) => {
  const start = getRangeStart(range, now);
  const year = rangeToYear(range);
  const q = query.trim().toLowerCase();
  return transactions.filter((t) => {
    if (branch && t.category !== branch) return false;
    if (type === 'income' && t.type !== 'contribution') return false;
    if (type === 'expense' && t.type !== 'expense') return false;
    if (year !== null && getRecordYear(t.date) !== year) return false;
    if (start && safeParseDate(t.date) < start) return false;
    if (fund !== 'all' && (t.givingType || '') !== fund) return false;
    if (q && !`${t.description || ''} ${t.memberName || ''} ${t.category || ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
};

/**
 * Income, expense and net totals.
 * @param {Array<object>} transactions
 * @returns {{ income: number, expense: number, balance: number, incomeCount: number, expenseCount: number }}
 */
export const summarise = (transactions) => {
  let income = 0;
  let expense = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  transactions.forEach((t) => {
    if (t.type === 'contribution') { income += Number(t.amount) || 0; incomeCount += 1; }
    if (t.type === 'expense') { expense += Number(t.amount) || 0; expenseCount += 1; }
  });
  return { income, expense, balance: income - expense, incomeCount, expenseCount };
};

/**
 * Monthly income/expense buckets for the last `months` months (oldest first).
 * @param {Array<object>} transactions
 * @param {{ months?: number, now?: Date }} [options]
 * @returns {Array<{ key: string, label: string, income: number, expense: number, net: number }>}
 */
export const monthlySeries = (transactions, { months = 6, now = new Date() } = {}) => {
  const buckets = [];
  const index = new Map();
  for (let i = months - 1; i >= 0; i -= 1) {
    const m = subMonths(startOfMonth(now), i);
    const bucket = { key: format(m, 'yyyy-MM'), label: format(m, 'MMM'), income: 0, expense: 0, net: 0 };
    index.set(bucket.key, bucket);
    buckets.push(bucket);
  }
  const last = endOfMonth(now);
  transactions.forEach((t) => {
    const d = safeParseDate(t.date);
    if (d > last) return;
    const bucket = index.get(format(d, 'yyyy-MM'));
    if (!bucket) return;
    if (t.type === 'contribution') bucket.income += Number(t.amount) || 0;
    if (t.type === 'expense') bucket.expense += Number(t.amount) || 0;
  });
  buckets.forEach((b) => { b.net = b.income - b.expense; });
  return buckets;
};

/**
 * January to December income/expense buckets for one calendar year.
 * @param {Array<object>} transactions
 * @param {number} year
 * @returns {Array<{ key: string, label: string, income: number, expense: number, net: number }>}
 */
export const yearSeries = (transactions, year) => {
  const buckets = Array.from({ length: 12 }, (_, month) => ({
    key: `${year}-${String(month + 1).padStart(2, '0')}`,
    label: format(new Date(year, month, 1), 'MMM'),
    income: 0,
    expense: 0,
    net: 0,
  }));
  transactions.forEach((t) => {
    if (getRecordYear(t.date) !== year) return;
    // UTC month, to match the year boundary above.
    const bucket = buckets[safeParseDate(t.date).getUTCMonth()];
    if (t.type === 'contribution') bucket.income += Number(t.amount) || 0;
    if (t.type === 'expense') bucket.expense += Number(t.amount) || 0;
  });
  buckets.forEach((b) => { b.net = b.income - b.expense; });
  return buckets;
};

/**
 * Percent change between the last two values; null when not computable.
 * @param {number} current
 * @param {number} previous
 * @returns {number|null}
 */
export const percentChange = (current, previous) => {
  if (!previous) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
};

/**
 * Whether a ledger record is a physical deposit batch subject to dual custody.
 * @param {object} tx
 * @returns {boolean}
 */
export const isCustodyBatch = (tx) => tx?.type === 'batch_deposit' || Array.isArray(tx?.signedUsers);

/**
 * Evaluates a deposit batch with the unchanged dual-custody validator
 * (two distinct signers, entries summing to the batch total).
 * @param {object} tx
 * @returns {{ id: string, total: number, entriesSum: number, entryCount: number, signers: string[], valid: boolean, reason?: string, status: 'reconciled'|'needs_signature'|'discrepancy' }}
 */
export const evaluateBatch = (tx) => {
  const total = Number(tx.amount) || 0;
  const entries = Array.isArray(tx.entries) ? tx.entries : [];
  const signers = Array.isArray(tx.signedUsers) ? tx.signedUsers : [];
  const result = validateBatchDeposit(total, entries, signers);
  const entriesSum = entries.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);
  let status = 'reconciled';
  if (!result.success) {
    const signaturesOk = signers.length === 2 && signers[0] !== signers[1];
    status = signaturesOk ? 'discrepancy' : 'needs_signature';
  }
  return { id: tx.id, tx, total, entriesSum, entryCount: entries.length, signers, valid: result.success, reason: result.reason, status };
};
