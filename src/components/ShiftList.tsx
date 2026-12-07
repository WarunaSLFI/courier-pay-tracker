import { deleteShift } from '@/app/actions/shifts';
import { APP_TIME_ZONE, addDays, localDate, shiftHours, weekStart } from '@/lib/hours';
import { formatEuro, hourlyRate, payTotals } from '@/lib/pay';

type Shift = {
  id: string;
  startedAt: Date;
  endedAt: Date;
  km: { toString(): string } | null;
  pay: number | null;
  note: string;
  job: { name: string; isCourier: boolean };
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
const short = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

function weekTitle(monday: string) {
  const start = new Date(`${monday}T00:00:00Z`);
  const end = new Date(`${addDays(monday, 6)}T00:00:00Z`);
  return `${short.format(start)} – ${short.format(end)}`;
}

/** "€64.50 · €16.13/h" */
function ShiftPay({ pay, hours }: { pay: number; hours: number }) {
  const rate = hourlyRate(pay, hours);
  return (
    <span className="text-sm text-neutral-700">
      {formatEuro(pay)}
      {rate !== null && <span className="text-neutral-500"> · {formatEuro(rate)}/h</span>}
    </span>
  );
}

/** Shifts grouped by week (newest first), each week with its total. */
export function ShiftList({ shifts }: { shifts: Shift[] }) {
  if (shifts.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">
        No shifts yet. Add your first one above.
      </p>
    );
  }

  const groups = new Map<string, Shift[]>();
  for (const shift of shifts) {
    const week = weekStart(localDate(shift.startedAt));
    groups.set(week, [...(groups.get(week) ?? []), shift]);
  }

  return (
    <div className="space-y-5">
      {[...groups].map(([week, items]) => {
        const total = items.reduce((sum, s) => sum + shiftHours(s), 0);
        const weekPay = payTotals(items);
        return (
          <div key={week}>
            <div className="flex items-baseline justify-between border-b border-neutral-200 pb-1">
              <h3 className="text-sm font-medium text-neutral-700">{weekTitle(week)}</h3>
              <span className="text-sm font-medium">
                {total.toFixed(1)} h
                {weekPay.shiftsWithoutPay < items.length && <span className="text-neutral-600"> · {formatEuro(weekPay.pay)}</span>}
              </span>
            </div>
            <ul className="divide-y divide-neutral-100">
              {items.map((shift) => (
                <li key={shift.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-sm px-1.5 py-0.5 text-xs font-medium ${
                          shift.job.isCourier ? 'bg-brand-50 text-brand-700' : 'bg-neutral-100 text-neutral-700'
                        }`}
                      >
                        {shift.job.name}
                      </span>
                      <span className="font-medium">{shiftHours(shift).toFixed(1)} h</span>
                      {shift.pay !== null && <ShiftPay pay={shift.pay} hours={shiftHours(shift)} />}
                      {shift.km !== null && (
                        <span className="text-sm text-neutral-500">{shift.km.toString()} km</span>
                      )}
                    </div>
                    <p className="text-sm text-neutral-600">
                      {day.format(shift.startedAt)}, {time.format(shift.startedAt)}–{time.format(shift.endedAt)}
                    </p>
                    {shift.note && <p className="break-words text-sm text-neutral-500">{shift.note}</p>}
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
          </div>
        );
      })}
    </div>
  );
}
