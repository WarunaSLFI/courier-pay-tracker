import type { Metadata } from 'next';
import { logout } from '@/app/actions/auth';
import { AddJobForm } from '@/components/AddJobForm';
import { HoursCard } from '@/components/HoursCard';
import { ShiftForm } from '@/components/ShiftForm';
import { ShiftList } from '@/components/ShiftList';
import { getCurrentUser, getJobs, getShifts } from '@/lib/dal';
import { summarizeHours } from '@/lib/hours';

export const metadata: Metadata = { title: 'Dashboard · Courier Pay Tracker' };

// Personal data on every request: render on the server each time, no prerender.
export const instant = false;

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const now = new Date();
  // A day early, so shifts on 1 January in Helsinki time are always included.
  const since = new Date(Date.UTC(now.getUTCFullYear(), 0, 0));

  const [jobs, shifts] = await Promise.all([getJobs(user.id), getShifts(user.id, since)]);
  const summary = summarizeHours(shifts, user, now);

  const statusText = {
    ok: `${summary.yearHoursLeft} h left this year (about ${Math.min(summary.hoursPerWeekLeft, 40)}${summary.hoursPerWeekLeft > 40 ? '+' : ''} h a week).`,
    warning: `At this pace you will reach ${summary.projectedYearHours} h this year — over the limit. Slow down a bit.`,
    over: `You are over the yearly limit by ${Math.abs(summary.yearHoursLeft)} h.`,
  }[summary.status];

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Hi {user.name}</h1>
          <p className="text-sm text-neutral-600">Your student work hours</p>
        </div>
        <form action={logout}>
          <button className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100">
            Log out
          </button>
        </form>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <HoursCard
          label="This week"
          hours={summary.weekHours}
          limit={summary.weeklyLimit}
          hint="Weeks over 30 h are fine if your yearly average stays under."
          tone={summary.weekHours > summary.weeklyLimit ? 'warning' : 'ok'}
        />
        <HoursCard
          label="This year"
          hours={summary.yearHours}
          limit={summary.yearlyLimit}
          hint={statusText}
          tone={summary.status}
        />
      </div>

      <section className="space-y-4 rounded-md border border-neutral-200 bg-white p-5">
        <h2 className="text-lg font-semibold">Add a shift</h2>
        <ShiftForm jobs={jobs} />
        <AddJobForm />
      </section>

      <section className="rounded-md border border-neutral-200 bg-white p-5">
        <h2 className="mb-2 text-lg font-semibold">Shifts this year</h2>
        <ShiftList shifts={shifts} />
      </section>
    </main>
  );
}
