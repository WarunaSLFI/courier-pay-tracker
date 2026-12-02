'use client';

import { useActionState, useEffect, useState } from 'react';
import { addShift, type ShiftState } from '@/app/actions/shifts';

type Job = { id: string; name: string };

const field =
  'w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 sm:text-sm';

// "datetime-local" inputs use local time without a time zone, as "YYYY-MM-DDTHH:mm".
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Default shift: the last 4 hours, ending now (rounded down to 5 minutes).
function defaultTimes() {
  const end = new Date();
  end.setMinutes(end.getMinutes() - (end.getMinutes() % 5), 0, 0);
  const start = new Date(end.getTime() - 4 * 3_600_000);
  return { start: toLocalInput(start), end: toLocalInput(end) };
}

// Turn local input values into ISO strings here, in the browser, so the server gets the exact moment.
function toIso(local: string) {
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function duration(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.round((ms % 3_600_000) / 60_000);
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function ShiftForm({ jobs }: { jobs: Job[] }) {
  const [state, formAction, pending] = useActionState<ShiftState, FormData>(addShift, undefined);
  const [times, setTimes] = useState({ start: '', end: '' });

  // Fill in times after the page loads (the server doesn't know the user's clock),
  // and again after a shift is saved.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTimes(defaultTimes());
  }, [state]);

  function submit(formData: FormData) {
    formData.set('startedAt', toIso(times.start));
    formData.set('endedAt', toIso(times.end));
    formAction(formData);
  }

  const length = duration(times.start, times.end);

  return (
    <form action={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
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
        <input
          type="datetime-local"
          className={field}
          value={times.start}
          onChange={(e) => setTimes((t) => ({ ...t, start: e.target.value }))}
        />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-medium">End</span>
        <input
          type="datetime-local"
          className={field}
          value={times.end}
          onChange={(e) => setTimes((t) => ({ ...t, end: e.target.value }))}
        />
      </label>
      <label className="space-y-1 sm:col-span-2">
        <span className="text-sm font-medium">Note (optional)</span>
        <input name="note" maxLength={200} className={field} placeholder="e.g. Lempäälä zone, rainy evening" />
      </label>

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          disabled={pending}
          className="w-full rounded-md bg-brand-500 px-4 py-2 font-medium text-white hover:bg-brand-600 disabled:opacity-60 sm:w-auto"
        >
          {pending ? 'Saving…' : length ? `Add shift · ${length}` : 'Add shift'}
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
