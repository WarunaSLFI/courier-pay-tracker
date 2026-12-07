import { expect, test } from '@playwright/test';
import { addShift, formError, signUp, todayInHelsinki } from './helpers';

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

test('a shift can be edited, and the totals follow', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '08:00', end: '12:00', pay: '64', km: '38.5', note: 'Hervanta zone' });

  await page.getByRole('listitem').filter({ hasText: 'Hervanta zone' }).getByRole('button', { name: /^Edit / }).click();
  const form = page.getByRole('form', { name: /^Edit Wolt shift on / });
  await expect(form.getByLabel('Job')).toBeFocused();
  await expect(form.getByLabel(/^Pay before tax/)).toHaveValue('64');

  await form.getByLabel('End', { exact: true }).fill(`${todayInHelsinki()}T13:00`);
  await form.getByLabel(/^Pay before tax/).fill('80');
  await form.getByLabel(/^Km driven/).fill('');
  await form.getByLabel(/^Note/).fill('Hervanta and Kauppi');
  await form.getByRole('button', { name: 'Save changes · 5 h' }).click();

  const row = page.getByRole('listitem').filter({ hasText: 'Hervanta and Kauppi' });
  await expect(row).toContainText('5.0 h');
  await expect(row).toContainText('€80.00 · €16.00/h');
  await expect(row).not.toContainText('km');
  await expect(row.getByRole('status')).toHaveText('Changes saved ✓');
  await expect(row.getByRole('button', { name: /^Edit / })).toBeFocused();
  await expect(page.getByRole('progressbar', { name: 'This week' })).toHaveAttribute('aria-valuenow', '5');
  await expect(page.getByRole('region', { name: 'Pay this week' })).toContainText('€80.00');

  // Saved on the server, not just on the page
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'Hervanta and Kauppi' })).toContainText('€80.00');
});

test('editing uses the same validation, and Cancel keeps the shift as it was', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '09:00', end: '11:00', pay: '30', note: 'Keep me' });

  const row = page.getByRole('listitem').filter({ hasText: 'Keep me' });
  await row.getByRole('button', { name: /^Edit / }).click();
  const form = page.getByRole('form', { name: /^Edit / });

  await form.getByLabel('End', { exact: true }).fill(`${todayInHelsinki()}T08:00`);
  await form.getByRole('button', { name: /^Save changes/ }).click();
  await expect(form.getByRole('alert')).toHaveText('The shift must end after it starts');

  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toHaveCount(0);
  await expect(row).toContainText('2.0 h');
  await expect(row).toContainText('€30.00');
  await expect(row.getByRole('button', { name: /^Edit / })).toBeFocused();
});

test("a user cannot edit someone else's shift", async ({ page, browser }) => {
  await signUp(page, 'First Courier');
  await addShift(page, { start: '09:00', end: '13:00', pay: '70', note: 'Not yours' });
  const theirId = await page
    .getByRole('listitem')
    .filter({ hasText: 'Not yours' })
    .locator('input[name="id"]')
    .inputValue();

  // A second user opens the edit form for their own shift and swaps in the first user's shift id.
  const context = await browser.newContext();
  const other = await context.newPage();
  await signUp(other, 'Second Courier');
  await addShift(other, { start: '15:00', end: '16:00', note: 'Mine' });
  await other.getByRole('listitem').filter({ hasText: 'Mine' }).getByRole('button', { name: /^Edit / }).click();
  const form = other.getByRole('form', { name: /^Edit / });
  await form.locator('input[name="id"]').evaluate((input: HTMLInputElement, id) => (input.value = id), theirId);
  await form.getByLabel(/^Note/).fill('Changed by someone else');
  await form.getByRole('button', { name: /^Save changes/ }).click();
  await expect(form.getByRole('alert')).toHaveText('This shift no longer exists');
  await context.close();

  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'Not yours' })).toContainText('€70.00');
  await expect(page.getByText('Changed by someone else')).toHaveCount(0);
});
