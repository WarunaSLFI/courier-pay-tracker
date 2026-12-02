import { describe, expect, test } from 'vitest';
import { dayOfYear, localDate, shiftHours, summarizeHours, weekStart } from './hours';

const limits = { weeklyLimitHours: 30, yearlyLimitHours: 1560 };
const shift = (start: string, end: string) => ({ startedAt: new Date(start), endedAt: new Date(end) });

describe('shiftHours', () => {
  test('counts hours between start and end', () => {
    expect(shiftHours(shift('2026-12-01T08:00:00Z', '2026-12-01T12:30:00Z'))).toBe(4.5);
  });

  test('never returns negative hours', () => {
    expect(shiftHours(shift('2026-12-01T12:00:00Z', '2026-12-01T08:00:00Z'))).toBe(0);
  });
});

describe('date helpers', () => {
  test('localDate uses the app time zone (late UTC evening is next day in Helsinki)', () => {
    expect(localDate(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
  });

  test('weekStart returns the Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30'); // Wednesday -> Monday
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday -> Monday
    expect(weekStart('2026-11-30')).toBe('2026-11-30'); // Monday stays
  });

  test('dayOfYear', () => {
    expect(dayOfYear('2026-01-01')).toBe(1);
    expect(dayOfYear('2026-12-31')).toBe(365);
  });
});

describe('summarizeHours', () => {
  const now = new Date('2026-12-02T12:00:00Z'); // Wednesday

  test('adds up this week and this year, ignoring other years', () => {
    const summary = summarizeHours(
      [
        shift('2026-12-01T08:00:00Z', '2026-12-01T12:00:00Z'), // this week, 4 h
        shift('2026-11-20T08:00:00Z', '2026-11-20T10:00:00Z'), // earlier this year, 2 h
        shift('2025-12-20T08:00:00Z', '2025-12-20T18:00:00Z'), // last year, ignored
      ],
      limits,
      now,
    );
    expect(summary.weekHours).toBe(4);
    expect(summary.yearHours).toBe(6);
    expect(summary.yearHoursLeft).toBe(1554);
    expect(summary.status).toBe('ok');
  });

  test('warns when the current pace goes over the yearly limit', () => {
    // 1,500 h by early December -> pace is above 1,560 h for the year
    const shifts = Array.from({ length: 150 }, (_, i) => {
      const day = new Date(Date.UTC(2026, 0, 1 + i * 2, 6));
      return { startedAt: day, endedAt: new Date(day.getTime() + 10 * 3_600_000) };
    });
    const summary = summarizeHours(shifts, limits, now);
    expect(summary.yearHours).toBe(1500);
    expect(summary.status).toBe('warning');
  });

  test('is "over" once the yearly limit is passed', () => {
    const big = shift('2026-02-01T00:00:00Z', '2026-04-08T00:00:00Z'); // 1,608 h
    expect(summarizeHours([big], limits, now).status).toBe('over');
  });
});
