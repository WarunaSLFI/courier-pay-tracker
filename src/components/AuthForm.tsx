'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login, signup, type AuthState } from '@/app/actions/auth';

type Props = { mode: 'login' | 'signup' };

const inputClass =
  'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

export function AuthForm({ mode }: Props) {
  const isSignup = mode === 'signup';
  const [state, action, pending] = useActionState<AuthState, FormData>(isSignup ? signup : login, undefined);

  return (
    <form action={action} className="space-y-4" noValidate>
      {isSignup && (
        <label className="block space-y-1">
          <span className="text-sm font-medium">Name</span>
          <input name="name" autoComplete="name" defaultValue={state?.fields?.name} className={inputClass} />
        </label>
      )}
      <label className="block space-y-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" autoComplete="email" defaultValue={state?.fields?.email} className={inputClass} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          className={inputClass}
        />
        {isSignup && <span className="text-xs text-neutral-500">At least 8 characters</span>}
      </label>

      {state?.error && (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="w-full rounded-md bg-brand-500 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-60"
      >
        {pending ? 'Please wait…' : isSignup ? 'Create account' : 'Log in'}
      </button>

      <p className="text-center text-sm text-neutral-600">
        {isSignup ? 'Already have an account? ' : 'New here? '}
        <Link href={isSignup ? '/login' : '/signup'} className="font-medium text-brand-600 hover:underline">
          {isSignup ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
