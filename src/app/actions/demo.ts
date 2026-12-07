'use server';

import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { db } from '@/lib/db';
import { DEMO_JOBS, demoCosts, demoShifts, type DemoJobKey } from '@/lib/demo';
import { createSession, deleteSession, readSession } from '@/lib/session';

// Every "Try the demo" click gets its own account with the same sample shifts, so visitors
// can add, edit and delete freely without changing anything for anyone else.
const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000;
const DEMO_SESSION_DAYS = 1;
// Upper limit on demo accounts at any time, so the demo can't fill the database.
const MAX_DEMO_ACCOUNTS = 50;

async function removeOldDemoAccounts() {
  await db.user.deleteMany({ where: { isDemo: true, createdAt: { lt: new Date(Date.now() - DEMO_LIFETIME_MS) } } });

  const oldest = await db.user.findMany({
    where: { isDemo: true },
    orderBy: { createdAt: 'desc' },
    skip: MAX_DEMO_ACCOUNTS - 1,
    select: { id: true },
  });
  if (oldest.length > 0) await db.user.deleteMany({ where: { id: { in: oldest.map((u) => u.id) }, isDemo: true } });
}

export async function startDemo() {
  await removeOldDemoAccounts();

  const user = await db.user.create({
    data: {
      name: 'Aino Demo',
      email: `demo-${randomUUID()}@demo.invalid`,
      // Nobody knows this password: the demo account is only reachable through this button.
      passwordHash: await bcrypt.hash(randomUUID(), 10),
      isDemo: true,
      jobs: { create: DEMO_JOBS.map(({ name, isCourier }) => ({ name, isCourier })) },
    },
    include: { jobs: true },
  });

  const jobIds = Object.fromEntries(
    DEMO_JOBS.map(({ key, name }) => [key, user.jobs.find((job) => job.name === name)!.id]),
  ) as Record<DemoJobKey, string>;

  const now = new Date();
  await db.shift.createMany({
    data: demoShifts(now).map(({ job, ...shift }) => ({ ...shift, userId: user.id, jobId: jobIds[job] })),
  });
  await db.cost.createMany({
    data: demoCosts(now).map(({ date, ...cost }) => ({ ...cost, date: new Date(`${date}T00:00:00Z`), userId: user.id })),
  });

  await createSession(user.id, DEMO_SESSION_DAYS);
  redirect('/dashboard');
}

/** Deletes the visitor's demo account straight away and takes them to sign-up. */
export async function leaveDemo() {
  const session = await readSession();
  if (session) await db.user.deleteMany({ where: { id: session.userId, isDemo: true } });
  await deleteSession();
  redirect('/signup');
}
