'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/dal';
import { db } from '@/lib/db';

export type ShiftState = { error?: string; ok?: boolean } | undefined;

const MAX_SHIFT_HOURS = 16;

const shiftSchema = z
  .object({
    jobId: z.string().min(1, 'Choose a job'),
    // Sent by the browser as ISO strings (converted from the user's local time)
    startedAt: z.coerce.date({ message: 'Enter a valid start time' }),
    endedAt: z.coerce.date({ message: 'Enter a valid end time' }),
    km: z
      .union([z.literal(''), z.coerce.number().min(0).max(2000)])
      .transform((v) => (v === '' ? null : v)),
    note: z.string().trim().max(200).default(''),
  })
  .refine((s) => s.endedAt > s.startedAt, { message: 'The shift must end after it starts' })
  .refine((s) => s.endedAt.getTime() - s.startedAt.getTime() <= MAX_SHIFT_HOURS * 3_600_000, {
    message: `A shift can be at most ${MAX_SHIFT_HOURS} hours`,
  });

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
