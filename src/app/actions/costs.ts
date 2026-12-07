'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/dal';
import { db } from '@/lib/db';
import { localDate } from '@/lib/hours';
import { costSchema } from '@/lib/schemas';

export type CostState = { error?: string; ok?: boolean } | undefined;

export async function addCost(_prev: CostState, formData: FormData): Promise<CostState> {
  const user = await getCurrentUser();
  const parsed = costSchema(localDate(new Date())).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { date, ...cost } = parsed.data;
  await db.cost.create({ data: { ...cost, date: new Date(`${date}T00:00:00Z`), userId: user.id } });
  revalidatePath('/dashboard');
  return { ok: true };
}

export async function deleteCost(formData: FormData) {
  const user = await getCurrentUser();
  const id = String(formData.get('id') ?? '');
  // deleteMany with userId: only deletes the cost if it belongs to this user.
  await db.cost.deleteMany({ where: { id, userId: user.id } });
  revalidatePath('/dashboard');
}
