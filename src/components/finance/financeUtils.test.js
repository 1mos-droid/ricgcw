import { describe, it, expect } from 'vitest';
import { validateBatchDeposit } from '../../utils/dualCustody';
import {
  evaluateBatch, filterTransactions, formatGHS, formatGHSCompact, getRangeLabel, getTxTypeMeta, isCustodyBatch, monthlySeries, percentChange, summarise, yearSeries,
} from './financeUtils';

const now = new Date('2026-12-20T12:00:00Z');
const tx = [
  { id: '1', type: 'contribution', amount: 100, category: 'Mallam', date: '2026-12-10T00:00:00Z', description: 'Offering', givingType: 'offering' },
  { id: '2', type: 'expense', amount: 40, category: 'Mallam', date: '2026-12-12T00:00:00Z', description: 'Fuel' },
  { id: '3', type: 'contribution', amount: 250, category: 'Langma', date: '2026-11-05T00:00:00Z', description: 'Tithe', givingType: 'tithe' },
  { id: '4', type: 'batch_deposit', amount: 300, category: 'Mallam', date: '2026-01-05T00:00:00Z', entries: [{ amount: 300 }], signedUsers: ['a@x.org', 'b@x.org'] },
];

describe('financeUtils', () => {
  it('filters by branch (category), type tab, range, fund and search', () => {
    expect(filterTransactions(tx, { branch: 'Mallam', now }).map((t) => t.id)).toEqual(['1', '2', '4']);
    expect(filterTransactions(tx, { type: 'income', now }).map((t) => t.id)).toEqual(['1', '3']);
    expect(filterTransactions(tx, { type: 'expense', now }).map((t) => t.id)).toEqual(['2']);
    expect(filterTransactions(tx, { range: 'month', now }).map((t) => t.id)).toEqual(['1', '2']);
    expect(filterTransactions(tx, { fund: 'tithe', now }).map((t) => t.id)).toEqual(['3']);
    expect(filterTransactions(tx, { query: 'fuel', now }).map((t) => t.id)).toEqual(['2']);
  });

  it('summarises income and expense only', () => {
    expect(summarise(tx)).toMatchObject({ income: 350, expense: 40, balance: 310, incomeCount: 2, expenseCount: 1 });
  });

  it('starts each calendar year from zero and keeps past years intact', () => {
    const ledger = [
      ...tx,
      { id: '5', type: 'contribution', amount: 70, category: 'Mallam', date: '2026-12-31T23:30:00Z' },
      { id: '6', type: 'contribution', amount: 900, category: 'Mallam', date: '2027-01-01T00:00:00Z' },
      { id: '7', type: 'contribution', amount: 5, category: 'Mallam' },
    ];
    expect(summarise(filterTransactions(ledger, { range: 'year:2027' })).income).toBe(900);
    expect(summarise(filterTransactions(ledger, { range: 'year:2026' }))).toMatchObject({ income: 420, expense: 40 });
    expect(summarise(filterTransactions(ledger, { range: 'year:2028' })).income).toBe(0);
    expect(summarise(filterTransactions(ledger, { range: 'all' })).income).toBe(1325);
  });

  it('builds January to December buckets for one year', () => {
    const series = yearSeries([...tx, { type: 'contribution', amount: 9, date: '2027-01-01T00:00:00Z' }], 2026);
    expect(series).toHaveLength(12);
    expect(series[0]).toMatchObject({ key: '2026-01', label: 'Jan', income: 0 });
    expect(series[10].income).toBe(250);
    expect(series[11]).toMatchObject({ income: 100, expense: 40, net: 60 });
  });

  it('labels periods', () => {
    expect(getRangeLabel('year:2026')).toBe('2026');
    expect(getRangeLabel('30d')).toBe('Last 30 days');
  });

  it('builds monthly buckets oldest first', () => {
    const series = monthlySeries(tx, { months: 2, now });
    expect(series.map((b) => b.key)).toEqual(['2026-11', '2026-12']);
    expect(series[0]).toMatchObject({ income: 250, expense: 0, net: 250 });
    expect(series[1]).toMatchObject({ income: 100, expense: 40, net: 60 });
  });

  it('formats cedis with optional sign', () => {
    expect(formatGHS(1250)).toBe('GHC 1,250');
    expect(formatGHS(40, { sign: true })).toBe('+GHC 40');
    expect(formatGHS(-40, { sign: true })).toBe('−GHC 40');
    expect(formatGHS(226.5)).toBe('GHC 226.50');
    expect(formatGHS(99.999)).toBe('GHC 100');
    expect(formatGHSCompact(380)).toBe('GHC 380');
    expect(formatGHSCompact(81887.4)).toBe('GHC 81.9k');
    expect(formatGHSCompact(333211)).toBe('GHC 333k');
    expect(formatGHSCompact(999700)).toBe('GHC 1M');
    expect(formatGHSCompact(-2500000)).toBe('−GHC 2.5M');
  });

  it('maps types to labels', () => {
    expect(getTxTypeMeta('contribution').label).toBe('Income');
    expect(getTxTypeMeta('expense').direction).toBe(-1);
    expect(getTxTypeMeta('batch_deposit').direction).toBe(0);
  });

  it('percentChange guards a zero baseline', () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(10, 0)).toBeNull();
  });
});

describe('evaluateBatch matches validateBatchDeposit exactly', () => {
  const cases = [
    { id: 'ok', amount: 300, entries: [{ amount: 100 }, { amount: 200 }], signedUsers: ['a@x.org', 'b@x.org'] },
    { id: 'one-signer', amount: 300, entries: [{ amount: 300 }], signedUsers: ['a@x.org'] },
    { id: 'same-signer', amount: 300, entries: [{ amount: 300 }], signedUsers: ['a@x.org', 'a@x.org'] },
    { id: 'three-signers', amount: 300, entries: [{ amount: 300 }], signedUsers: ['a', 'b', 'c'] },
    { id: 'mismatch', amount: 300, entries: [{ amount: 250 }], signedUsers: ['a@x.org', 'b@x.org'] },
    { id: 'none', amount: 0, type: 'batch_deposit' },
  ];

  it.each(cases)('$id', (batch) => {
    const expected = validateBatchDeposit(Number(batch.amount) || 0, batch.entries || [], batch.signedUsers || []);
    const result = evaluateBatch(batch);
    expect(result.valid).toBe(expected.success);
    expect(result.reason).toBe(expected.reason);
  });

  it('classifies status', () => {
    expect(evaluateBatch(cases[0]).status).toBe('reconciled');
    expect(evaluateBatch(cases[1]).status).toBe('needs_signature');
    expect(evaluateBatch(cases[2]).status).toBe('needs_signature');
    expect(evaluateBatch(cases[4]).status).toBe('discrepancy');
    expect(evaluateBatch(cases[4])).toMatchObject({ total: 300, entriesSum: 250 });
  });

  it('detects custody batches', () => {
    expect(isCustodyBatch(tx[3])).toBe(true);
    expect(isCustodyBatch(tx[0])).toBe(false);
  });
});
