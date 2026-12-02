import Link from 'next/link';
import { logout } from '@/app/actions/auth';

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold">
      <span
        aria-hidden
        className="grid h-8 w-8 place-items-center rounded-full bg-brand-500 text-lg font-bold leading-none text-white"
      >
        C
      </span>
      Courier Pay Tracker
    </span>
  );
}

export function TopBar({ name }: { name: string }) {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/dashboard" aria-label="Courier Pay Tracker home">
          <Logo />
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-neutral-600 sm:inline">{name}</span>
          <form action={logout}>
            <button className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100">
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
