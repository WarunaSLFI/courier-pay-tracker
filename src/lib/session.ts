import 'server-only';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

// Stateless session: a signed token (JWT) in an HttpOnly cookie.
// It only holds the user id, never personal data.

const COOKIE_NAME = 'session';
const MAX_AGE_DAYS = 7;

type SessionPayload = { userId: string };

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set and at least 32 characters long');
  }
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload, days = MAX_AGE_DAYS) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secretKey());
}

export async function decrypt(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    return typeof payload.userId === 'string' ? { userId: payload.userId } : null;
  } catch {
    return null;
  }
}

export async function createSession(userId: string, days = MAX_AGE_DAYS) {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const token = await encrypt({ userId }, days);
  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}

export async function readSession() {
  return decrypt((await cookies()).get(COOKIE_NAME)?.value);
}
