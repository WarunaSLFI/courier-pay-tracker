import { expect, type Locator, type Page } from '@playwright/test';

// Next.js keeps pages you have left in the DOM, hidden, so every lookup is limited to what is visible.
const visible = (locator: Locator) => locator.filter({ visible: true });

/** A form field by its label text. */
export const field = (page: Page, label: string | RegExp) => visible(page.getByLabel(label));

/** The form error message on the current page (not Next.js's route announcer). */
export const formError = (page: Page) => visible(page.getByRole('main').getByRole('alert'));

export const PASSWORD = 'correct-horse-battery';

/** An email no other test run uses. */
export function uniqueEmail() {
  return `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** Signs up a new user through the form and waits for the dashboard. */
export async function signUp(page: Page, name = 'Test Courier') {
  const email = uniqueEmail();
  await page.goto('/signup');
  await field(page, 'Name').fill(name);
  await field(page, 'Email').fill(email);
  await field(page, 'Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  return { email, name };
}

/** Today's date in Helsinki as "YYYY-MM-DD", the value a datetime-local input needs. */
export function todayInHelsinki() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Helsinki' }).format(new Date());
}

type ShiftInput = { start: string; end: string; pay?: string; km?: string; note?: string; job?: string };

/** Fills in and sends the "Add a shift" form. Times are "HH:mm" today. */
export async function addShift(page: Page, shift: ShiftInput) {
  const day = todayInHelsinki();
  if (shift.job) await field(page, 'Job').selectOption({ label: shift.job });
  await field(page, 'Start').fill(`${day}T${shift.start}`);
  await field(page, 'End').fill(`${day}T${shift.end}`);
  await field(page, /^Pay before tax/).fill(shift.pay ?? '');
  await field(page, /^Km driven/).fill(shift.km ?? '');
  await field(page, /^Note/).fill(shift.note ?? '');
  await page.getByRole('button', { name: /^Add shift/ }).click();
}
