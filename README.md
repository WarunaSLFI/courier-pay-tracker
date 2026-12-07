# Courier Pay Tracker

[![CI](https://github.com/WarunaSLFI/courier-pay-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/WarunaSLFI/courier-pay-tracker/actions/workflows/ci.yml)

A web app for students who work as delivery couriers. Log your shifts from every job and see how many hours you have worked this week and this year, how much you can still work before you hit the student work-hour limit (30 h a week on average, 1,560 h a year), and what each shift really paid per hour.

I work as a courier while I study, so I built the tool I needed.

**[Try the live demo](https://courier-pay-tracker-production.up.railway.app)** · click **Try the demo** for an account with four months of sample shifts, or create your own. It sleeps when idle, so the first load can take a few seconds.

**Stack:** Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · PostgreSQL · Prisma · Tailwind CSS · Vitest · Playwright · Docker · GitHub Actions

<p align="center"><img src="docs/demo.gif" alt="Logging in, adding a shift with pay, km and a note, and the hours and pay totals updating." width="760"></p>
<p align="center"><em>Log a shift with its pay and see your hours, pay and € per hour update.</em></p>

## Screenshots

<p>
  <a href="./docs/screenshots/dashboard.png"><img src="./docs/screenshots/dashboard.png" alt="Dashboard with hours this week and this year against the limits, pay this week and this year with € per hour, and a chart of the last 8 weeks" width="610"></a>
  <a href="./docs/screenshots/mobile.png"><img src="./docs/screenshots/mobile.png" alt="The dashboard on a phone" width="220"></a>
</p>
<p>
  <a href="./docs/screenshots/shifts.png"><img src="./docs/screenshots/shifts.png" alt="Add a shift form with job, pay, start, end, km and note, above the list of shifts grouped by week with hours, pay and € per hour" width="610"></a>
</p>

## Features

- **Hours against the limit:** week and year totals with progress bars, and a warning when your pace would take you over 1,560 h this year
- **Pay and € per hour:** enter what a shift paid (before tax, tips included) and see € per hour for each shift, each week and the whole year
- **Work costs:** log fuel, parking, phone and other costs, see € per hour after costs next to € per hour before, and download the year's costs as a CSV file. Costs your employer paid back are listed but not taken off.
- **Several jobs:** e.g. Wolt plus newspaper delivery. All of them count towards the same limit.
- **Shifts** with start and end time, km driven and a note, grouped by week. Edit or delete any shift later.
- **Last 8 weeks** chart with the 30 h line
- **Accounts:** sign up and log in. Each user can only see and change their own data.
- **One-click demo:** a private demo account with four months of sample shifts, deleted after a day
- Works on phones

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    Pages["Pages and forms<br/>src/app, src/components"]
  end

  subgraph Server["Next.js server"]
    Proxy["proxy.ts<br/>quick session check"]
    RSC["Server Components<br/>read data"]
    Actions["Server Actions<br/>shifts and costs"]
    Lib["src/lib<br/>hours.ts, pay.ts, costs.ts (pure)<br/>schemas.ts (zod)<br/>dal.ts (data access)"]
  end

  DB[("PostgreSQL")]

  Pages --> Proxy --> RSC
  Pages -- "form posts" --> Actions
  RSC --> Lib
  Actions --> Lib
  Lib -- Prisma --> DB
```

| Folder or file | What it does |
| --- | --- |
| `src/lib/hours.ts` | Week, year and pace calculations. Pure functions, unit tested. |
| `src/lib/pay.ts` | Pay totals and € per hour. Pure functions, unit tested. |
| `src/lib/schemas.ts` | zod validation for the shift form, unit tested |
| `src/lib/costs.ts` | Cost categories and the CSV export, unit tested |
| `src/lib/demo.ts` | Sample shifts for the demo account. Pure functions, unit tested. |
| `src/lib/dal.ts` | Data access layer. Every query is filtered by the logged-in user. |
| `src/app/actions/` | Server Actions for auth and shifts (add, edit, delete) |
| `prisma/` | Schema and versioned migrations |
| `e2e/` | Playwright end-to-end and accessibility tests |

## Design decisions

- **Times in UTC, weeks in Helsinki time.** Shifts are stored as exact moments. Weeks (Monday to Sunday) and years are worked out in `Europe/Helsinki`, so a shift at 00:30 on Monday belongs to the new week even though it is still Sunday in UTC. The tests cover this.
- **Money is added in whole cents.** Pay is stored as `DECIMAL(8,2)` and summed as integers, so €0.10 + €0.20 is exactly €0.30.
- **No pay is not the same as €0.** An empty pay field is saved as `NULL`. Shifts without pay are left out of € per hour (the dashboard says how many), so a forgotten field doesn't make your rate look worse. A shift that really paid €0 still counts.
- **Costs are taken off by date, not by shift.** A fuel receipt belongs to the week and year it was paid in. € per hour after costs is (pay − costs not paid back) ÷ hours on shift, and can go below zero if costs are higher than pay.
- **The CSV export is safe to open in a spreadsheet.** Notes that start like a formula (`=`, `+`, `-`, `@`) get a leading apostrophe, so a cell can't run anything.
- **€ per hour counts all time on shift.** Waiting between orders is part of the job, so the rate is pay ÷ shift length, not pay per order.
- **Pure functions for the rules.** All the hour and pay rules are plain TypeScript with no database or framework code, so they are easy to test and easy to read.
- **A demo account for each visitor.** "Try the demo" creates a fresh account with the same sample shifts (generated from a fixed seed, relative to today), so visitors can add, edit and delete freely without changing what anyone else sees. Demo accounts are deleted after a day, at most 50 exist at a time, and they have no usable password.
- **Security by default.** Passwords are hashed with bcrypt. The session is a signed JWT in an HttpOnly cookie that only holds the user id. Every read and write is filtered by that user id, and the login error never tells whether an email exists.
- **No tax advice.** The app only shows the numbers you enter. Pay is labelled "before tax".

## Testing

| Layer | Tool | What it covers |
| --- | --- | --- |
| Unit | Vitest | Hours, weeks and pace (time zones and year boundaries), pay totals in cents, € per hour, form validation, costs and € per hour after costs, the CSV export, the demo sample data |
| End-to-end | Playwright | Sign up, log in and out, the one-click demo (each visitor gets their own copy), adding, editing and deleting shifts with pay, adding and deleting costs and the CSV download, validation messages, users only seeing and changing their own data. On a desktop and a phone viewport. |
| Accessibility | axe + Playwright | No serious WCAG 2.1 AA problems on the landing, login, sign-up, dashboard and demo dashboard pages. These checks found two real problems (button contrast and a link label), which are fixed. |

GitHub Actions runs lint, unit tests and the production build on every push, then the end-to-end tests against that build and a real PostgreSQL database.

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
npm test                      # unit tests

npm run build                 # the end-to-end tests use the production build
cd e2e && npm ci && npx playwright install chromium
npx playwright test           # starts the app on port 3100 by itself
```

## Deploy

The `Dockerfile` builds the app and runs `prisma migrate deploy` before starting. Set these environment variables:

- `DATABASE_URL`: PostgreSQL connection string. Add `?schema=name` to keep the tables in their own schema.
- `SESSION_SECRET`: random string, at least 32 characters.

## Roadmap

- Receipt photos for costs

## License

[MIT](LICENSE)
