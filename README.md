# Courier Pay Tracker

A web app for students who work as delivery couriers. Log your shifts from every job and see how many hours you have worked this week and this year — and how much you can still work before you hit the student work-hour limit (30 h a week on average, 1,560 h a year).

**Live demo:** https://courier-pay-tracker-production.up.railway.app
(it sleeps when idle, so the first load can take a few seconds)

> Work in progress. Next up: pay and real €/hour per shift, then costs and receipts.

## Features

- Sign up / log in (passwords hashed with bcrypt, session in a signed HttpOnly cookie)
- Several jobs per user (e.g. Wolt + another part-time job)
- Add and delete shifts with start/end time, km driven and a note
- Week and year hour totals with progress bars
- Pace warning when you are on track to go over the yearly limit
- Each user can only see and change their own data

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend + backend | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL 17, Prisma 7 |
| Validation | zod |
| Auth | jose (JWT), bcryptjs |
| Tests | Vitest |
| CI / hosting | GitHub Actions, Docker, Railway |

## How it works

```
Browser ──► proxy.ts (quick session check)
        ──► Server Components (read data)  ──► Prisma ──► PostgreSQL
        ──► Server Actions (add/delete)    ──► zod validation ──► Prisma
```

- `src/lib/hours.ts` — the hour calculations (week, year, pace). Pure functions with unit tests.
- `src/lib/dal.ts` — data access layer. Every query is filtered by the logged-in user.
- `src/app/actions/` — server actions for auth and shifts.
- Week and year boundaries are calculated in the `Europe/Helsinki` time zone.

## Run locally

Requirements: Node.js 22 and Docker.

```bash
cp .env.example .env          # then set SESSION_SECRET (32+ characters)
docker compose up -d          # PostgreSQL on port 5434
npm install
npx prisma migrate dev
npm run dev                   # http://localhost:3000
```

Run the tests:

```bash
npm test
```

## Deploy

The `Dockerfile` builds the app and runs `prisma migrate deploy` before starting. Set these environment variables:

- `DATABASE_URL` — PostgreSQL connection string. Add `?schema=name` to keep the tables in their own schema.
- `SESSION_SECRET` — random string, at least 32 characters.
