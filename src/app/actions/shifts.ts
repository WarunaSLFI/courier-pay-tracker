'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/dal';
import { db } from '@/lib/db';
import { shiftSchema } from '@/lib/schemas';

export type ShiftState = { error?: string; ok?: boolean } | undefined;

export async function addShift(_prev: ShiftState, formData: FormData): Promise<ShiftState> {
  const user = await getCurrentUser();
  const parsed = shiftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // The job must belong to this user.
  const job = await db.job.findFirst({ where: { id: parsed.data.jobId, userId: user.id } });
  if (!job) return { error: 'Choose a job' };

  await db.shift.create({ data: { ...parsed.data, userId: user.id } });
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function updateShift(_prev: ShiftState, formData: FormData): Promise<ShiftState> {
  const user = await getCurrentUser();
  const id = String(formData.get('id') ?? '');
  const parsed = shiftSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  // The job must belong to this user.
  const job = await db.job.findFirst({ where: { id: parsed.data.jobId, userId: user.id } });
  if (!job) return { error: 'Choose a job' };

  // updateMany with userId: only changes the shift if it belongs to this user (same check as delete).
  const { count } = await db.shift.updateMany({ where: { id, userId: user.id }, data: parsed.data });
  if (count === 0) return { error: 'This shift no longer exists' };

  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteShift(formData: FormData) {
  const user = await getCurrentUser();
  const id = String(formData.get('id') ?? '');
  // deleteMany with userId: only deletes the shift if it belongs to this user.
  await db.shift.deleteMany({ where: { id, userId: user.id } });
  revalidatePath('/dashboard');
}

const jobSchema = z.object({ name: z.string().trim().min(1, 'Enter a job name').max(40) });

export async function addJob(_prev: ShiftState, formData: FormData): Promise<ShiftState> {
  const user = await getCurrentUser();
  const parsed = jobSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const exists = await db.job.findFirst({ where: { userId: user.id, name: parsed.data.name } });
  if (exists) return { error: 'You already have a job with this name' };

  await db.job.create({ data: { userId: user.id, name: parsed.data.name } });
  revalidatePath('/dashboard');
  return { ok: true };
}
