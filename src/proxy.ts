import { NextResponse, type NextRequest } from 'next/server';
import { decrypt } from '@/lib/session';

// Runs before a page loads. A quick check only: pages still verify the user themselves (see dal.ts).
const protectedRoutes = ['/dashboard'];
const authRoutes = ['/', '/login', '/signup'];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const session = await decrypt(req.cookies.get('session')?.value);

  if (protectedRoutes.some((r) => path.startsWith(r)) && !session?.userId) {
    return NextResponse.redirect(new URL('/login', req.nextUrl));
  }
  if (authRoutes.includes(path) && session?.userId) {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|.*\\.(?:png|svg|ico)$).*)'],
};
