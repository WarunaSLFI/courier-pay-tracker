import { deleteCost } from '@/app/actions/costs';
import { costCategoryLabel } from '@/lib/costs';
import { costTotal, formatEuro } from '@/lib/pay';

type Cost = { id: string; date: string; category: string; amount: number; reimbursed: boolean; note: string };

const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayOf = (date: string) => day.format(new Date(`${date}T00:00:00Z`));

/** This year's costs, newest first, with the total and a CSV download. */
export function CostList({ costs, year }: { costs: Cost[]; year: string }) {
  if (costs.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-600">
        No costs yet. Add fuel, parking or your phone bill above.
      </p>
    );
  }

  const paidBack = costs.filter((c) => c.reimbursed).reduce((sum, c) => sum + Math.round(c.amount * 100), 0) / 100;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 pb-1">
        <p className="text-sm font-medium">
          {formatEuro(costTotal(costs))} off your pay
          {paidBack > 0 && <span className="text-neutral-600"> · {formatEuro(paidBack)} paid back</span>}
        </p>
        <a href={`/dashboard/costs.csv?year=${year}`} className="text-sm font-medium text-brand-700 underline underline-offset-2">
          Download {year} as CSV
        </a>
      </div>
      <ul className="divide-y divide-neutral-100">
        {costs.map((cost) => (
          <li key={cost.id} className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-sm bg-neutral-100 px-1.5 py-0.5 text-xs font-medium text-neutral-700">
                  {costCategoryLabel(cost.category)}
                </span>
                <span className="font-medium">{formatEuro(cost.amount)}</span>
                {cost.reimbursed && <span className="text-sm text-brand-700">paid back</span>}
              </div>
              <p className="text-sm text-neutral-600">{dayOf(cost.date)}</p>
              {cost.note && <p className="break-words text-sm text-neutral-500">{cost.note}</p>}
            </div>
            <form action={deleteCost}>
              <input type="hidden" name="id" value={cost.id} />
              <button
                className="rounded-md px-2 py-1 text-sm text-neutral-500 hover:bg-red-50 hover:text-red-700"
                aria-label={`Delete ${costCategoryLabel(cost.category)} cost on ${dayOf(cost.date)}`}
              >
                Delete
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
