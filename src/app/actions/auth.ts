'use server';

import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/lib/db';
import { createSession, deleteSession } from '@/lib/session';

export type AuthState = { error?: string; fields?: { name?: string; email?: string } } | undefined;

const signupSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(60),
  email: z.string().trim().toLowerCase().email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email'),
  password: z.string().min(1, 'Please enter your password'),
});

// Default jobs so a new courier can log shifts straight away.
const STARTER_JOBS = [
  { name: 'Wolt', isCourier: true },
  { name: 'Other job', isCourier: false },
];

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signupSchema.safeParse(Object.fromEntries(formData));
  const fields = { name: String(formData.get('name') ?? ''), email: String(formData.get('email') ?? '') };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };

  const { name, email, password } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) {
    return { error: 'An account with this email already exists', fields };
  }

  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      jobs: { create: STARTER_JOBS },
    },
  });

  await createSession(user.id);
  redirect('/dashboard');
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const fields = { email: String(formData.get('email') ?? '') };
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = user && (await bcrypt.compare(parsed.data.password, user.passwordHash));
  // Same message for unknown email and wrong password, so attackers can't guess accounts.
  if (!ok) return { error: 'Wrong email or password', fields };

  await createSession(user.id);
  redirect('/dashboard');
}

export async function logout() {
  await deleteSession();
  redirect('/login');
}
