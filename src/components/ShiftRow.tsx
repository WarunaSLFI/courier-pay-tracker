'use client';

import { useRef, useState, type ReactNode } from 'react';
import { deleteShift } from '@/app/actions/shifts';
import { ShiftForm, type EditableShift, type Job } from './ShiftForm';

type Props = {
  shift: EditableShift;
  jobs: Job[];
  /** e.g. "Wolt shift on Mon 1 Dec", for the button labels. */
  label: string;
  /** The shift as it is shown in the list (rendered on the server). */
  children: ReactNode;
};

/** One shift in the list, with Edit and Delete. Edit swaps the row for the shift form. */
export function ShiftRow({ shift, jobs, label, children }: Props) {
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  function done(wasSaved: boolean) {
    setEditing(false);
    setSaved(wasSaved);
    // Back to where the user was, once the row is shown again.
    requestAnimationFrame(() => editButton.current?.focus());
  }

  if (editing) {
    return (
      <li className="py-3">
        <ShiftForm jobs={jobs} shift={shift} label={label} onDone={done} />
      </li>
    );
  }

  return (
    <li className="flex items-start justify-between gap-3 py-3">
      <div className="min-w-0 space-y-1">
        {children}
        <p role="status" className="text-sm text-brand-700">
          {saved ? 'Changes saved ✓' : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          ref={editButton}
          type="button"
          onClick={() => {
            setSaved(false);
            setEditing(true);
          }}
          className="rounded-md px-2 py-1 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
          aria-label={`Edit ${label}`}
        >
          Edit
        </button>
        <form action={deleteShift}>
          <input type="hidden" name="id" value={shift.id} />
          <button
            className="rounded-md px-2 py-1 text-sm text-neutral-500 hover:bg-red-50 hover:text-red-700"
            aria-label={`Delete ${label}`}
          >
            Delete
          </button>
        </form>
      </div>
    </li>
  );
}
