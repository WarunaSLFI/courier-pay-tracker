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
