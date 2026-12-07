// Sample data for the one-click demo account. Pure functions, no database, so it can be tested.
// The same "now" always gives the same shifts, so the demo looks the same for everyone.

import { APP_TIME_ZONE, addDays, localDate, weekStart } from './hours';

export const DEMO_WEEKS = 16;

export const DEMO_JOBS = [
  { key: 'courier', name: 'Wolt', isCourier: true },
  { key: 'paper', name: 'Newspaper delivery', isCourier: false },
] as const;

export type DemoJobKey = (typeof DEMO_JOBS)[number]['key'];

export type DemoShift = {
  job: DemoJobKey;
  startedAt: Date;
  endedAt: Date;
  pay: number | null;
  km: number | null;
  note: string;
};

const COURIER_NOTES = [
  'Hervanta zone',
  'City centre, rainy evening',
  'Kaleva and Kauppi',
  'Lunch rush',
  'Quiet evening',
  'Pispala hills',
  'Concert night downtown',
  '',
  '',
];

/** Small seeded random number generator (mulberry32): the same seed gives the same numbers. */
function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

/** How many minutes the time zone is ahead of UTC at that moment, e.g. 120 for Helsinki in winter. */
function zoneOffsetMinutes(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(at);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'));
  return Math.round((asUtc - Math.floor(at.getTime() / 60_000) * 60_000) / 60_000);
}

/** The moment it is `minutes` past midnight on a "YYYY-MM-DD" date in the time zone. */
export function zonedTime(date: string, minutes: number, timeZone = APP_TIME_ZONE): Date {
  const [year, month, day] = date.split('-').map(Number);
  const wallClock = Date.UTC(year, month - 1, day, 0, minutes);
  let result = wallClock - zoneOffsetMinutes(new Date(wallClock), timeZone) * 60_000;
  // Near a clock change the first guess can use the wrong offset; one more pass fixes it.
  result = wallClock - zoneOffsetMinutes(new Date(result), timeZone) * 60_000;
  return new Date(result);
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * About 16 weeks of shifts up to `now`: newspaper delivery three early mornings a week and
 * three or four courier evenings. Only shifts that have already ended are included.
 * The two newest courier shifts have no pay yet, to show how the app handles missing pay.
 */
export function demoShifts(now: Date, seed = 2026): DemoShift[] {
  const random = seededRandom(seed);
  const between = (min: number, max: number) => min + random() * (max - min);
  const pickSteps = (min: number, max: number, step: number) =>
    min + Math.floor(random() * ((max - min) / step + 1)) * step;

  const thisMonday = weekStart(localDate(now));
  const shifts: DemoShift[] = [];

  for (let week = DEMO_WEEKS - 1; week >= 0; week--) {
    const monday = addDays(thisMonday, -7 * week);

    // Newspaper delivery: Monday, Wednesday and Friday, 04:30 to about 07:00.
    for (const day of [0, 2, 4]) {
      const date = addDays(monday, day);
      const start = 4 * 60 + 30;
      const length = pickSteps(135, 165, 15);
      shifts.push({
        job: 'paper',
        startedAt: zonedTime(date, start),
        endedAt: zonedTime(date, start + length),
        pay: round2((length / 60) * 13.5),
        km: null,
        note: '',
      });
    }

    // Courier: three or four of Tuesday, Thursday, Friday, Saturday and Sunday evenings.
    const days = [1, 3, 4, 5, 6].filter(() => random() < 0.75).slice(0, 4);
    for (const day of days) {
      const date = addDays(monday, day);
      const start = pickSteps(16 * 60, 18 * 60 + 30, 30);
      const length = pickSteps(180, 330, 30);
      shifts.push({
        job: 'courier',
        startedAt: zonedTime(date, start),
        endedAt: zonedTime(date, start + length),
        pay: round2((length / 60) * between(14, 21)),
        km: round1(between(15, 48)),
        note: COURIER_NOTES[Math.floor(random() * COURIER_NOTES.length)],
      });
    }
  }

  const done = shifts.filter((s) => s.endedAt <= now).sort((a, b) => a.startedAt.getTime() - b.startedAt.getTime());
  for (const shift of done.filter((s) => s.job === 'courier').slice(-2)) shift.pay = null;
  return done;
}

export type DemoCost = { date: string; category: string; amount: number; reimbursed: boolean; note: string };

/**
 * Work costs to go with the demo shifts: fuel every Friday, parking every other Saturday,
 * the phone bill on the 1st of each month and one thermal bag the employer paid back.
 * Only days up to today (Helsinki time).
 */
export function demoCosts(now: Date, seed = 2027): DemoCost[] {
  const random = seededRandom(seed);
  const today = localDate(now);
  const firstMonday = addDays(weekStart(today), -7 * (DEMO_WEEKS - 1));
  const costs: DemoCost[] = [];

  for (let week = 0; week < DEMO_WEEKS; week++) {
    const monday = addDays(firstMonday, 7 * week);
    costs.push({ date: addDays(monday, 4), category: 'fuel', amount: round2(25 + random() * 20), reimbursed: false, note: 'Neste' });
    if (week % 2 === 1) {
      costs.push({ date: addDays(monday, 5), category: 'parking', amount: round2(2 + random() * 4), reimbursed: false, note: 'City centre' });
    }
    for (let day = 0; day < 7; day++) {
      const date = addDays(monday, day);
      if (date.endsWith('-01')) costs.push({ date, category: 'phone', amount: 19.9, reimbursed: false, note: 'Phone and data plan' });
    }
  }
  costs.push({
    date: addDays(firstMonday, 7 * (DEMO_WEEKS - 6) + 2),
    category: 'equipment',
    amount: 39,
    reimbursed: true,
    note: 'Thermal bag',
  });

  return costs.filter((c) => c.date <= today).sort((a, b) => a.date.localeCompare(b.date));
}
