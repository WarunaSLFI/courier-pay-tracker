type Props = {
  label: string;
  hours: number;
  limit: number;
  hint?: string;
  tone?: 'ok' | 'warning' | 'over';
};

const barColor = { ok: 'bg-brand-500', warning: 'bg-amber-500', over: 'bg-red-600' };

export function HoursCard({ label, hours, limit, hint, tone = 'ok' }: Props) {
  const percent = Math.min((hours / limit) * 100, 100);

  return (
    <section className="rounded-md border border-neutral-200 bg-white p-5">
      <h2 className="text-sm font-medium text-neutral-600">{label}</h2>
      <p className="mt-1 text-3xl font-semibold">
        {hours} <span className="text-base font-normal text-neutral-500">/ {limit} h</span>
      </p>
      <div
        className="mt-3 h-2 rounded-sm bg-neutral-100"
        role="progressbar"
        aria-valuenow={hours}
        aria-valuemin={0}
        aria-valuemax={limit}
        aria-label={label}
      >
        <div className={`h-2 rounded-sm ${barColor[tone]}`} style={{ width: `${percent}%` }} />
      </div>
      {hint && <p className="mt-3 text-sm text-neutral-600">{hint}</p>}
    </section>
  );
}
