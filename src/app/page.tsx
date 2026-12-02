import Link from 'next/link';
import { Logo } from '@/components/TopBar';

// Logged-in visitors are sent to /dashboard by proxy.ts.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 px-4">
      <Logo />
      <p className="text-sm font-medium text-brand-700">For students who work as couriers</p>
      <h1 className="text-4xl font-semibold leading-tight">
        Track your shifts and stay under the student work-hour limit.
      </h1>
      <p className="text-lg text-neutral-600">
        Log every shift from every job. See your hours this week and this year, and how much you can
        still work — at a glance.
      </p>
      <div className="flex gap-3">
        <Link href="/signup" className="rounded-md bg-brand-500 px-4 py-2 font-medium text-white hover:bg-brand-600">
          Create account
        </Link>
        <Link href="/login" className="rounded-md border border-neutral-300 px-4 py-2 font-medium hover:bg-neutral-100">
          Log in
        </Link>
      </div>
    </main>
  );
}
