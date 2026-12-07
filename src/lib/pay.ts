// Pure functions for pay and €/hour. No database, easy to test.
// Amounts are added up in whole cents, so 0.10 + 0.20 is exactly 0.30.

import { APP_TIME_ZONE, localDate, shiftHours, weekStart, type ShiftTimes } from './hours';

export type PaidShift = ShiftTimes & { pay: number | null };

/** A work cost on a "YYYY-MM-DD" day. Reimbursed costs were paid back, so they don't lower the pay. */
export type CostItem = { date: string; amount: number; reimbursed: boolean };

export type PayTotals = {
  /** Pay before tax from the shifts that have it. */
  pay: number;
  /** Hours of the shifts that have pay, rounded like the other hour totals. */
  paidHours: number;
  /** Shifts in the period that have no pay entered yet. */
  shiftsWithoutPay: number;
  /** Pay per hour on shift, or null when no shift in the period has pay. */
  perHour: number | null;
  /** Costs in the period that were not reimbursed. */
  costs: number;
  /** (Pay − costs) per hour on shift, or null when no shift in the period has pay. */
  perHourAfterCosts: number | null;
};

export type PaySummary = { week: PayTotals; year: PayTotals };

const toCents = (euros: number) => Math.round(euros * 100);
const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Pay per hour, rounded to cents. Null when there are no hours to divide by. */
export function hourlyRate(pay: number, hours: number): number | null {
  if (!(hours > 0)) return null;
  return round2(pay / hours);
}

/**
 * Adds up pay and the hours it was earned in. Shifts without pay are counted
 * separately, so they don't pull the hourly rate down. `costs` (euros) are taken
 * off the pay for the rate after costs.
 */
export function payTotals(shifts: PaidShift[], costs = 0): PayTotals {
  let cents = 0;
  let paidHours = 0;
  let shiftsWithoutPay = 0;

  for (const shift of shifts) {
    if (shift.pay === null) {
      shiftsWithoutPay++;
      continue;
    }
    cents += toCents(shift.pay);
    paidHours += shiftHours(shift);
  }

  const pay = cents / 100;
  const costCents = toCents(costs);
  const perHour = hourlyRate(pay, paidHours);
  return {
    pay,
    paidHours: round1(paidHours),
    shiftsWithoutPay,
    perHour,
    costs: costCents / 100,
    perHourAfterCosts: perHour === null ? null : hourlyRate((cents - costCents) / 100, paidHours),
  };
}

/** Costs that lower the pay: the ones not reimbursed, added up in cents. */
export function costTotal(costs: CostItem[]): number {
  return costs.reduce((sum, c) => (c.reimbursed ? sum : sum + toCents(c.amount)), 0) / 100;
}

/** Pay and costs this week and this year, using the same week and year boundaries as the hours. */
export function summarizePay(
  shifts: PaidShift[],
  now: Date,
  { costs = [], timeZone = APP_TIME_ZONE }: { costs?: CostItem[]; timeZone?: string } = {},
): PaySummary {
  const today = localDate(now, timeZone);
  const thisWeek = weekStart(today);
  const thisYear = today.slice(0, 4);

  const year = shifts.filter((s) => localDate(s.startedAt, timeZone).startsWith(thisYear));
  const week = shifts.filter((s) => weekStart(localDate(s.startedAt, timeZone)) === thisWeek);
  const yearCosts = costs.filter((c) => c.date.startsWith(thisYear));
  const weekCosts = costs.filter((c) => weekStart(c.date) === thisWeek);

  return { week: payTotals(week, costTotal(weekCosts)), year: payTotals(year, costTotal(yearCosts)) };
}

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

/** "€64.50" */
export function formatEuro(amount: number): string {
  return euro.format(amount);
}
