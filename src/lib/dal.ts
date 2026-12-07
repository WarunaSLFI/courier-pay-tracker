import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { db } from './db';
import { readSession } from './session';

// Data access layer: every data read checks who is logged in first,
// so a user can only ever see their own data.

export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) redirect('/login');

  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, weeklyLimitHours: true, yearlyLimitHours: true, isDemo: true },
  });
  if (!user) redirect('/login');
  return user;
});

export async function getJobs(userId: string) {
  return db.job.findMany({ where: { userId }, orderBy: [{ isCourier: 'desc' }, { name: 'asc' }] });
}

export async function getShifts(userId: string, since: Date) {
  return db.shift.findMany({
    where: { userId, startedAt: { gte: since } },
    include: { job: { select: { name: true, isCourier: true } } },
    orderBy: { startedAt: 'desc' },
  });
}

/** Costs from `from` (a "YYYY-MM-DD" day) up to, but not including, `to`. */
export async function getCosts(userId: string, from: string, to?: string) {
  const rows = await db.cost.findMany({
    where: {
      userId,
      date: { gte: new Date(`${from}T00:00:00Z`), ...(to ? { lt: new Date(`${to}T00:00:00Z`) } : {}) },
    },
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });
  // Prisma gives a DATE as midnight UTC and money as Decimal; the app works with "YYYY-MM-DD" and numbers.
  return rows.map((c) => ({ ...c, date: c.date.toISOString().slice(0, 10), amount: c.amount.toNumber() }));
}
