'use client';

import { useActionState, useEffect, useRef } from 'react';
import { addShift, type ShiftState } from '@/app/actions/shifts';

type Job = { id: string; name: string };

const field =
  'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100';

// "datetime-local" inputs give local time without a time zone.
// We turn them into ISO strings here, in the browser, so the server gets the exact moment.
function toIso(local: FormDataEntryValue | null) {
  const d = new Date(String(local ?? ''));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

export function ShiftForm({ jobs }: { jobs: Job[] }) {
  const [state, formAction, pending] = useActionState<ShiftState, FormData>(addShift, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form after a shift is saved.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  function submit(formData: FormData) {
    formData.set('startedAt', toIso(formData.get('startLocal')));
    formData.set('endedAt', toIso(formData.get('endLocal')));
    formAction(formData);
  }

  return (
    <form ref={formRef} action={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
      <label className="space-y-1">
        <span className="text-sm font-medium">Job</span>
        <select name="jobId" className={field} defaultValue={jobs[0]?.id}>
          {jobs.map((job) => (
            <option key={job.id} value={job.id}>
              {job.name}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">Km driven (optional)</span>
        <input name="km" type="number" min="0" step="0.1" inputMode="decimal" className={field} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">Start</span>
        <input name="startLocal" type="datetime-local" className={field} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">End</span>
        <input name="endLocal" type="datetime-local" className={field} />
      </label>
      <label className="space-y-1 sm:col-span-2">
        <span className="text-sm font-medium">Note (optional)</span>
        <input name="note" maxLength={200} className={field} placeholder="e.g. Lempäälä zone, rainy evening" />
      </label>

      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          disabled={pending}
          className="rounded-md bg-brand-500 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {pending ? 'Saving…' : 'Add shift'}
        </button>
        {state?.error && (
          <p role="alert" className="text-sm text-red-700">
            {state.error}
          </p>
        )}
        {state?.ok && !pending && <p className="text-sm text-brand-700">Shift saved ✓</p>}
      </div>
    </form>
  );
}
