import { formatEuro, type PayTotals } from '@/lib/pay';

function hint({ shiftsWithoutPay, perHour }: PayTotals) {
  if (perHour === null && shiftsWithoutPay === 0) return 'No shifts yet.';
  if (perHour === null) return 'Add pay to your shifts to see your € per hour.';
  if (shiftsWithoutPay === 1) return '1 shift has no pay yet and is left out.';
  if (shiftsWithoutPay > 1) return `${shiftsWithoutPay} shifts have no pay yet and are left out.`;
  return null;
}

/** Pay for a period and what it works out to per hour on shift (waiting time included). */
export function PayCard({ label, totals }: { label: string; totals: PayTotals }) {
  const note = hint(totals);

  return (
    <section className="rounded-md border border-neutral-200 bg-white p-5" aria-label={label}>
      <h2 className="text-sm font-medium text-neutral-600">{label}</h2>
      <p className="mt-1 text-3xl font-semibold">{formatEuro(totals.pay)}</p>
      <p className="mt-1 text-sm text-neutral-600">
        {totals.perHour === null ? (
          '– per hour'
        ) : (
          <>
            <span className="font-medium text-neutral-900">{formatEuro(totals.perHour)}</span> per hour ·{' '}
            {totals.paidHours} h
          </>
        )}
      </p>
      {totals.costs > 0 && totals.perHourAfterCosts !== null && (
        <p className="mt-1 text-sm text-neutral-600">
          <span className="font-medium text-neutral-900">{formatEuro(totals.perHourAfterCosts)}</span> per hour after{' '}
          {formatEuro(totals.costs)} costs
        </p>
      )}
      {totals.costs > 0 && totals.perHourAfterCosts === null && (
        <p className="mt-1 text-sm text-neutral-600">{formatEuro(totals.costs)} costs</p>
      )}
      {note && <p className="mt-3 text-sm text-neutral-500">{note}</p>}
    </section>
  );
}
