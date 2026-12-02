import { deleteShift } from '@/app/actions/shifts';
import { APP_TIME_ZONE, shiftHours } from '@/lib/hours';

type Shift = {
  id: string;
  startedAt: Date;
  endedAt: Date;
  km: { toString(): string } | null;
  note: string;
  job: { name: string };
};

const day = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

export function ShiftList({ shifts }: { shifts: Shift[] }) {
  if (shifts.length === 0) {
    return <p className="text-sm text-neutral-600">No shifts yet. Add your first one above.</p>;
  }

  return (
    <ul className="divide-y divide-neutral-200">
      {shifts.map((shift) => (
        <li key={shift.id} className="flex items-center justify-between gap-4 py-3">
          <div className="min-w-0">
            <p className="font-medium">
              {shift.job.name} · {shiftHours(shift).toFixed(1)} h
              {shift.km !== null && <span className="text-neutral-500"> · {shift.km.toString()} km</span>}
            </p>
            <p className="truncate text-sm text-neutral-600">
              {day.format(shift.startedAt)}, {time.format(shift.startedAt)}–{time.format(shift.endedAt)}
              {shift.note && ` · ${shift.note}`}
            </p>
          </div>
          <form action={deleteShift}>
            <input type="hidden" name="id" value={shift.id} />
            <button
              className="rounded-md px-2 py-1 text-sm text-neutral-500 hover:bg-red-50 hover:text-red-700"
              aria-label={`Delete ${shift.job.name} shift on ${day.format(shift.startedAt)}`}
            >
              Delete
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
