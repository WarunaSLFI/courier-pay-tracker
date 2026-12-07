import { expect, test } from '@playwright/test';
import { addShift, formError, signUp } from './helpers';

test('a shift with pay shows hours, pay and € per hour', async ({ page }) => {
  await signUp(page);
  const payThisWeek = page.getByRole('region', { name: 'Pay this week' });
  await expect(payThisWeek).toContainText('No shifts yet.');

  await addShift(page, { start: '08:00', end: '12:00', pay: '64', km: '38.5', note: 'Hervanta zone' });
  await expect(page.getByText('Shift saved ✓')).toBeVisible();

  // The shift in the list
  const row = page.getByRole('listitem').filter({ hasText: 'Hervanta zone' });
  await expect(row).toContainText('4.0 h');
  await expect(row).toContainText('€64.00 · €16.00/h');
  await expect(row).toContainText('38.5 km');

  // The totals
  await expect(page.getByRole('progressbar', { name: 'This week' })).toHaveAttribute('aria-valuenow', '4');
  await expect(payThisWeek).toContainText('€64.00');
  await expect(payThisWeek).toContainText('€16.00 per hour · 4 h');
});

test('shifts without pay are left out of € per hour', async ({ page }) => {
  await signUp(page);

  await addShift(page, { start: '08:00', end: '10:00', note: 'No pay yet' });
  const payThisWeek = page.getByRole('region', { name: 'Pay this week' });
  await expect(payThisWeek).toContainText('Add pay to your shifts to see your € per hour.');

  await addShift(page, { start: '12:00', end: '14:30', pay: '45' });
  await expect(payThisWeek).toContainText('€45.00');
  await expect(payThisWeek).toContainText('€18.00 per hour · 2.5 h');
  await expect(payThisWeek).toContainText('1 shift has no pay yet and is left out.');
});

test('wrong input is explained and nothing is saved', async ({ page }) => {
  await signUp(page);

  await addShift(page, { start: '10:00', end: '12:00', pay: '-5', note: 'Bad pay' });
  await expect(formError(page)).toHaveText('Pay cannot be negative');

  await addShift(page, { start: '12:00', end: '10:00', note: 'Ends before it starts' });
  await expect(formError(page)).toHaveText('The shift must end after it starts');

  await expect(page.getByText('No shifts yet. Add your first one above.')).toBeVisible();
});

test('a shift can be deleted', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '09:00', end: '11:00', pay: '30', note: 'Delete me' });

  const row = page.getByRole('listitem').filter({ hasText: 'Delete me' });
  await row.getByRole('button', { name: /^Delete/ }).click();

  await expect(row).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Pay this week' })).toContainText('No shifts yet.');
});

test('users only see their own shifts', async ({ page, browser }) => {
  await signUp(page, 'First Courier');
  await addShift(page, { start: '09:00', end: '13:00', pay: '70', note: 'Private shift' });
  await expect(page.getByText('Private shift')).toBeVisible();

  // A second user in a separate browser session
  const context = await browser.newContext();
  const other = await context.newPage();
  await signUp(other, 'Second Courier');
  await expect(other.getByText('No shifts yet. Add your first one above.')).toBeVisible();
  await expect(other.getByText('Private shift')).toHaveCount(0);
  await context.close();
});
