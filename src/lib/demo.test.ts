import { describe, expect, test } from 'vitest';
import { DEMO_WEEKS, demoCosts, demoShifts, zonedTime } from './demo';
import { localDate, shiftHours, weekStart } from './hours';
import { costSchema, shiftSchema } from './schemas';

describe('zonedTime', () => {
  test('uses Helsinki winter and summer time', () => {
    expect(zonedTime('2026-12-07', 4 * 60 + 30).toISOString()).toBe('2026-12-07T02:30:00.000Z'); // UTC+2
    expect(zonedTime('2026-07-01', 17 * 60).toISOString()).toBe('2026-07-01T14:00:00.000Z'); // UTC+3
  });

  test('is right on the days the clocks change', () => {
    expect(zonedTime('2026-03-29', 18 * 60).toISOString()).toBe('2026-03-29T15:00:00.000Z');
    expect(zonedTime('2026-10-25', 18 * 60).toISOString()).toBe('2026-10-25T16:00:00.000Z');
  });
});

describe('demoShifts', () => {
  const now = new Date('2026-12-07T12:00:00Z'); // Monday afternoon in Helsinki
  const shifts = demoShifts(now);

  test('is the same every time for the same moment', () => {
    expect(demoShifts(now)).toEqual(shifts);
  });

  test('only has shifts that have already ended, newest within this week', () => {
    expect(shifts.every((s) => s.endedAt <= now)).toBe(true);
    expect(weekStart(localDate(shifts.at(-1)!.startedAt))).toBe('2026-12-07');
  });

  test(`covers ${DEMO_WEEKS} weeks with a believable number of hours each week`, () => {
    const weeks = new Map<string, number>();
    for (const s of shifts) {
      const week = weekStart(localDate(s.startedAt));
      weeks.set(week, (weeks.get(week) ?? 0) + shiftHours(s));
    }
    expect(weeks.size).toBe(DEMO_WEEKS);
    const fullWeeks = [...weeks.values()].slice(0, -1); // this week has only just started
    for (const hours of fullWeeks) {
      expect(hours).toBeGreaterThanOrEqual(10);
      expect(hours).toBeLessThanOrEqual(30);
    }
  });

  test('every shift would pass the shift form validation, and none overlap', () => {
    for (const s of shifts) {
      const result = shiftSchema.safeParse({
        jobId: s.job,
        startedAt: s.startedAt.toISOString(),
        endedAt: s.endedAt.toISOString(),
        km: s.km === null ? '' : String(s.km),
        pay: s.pay === null ? '' : String(s.pay),
        note: s.note,
      });
      expect(result.success).toBe(true);
    }
    for (let i = 1; i < shifts.length; i++) {
      expect(shifts[i].startedAt.getTime()).toBeGreaterThanOrEqual(shifts[i - 1].endedAt.getTime());
    }
  });

  test('only the two newest courier shifts are missing their pay', () => {
    const courier = shifts.filter((s) => s.job === 'courier');
    expect(courier.slice(-2).map((s) => s.pay)).toEqual([null, null]);
    expect(courier.slice(0, -2).every((s) => s.pay !== null && s.pay > 0)).toBe(true);
    expect(shifts.filter((s) => s.job === 'paper').every((s) => s.pay !== null)).toBe(true);
  });
});

describe('demoCosts', () => {
  const now = new Date('2026-12-07T12:00:00Z');
  const costs = demoCosts(now);

  test('every cost would pass the cost form validation', () => {
    const schema = costSchema('2026-12-07');
    for (const c of costs) {
      const result = schema.safeParse({
        ...c,
        amount: String(c.amount),
        reimbursed: c.reimbursed ? 'on' : undefined,
      });
      expect(result.success).toBe(true);
    }
  });

  test('has fuel every week, a phone bill every month and one cost that was paid back', () => {
    expect(costs.filter((c) => c.category === 'fuel')).toHaveLength(DEMO_WEEKS - 1); // this Friday is still ahead
    expect(costs.filter((c) => c.category === 'phone').map((c) => c.date)).toEqual([
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
    ]);
    expect(costs.filter((c) => c.reimbursed)).toHaveLength(1);
  });
});
