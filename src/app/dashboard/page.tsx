import type { Metadata } from 'next';
import { leaveDemo } from '@/app/actions/demo';
import { AddJobForm } from '@/components/AddJobForm';
import { CostForm } from '@/components/CostForm';
import { CostList } from '@/components/CostList';
import { HoursCard } from '@/components/HoursCard';
import { PayCard } from '@/components/PayCard';
import { ShiftForm } from '@/components/ShiftForm';
import { ShiftList } from '@/components/ShiftList';
import { TopBar } from '@/components/TopBar';
import { WeeklyChart } from '@/components/WeeklyChart';
import { getCosts, getCurrentUser, getJobs, getShifts } from '@/lib/dal';
import { localDate, summarizeHours, weeklyTotals, type HoursSummary } from '@/lib/hours';
import { summarizePay } from '@/lib/pay';

export const metadata: Metadata = { title: 'Dashboard · Courier Pay Tracker' };

// Personal data on every request: render on the server each time, no prerender.
export const instant = false;

const CHART_WEEKS = 8;

function yearHint(s: HoursSummary) {
  if (s.status === 'over') return `You are ${Math.round((s.yearHours - s.yearlyLimit) * 10) / 10} h over the yearly limit.`;
  if (s.status === 'warning') return `At this pace you will reach ${s.projectedYearHours} h this year. Slow down a bit.`;
  if (s.hoursPerWeekLeft >= s.weeklyLimit) return `${s.yearHoursLeft} h left this year. You're well within the limit.`;
  return `${s.yearHoursLeft} h left: about ${s.hoursPerWeekLeft} h a week until the year ends.`;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const now = new Date();
  // From a day before 1 January (Helsinki time) or the start of the chart, whichever is earlier.
  const yearStart = Date.UTC(now.getUTCFullYear(), 0, 0);
  const chartStart = now.getTime() - (CHART_WEEKS * 7 + 1) * 86_400_000;
  const since = new Date(Math.min(yearStart, chartStart));

  const thisYear = localDate(now).slice(0, 4);
  const [jobs, rows, costs] = await Promise.all([
    getJobs(user.id),
    getShifts(user.id, since),
    getCosts(user.id, `${thisYear}-01-01`),
  ]);
  // Prisma returns money and km as Decimal; the math and the edit form work on plain numbers.
  const shifts = rows.map((s) => ({
    ...s,
    pay: s.pay === null ? null : s.pay.toNumber(),
    km: s.km === null ? null : s.km.toNumber(),
  }));
  const summary = summarizeHours(shifts, user, now);
  const pay = summarizePay(shifts, now, { costs });
  const weeks = weeklyTotals(shifts, now, CHART_WEEKS);
  const yearShifts = shifts.filter((s) => localDate(s.startedAt).startsWith(thisYear));

  return (
    <>
      <TopBar name={user.name} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:py-8">
        <div>
          <h1 className="text-2xl font-semibold">Hi {user.name.split(' ')[0]} 👋</h1>
          <p className="text-sm text-neutral-600">Here are your work hours and pay.</p>
        </div>

        {user.isDemo && (
          <section aria-label="Demo account" className="rounded-md border border-brand-100 bg-brand-50 p-4 text-sm">
            <p>
              <span className="font-semibold">This is a demo account</span> with sample shifts. Add, edit or delete
              shifts as you like: only you see your changes, and the account is deleted after a day.
            </p>
            <form action={leaveDemo} className="mt-2">
              <button className="font-medium text-brand-700 underline underline-offset-2 hover:text-neutral-900">
                Leave the demo and create your own account
              </button>
            </form>
          </section>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <HoursCard
            label="This week"
            hours={summary.weekHours}
            limit={summary.weeklyLimit}
            hint={
              summary.weekHours > summary.weeklyLimit
                ? 'Over 30 h this week. That is fine if your yearly average stays under.'
                : `${Math.round((summary.weeklyLimit - summary.weekHours) * 10) / 10} h left this week to stay at the average.`
            }
            tone={summary.weekHours > summary.weeklyLimit ? 'warning' : 'ok'}
          />
          <HoursCard
            label={`This year (${thisYear})`}
            hours={summary.yearHours}
            limit={summary.yearlyLimit}
            hint={yearHint(summary)}
            tone={summary.status}
          />
        </div>

        <div className="space-y-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <PayCard label="Pay this week" totals={pay.week} />
            <PayCard label={`Pay this year (${thisYear})`} totals={pay.year} />
          </div>
          <p className="text-xs text-neutral-600">
            Pay is before tax, as you entered it. Per hour counts all time on shift, waiting included. Costs that
            were paid back are not taken off.
          </p>
        </div>

        <WeeklyChart weeks={weeks} limit={summary.weeklyLimit} />

        <section className="space-y-4 rounded-md border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Add a shift</h2>
          <ShiftForm jobs={jobs} />
          <div className="border-t border-neutral-100 pt-4">
            <AddJobForm />
          </div>
        </section>

        <section className="space-y-4 rounded-md border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold">Work costs</h2>
          <CostForm />
          <div className="border-t border-neutral-100 pt-4">
            <CostList costs={costs} year={thisYear} />
          </div>
        </section>

        <section className="rounded-md border border-neutral-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-semibold">Shifts this year</h2>
          <ShiftList shifts={yearShifts} jobs={jobs} />
        </section>
      </main>
    </>
  );
}
