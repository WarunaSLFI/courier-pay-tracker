'use client';

import { useActionState, useEffect, useState } from 'react';
import { addCost, type CostState } from '@/app/actions/costs';
import { COST_CATEGORIES } from '@/lib/costs';

const field =
  'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:text-sm';

/** Today on the user's clock, as a date input needs it ("YYYY-MM-DD"). */
function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function CostForm() {
  const [state, formAction, pending] = useActionState<CostState, FormData>(addCost, undefined);
  const [date, setDate] = useState('');

  // The server doesn't know the user's day, so the date is filled in after the page loads.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDate(today());
  }, [state]);

  return (
    <form action={formAction} aria-label="Add a cost" className="grid gap-3 sm:grid-cols-2" noValidate>
      <label className="space-y-1">
        <span className="text-sm font-medium">Date</span>
        <input name="date" type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">Category</span>
        <select name="category" className={field} defaultValue="fuel">
          {Object.entries(COST_CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">Amount, €</span>
        <input name="amount" type="number" min="0.01" step="0.01" inputMode="decimal" className={field} placeholder="e.g. 42.50" />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">Note (optional)</span>
        <input name="note" maxLength={200} className={field} placeholder="e.g. Neste, Hervanta" />
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input name="reimbursed" type="checkbox" className="h-4 w-4 accent-brand-500" />
        Paid back by the employer (shown, but not taken off your pay)
      </label>

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          disabled={pending}
          className="w-full rounded-md bg-brand-500 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-60 sm:w-auto"
        >
          {pending ? 'Saving…' : 'Add cost'}
        </button>
        {state?.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state?.ok && !pending && <p className="text-sm text-brand-700">Cost saved ✓</p>}
      </div>
    </form>
  );
}
