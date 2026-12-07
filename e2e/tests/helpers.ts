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
  const form = visible(page.getByRole('form', { name: 'Add a shift' }));
  if (shift.job) await form.getByLabel('Job').selectOption({ label: shift.job });
  await form.getByLabel('Start').fill(`${day}T${shift.start}`);
  await form.getByLabel('End', { exact: true }).fill(`${day}T${shift.end}`);
  await form.getByLabel(/^Pay before tax/).fill(shift.pay ?? '');
  await form.getByLabel(/^Km driven/).fill(shift.km ?? '');
  await form.getByLabel(/^Note/).fill(shift.note ?? '');
  await form.getByRole('button', { name: /^Add shift/ }).click();
}

type CostInput = { amount: string; category?: string; date?: string; note?: string; paidBack?: boolean };

/** Fills in and sends the "Add a cost" form. The date defaults to today. */
export async function addCost(page: Page, cost: CostInput) {
  const form = visible(page.getByRole('form', { name: 'Add a cost' }));
  await form.getByLabel('Date').fill(cost.date ?? todayInHelsinki());
  if (cost.category) await form.getByLabel('Category').selectOption({ label: cost.category });
  await form.getByLabel('Amount, €').fill(cost.amount);
  await form.getByLabel(/^Note/).fill(cost.note ?? '');
  await form.getByLabel(/^Paid back by the employer/).setChecked(cost.paidBack ?? false);
  await form.getByRole('button', { name: 'Add cost' }).click();
}
