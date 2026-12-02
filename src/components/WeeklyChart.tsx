import type { WeekTotal } from '@/lib/hours';

const label = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** Bar chart of hours per week, with a line at the weekly limit. Plain HTML, no chart library. */
export function WeeklyChart({ weeks, limit }: { weeks: WeekTotal[]; limit: number }) {
  const max = Math.max(limit * 1.25, ...weeks.map((w) => w.hours));
  const limitTop = 100 - (limit / max) * 100;
  const average = weeks.reduce((sum, w) => sum + w.hours, 0) / weeks.length;

  return (
    <section className="rounded-md border border-neutral-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">Last {weeks.length} weeks</h2>
        <p className="text-sm text-neutral-600">
          Average <span className="font-medium text-neutral-900">{average.toFixed(1)} h</span> / week
        </p>
      </div>

      <div className="relative mt-4 h-40" role="img" aria-label={`Hours per week for the last ${weeks.length} weeks`}>
        {/* Weekly limit line */}
        <div className="absolute inset-x-0 border-t border-dashed border-amber-500" style={{ top: `${limitTop}%` }}>
          <span className="absolute -top-5 right-0 text-xs text-amber-700">{limit} h</span>
        </div>

        <div className="flex h-full items-end gap-2">
          {weeks.map((w, i) => {
            const isCurrent = i === weeks.length - 1;
            const over = w.hours > limit;
            return (
              <div key={w.week} className="group flex h-full flex-1 flex-col justify-end">
                <span className="mb-1 text-center text-xs text-neutral-600 opacity-0 group-hover:opacity-100">
                  {w.hours}
                </span>
                <div
                  title={`${w.hours} h`}
                  className={`rounded-t-sm ${over ? 'bg-amber-500' : isCurrent ? 'bg-brand-500' : 'bg-brand-100'}`}
                  style={{ height: `${(w.hours / max) * 100}%`, minHeight: w.hours > 0 ? 3 : 0 }}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex gap-2">
        {weeks.map((w, i) => (
          <span key={w.week} className="flex-1 text-center text-[11px] text-neutral-500">
            {i === weeks.length - 1 ? 'Now' : label.format(new Date(`${w.week}T00:00:00Z`))}
          </span>
        ))}
      </div>
    </section>
  );
}
