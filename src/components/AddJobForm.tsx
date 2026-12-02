'use client';

import { useActionState } from 'react';
import { addJob, type ShiftState } from '@/app/actions/shifts';

export function AddJobForm() {
  const [state, action, pending] = useActionState<ShiftState, FormData>(addJob, undefined);

  return (
    <form action={action} className="flex flex-wrap items-center gap-2" noValidate>
      <input
        name="name"
        maxLength={40}
        placeholder="Add another job, e.g. Newspaper delivery"
        className="min-w-0 flex-1 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-brand-500"
      />
      <button
        disabled={pending}
        className="rounded-md border border-brand-500 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50 disabled:opacity-60"
      >
        Add job
      </button>
      {state?.error && <p className="w-full text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
