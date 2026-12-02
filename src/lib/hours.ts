// Pure functions for the student work-hours tracker. No database, easy to test.

export const APP_TIME_ZONE = 'Europe/Helsinki';

export type ShiftTimes = { startedAt: Date; endedAt: Date };

export type HoursLimits = { weeklyLimitHours: number; yearlyLimitHours: number };

export type HoursStatus = 'ok' | 'warning' | 'over';

export type HoursSummary = {
  weekHours: number;
  yearHours: number;
  weeklyLimit: number;
  yearlyLimit: number;
  yearHoursLeft: number;
  /** Hours per week you can still average for the rest of the year. */
  hoursPerWeekLeft: number;
  /** Year total if you keep working at your current pace. */
  projectedYearHours: number;
  status: HoursStatus;
};

/** Length of a shift in hours (never negative). */
export function shiftHours({ startedAt, endedAt }: ShiftTimes): number {
  const ms = endedAt.getTime() - startedAt.getTime();
  return Math.max(0, ms / 3_600_000);
}

/** The calendar date of a moment in the given time zone, as "YYYY-MM-DD". */
export function localDate(date: Date, timeZone = APP_TIME_ZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Monday of the week that contains the given "YYYY-MM-DD" date. */
export function weekStart(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const daysSinceMonday = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - daysSinceMonday);
  return d.toISOString().slice(0, 10);
}

/** Day number in the year: 1 Jan = 1. */
export function dayOfYear(dateStr: string): number {
  const d = new Date(`${dateStr}T00:00:00Z`);
  const start = Date.UTC(d.getUTCFullYear(), 0, 1);
  return Math.floor((d.getTime() - start) / 86_400_000) + 1;
}

function daysInYear(year: number): number {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Sums the hours for this week and this year (in the app time zone),
 * and checks them against the limits. The weekly limit is an average,
 * so the status is based on the yearly total and pace.
 */
export function summarizeHours(
  shifts: ShiftTimes[],
  limits: HoursLimits,
  now: Date,
  timeZone = APP_TIME_ZONE,
): HoursSummary {
  const today = localDate(now, timeZone);
  const thisWeek = weekStart(today);
  const thisYear = today.slice(0, 4);

  let weekHours = 0;
  let yearHours = 0;
  for (const shift of shifts) {
    const day = localDate(shift.startedAt, timeZone);
    const hours = shiftHours(shift);
    if (day.slice(0, 4) === thisYear) yearHours += hours;
    if (weekStart(day) === thisWeek) weekHours += hours;
  }

  const totalDays = daysInYear(Number(thisYear));
  const daysPassed = dayOfYear(today);
  const weeksLeft = Math.max((totalDays - daysPassed) / 7, 1 / 7);
  const yearHoursLeft = Math.max(limits.yearlyLimitHours - yearHours, 0);
  const projectedYearHours = (yearHours / daysPassed) * totalDays;

  let status: HoursStatus = 'ok';
  if (yearHours > limits.yearlyLimitHours) status = 'over';
  else if (projectedYearHours > limits.yearlyLimitHours) status = 'warning';

  return {
    weekHours: round1(weekHours),
    yearHours: round1(yearHours),
    weeklyLimit: limits.weeklyLimitHours,
    yearlyLimit: limits.yearlyLimitHours,
    yearHoursLeft: round1(yearHoursLeft),
    hoursPerWeekLeft: round1(yearHoursLeft / weeksLeft),
    projectedYearHours: round1(projectedYearHours),
    status,
  };
}

/** Adds days to a "YYYY-MM-DD" date. */
export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type WeekTotal = { week: string; hours: number };

/** Hours per week for the last `weeks` weeks (oldest first), including the current week. */
export function weeklyTotals(
  shifts: ShiftTimes[],
  now: Date,
  weeks = 8,
  timeZone = APP_TIME_ZONE,
): WeekTotal[] {
  const thisWeek = weekStart(localDate(now, timeZone));
  const totals = new Map<string, number>();
  for (let i = weeks - 1; i >= 0; i--) totals.set(addDays(thisWeek, -7 * i), 0);

  for (const shift of shifts) {
    const week = weekStart(localDate(shift.startedAt, timeZone));
    if (totals.has(week)) totals.set(week, totals.get(week)! + shiftHours(shift));
  }

  return [...totals].map(([week, hours]) => ({ week, hours: round1(hours) }));
}
