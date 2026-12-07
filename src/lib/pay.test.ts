import { describe, expect, test } from 'vitest';
import { costTotal, formatEuro, hourlyRate, payTotals, summarizePay } from './pay';

const shift = (start: string, end: string, pay: number | null) => ({
  startedAt: new Date(start),
  endedAt: new Date(end),
  pay,
});

describe('hourlyRate', () => {
  test('divides pay by hours and rounds to cents', () => {
    expect(hourlyRate(64.5, 4)).toBe(16.13);
    expect(hourlyRate(100, 3)).toBe(33.33);
  });

  test('is null when there are no hours', () => {
    expect(hourlyRate(50, 0)).toBeNull();
    expect(hourlyRate(50, Number.NaN)).toBeNull();
  });
});

describe('payTotals', () => {
  test('adds pay in whole cents, with no floating point drift', () => {
    const totals = payTotals([
      shift('2026-12-01T08:00:00Z', '2026-12-01T09:00:00Z', 0.1),
      shift('2026-12-01T10:00:00Z', '2026-12-01T11:00:00Z', 0.2),
    ]);
    expect(totals.pay).toBe(0.3);
  });

  test('leaves shifts without pay out of the hourly rate and counts them', () => {
    const totals = payTotals([
      shift('2026-12-01T08:00:00Z', '2026-12-01T12:00:00Z', 60), // 4 h, €60
      shift('2026-12-02T08:00:00Z', '2026-12-02T10:00:00Z', 30), // 2 h, €30
      shift('2026-12-03T08:00:00Z', '2026-12-03T18:00:00Z', null), // 10 h, no pay yet
    ]);
    expect(totals).toEqual({ pay: 90, paidHours: 6, shiftsWithoutPay: 1, perHour: 15, costs: 0, perHourAfterCosts: 15 });
  });

  test('a shift that paid nothing still counts its hours', () => {
    const totals = payTotals([
      shift('2026-12-01T08:00:00Z', '2026-12-01T10:00:00Z', 40),
      shift('2026-12-01T12:00:00Z', '2026-12-01T14:00:00Z', 0), // quiet evening, no orders
    ]);
    expect(totals.perHour).toBe(10);
  });

  test('has no hourly rate when nothing has pay', () => {
    expect(payTotals([shift('2026-12-01T08:00:00Z', '2026-12-01T10:00:00Z', null)])).toEqual({
      pay: 0,
      paidHours: 0,
      shiftsWithoutPay: 1,
      perHour: null,
      costs: 0,
      perHourAfterCosts: null,
    });
    expect(payTotals([]).perHour).toBeNull();
  });
});

describe('summarizePay', () => {
  const now = new Date('2026-12-02T12:00:00Z'); // Wednesday

  test('splits pay into this week and this year in Helsinki time', () => {
    const summary = summarizePay(
      [
        shift('2026-12-01T08:00:00Z', '2026-12-01T12:00:00Z', 64), // this week
        // Sunday 22:30 UTC is already Monday in Helsinki, so this is this week too
        shift('2026-11-29T22:30:00Z', '2026-11-30T00:30:00Z', 26),
        shift('2026-11-20T08:00:00Z', '2026-11-20T10:00:00Z', 30), // earlier this year
        shift('2025-12-20T08:00:00Z', '2025-12-20T18:00:00Z', 200), // last year, ignored
      ],
      now,
    );
    expect(summary.week).toMatchObject({ pay: 90, paidHours: 6, perHour: 15 });
    expect(summary.year).toMatchObject({ pay: 120, paidHours: 8, perHour: 15 });
  });
});

describe('formatEuro', () => {
  test('shows euros with two decimals', () => {
    expect(formatEuro(64.5)).toBe('€64.50');
    expect(formatEuro(1234)).toBe('€1,234.00');
  });
});

describe('payTotals rounding', () => {
  test('hours are rounded to one decimal like the hour cards, the rate uses exact hours', () => {
    // 1 h 20 min = 1.333… h
    const totals = payTotals([shift('2026-12-01T08:00:00Z', '2026-12-01T09:20:00Z', 20)]);
    expect(totals.paidHours).toBe(1.3);
    expect(totals.perHour).toBe(15);
  });
});

describe('costs', () => {
  test('only costs that were not reimbursed count, added in cents', () => {
    expect(
      costTotal([
        { date: '2026-12-01', amount: 0.1, reimbursed: false },
        { date: '2026-12-01', amount: 0.2, reimbursed: false },
        { date: '2026-12-02', amount: 50, reimbursed: true },
      ]),
    ).toBe(0.3);
  });

  test('the rate after costs takes the costs off the pay, over the same hours', () => {
    const totals = payTotals([shift('2026-12-01T08:00:00Z', '2026-12-01T12:00:00Z', 64)], 12);
    expect(totals).toMatchObject({ pay: 64, perHour: 16, costs: 12, perHourAfterCosts: 13 });
  });

  test('costs bigger than the pay give a negative rate, not a hidden one', () => {
    const totals = payTotals([shift('2026-12-01T08:00:00Z', '2026-12-01T10:00:00Z', 20)], 30);
    expect(totals.perHourAfterCosts).toBe(-5);
  });

  test('without paid shifts there is no rate after costs either', () => {
    expect(payTotals([], 25)).toMatchObject({ costs: 25, perHour: null, perHourAfterCosts: null });
  });

  test('summarizePay puts costs in this week and this year by their date', () => {
    const now = new Date('2026-12-02T12:00:00Z'); // Wednesday
    const summary = summarizePay([shift('2026-12-01T08:00:00Z', '2026-12-01T12:00:00Z', 64)], now, {
      costs: [
        { date: '2026-11-30', amount: 8, reimbursed: false }, // Monday this week
        { date: '2026-11-29', amount: 20, reimbursed: false }, // Sunday last week
        { date: '2026-12-01', amount: 15, reimbursed: true }, // paid back
        { date: '2025-12-30', amount: 99, reimbursed: false }, // last year
      ],
    });
    expect(summary.week).toMatchObject({ costs: 8, perHourAfterCosts: 14 });
    expect(summary.year).toMatchObject({ costs: 28, perHourAfterCosts: 9 });
  });
});
