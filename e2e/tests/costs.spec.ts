import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { addCost, addShift, signUp, todayInHelsinki } from './helpers';

test('costs lower € per hour, and costs paid back do not', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '08:00', end: '12:00', pay: '64', note: 'Morning shift' });
  const payThisWeek = page.getByRole('region', { name: 'Pay this week' });
  await expect(payThisWeek).toContainText('€16.00 per hour');

  await addCost(page, { amount: '12', category: 'Fuel or charging', note: 'Neste' });
  await expect(payThisWeek).toContainText('€13.00 per hour after €12.00 costs');

  await addCost(page, { amount: '39', category: 'Equipment', note: 'Thermal bag', paidBack: true });
  await expect(page.getByRole('listitem').filter({ hasText: 'Thermal bag' })).toContainText('paid back');
  await expect(payThisWeek).toContainText('€13.00 per hour after €12.00 costs');
  await expect(page.getByText('€12.00 off your pay · €39.00 paid back')).toBeVisible();
});

test('wrong cost input is explained and nothing is saved', async ({ page }) => {
  await signUp(page);
  const form = page.getByRole('form', { name: 'Add a cost' });

  await addCost(page, { amount: '0' });
  await expect(form.getByRole('alert')).toHaveText('The amount must be more than €0');

  const tomorrow = new Date(`${todayInHelsinki()}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  await addCost(page, { amount: '10', date: tomorrow.toISOString().slice(0, 10) });
  await expect(form.getByRole('alert')).toHaveText('The date cannot be in the future');

  await expect(page.getByText('No costs yet. Add fuel, parking or your phone bill above.')).toBeVisible();
});

test('a cost can be deleted', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '08:00', end: '12:00', pay: '64' });
  await addCost(page, { amount: '8', category: 'Parking', note: 'Delete me' });

  await page.getByRole('listitem').filter({ hasText: 'Delete me' }).getByRole('button', { name: /^Delete Parking cost/ }).click();
  await expect(page.getByText('No costs yet. Add fuel, parking or your phone bill above.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Pay this week' })).not.toContainText('after');
});

test("this year's costs download as a CSV file", async ({ page }) => {
  await signUp(page);
  await addCost(page, { amount: '42.5', category: 'Fuel or charging', note: 'Neste, Hervanta' });
  await expect(page.getByText('€42.50 off your pay')).toBeVisible();

  const year = todayInHelsinki().slice(0, 4);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: `Download ${year} as CSV` }).click(),
  ]);
  expect(download.suggestedFilename()).toBe(`work-costs-${year}.csv`);
  const csv = await readFile(await download.path(), 'utf8');
  expect(csv).toBe(
    `date,category,amount_eur,reimbursed,note\r\n${todayInHelsinki()},Fuel or charging,42.50,no,"Neste, Hervanta"\r\n`,
  );
});

test("users can't see or delete each other's costs", async ({ page, browser }) => {
  await signUp(page, 'First Courier');
  await addCost(page, { amount: '20', note: 'Private cost' });
  const theirId = await page
    .getByRole('listitem')
    .filter({ hasText: 'Private cost' })
    .locator('input[name="id"]')
    .inputValue();

  const context = await browser.newContext();
  const other = await context.newPage();
  await signUp(other, 'Second Courier');
  await expect(other.getByText('Private cost')).toHaveCount(0);

  // The second user swaps the first user's cost id into their own delete button.
  await addCost(other, { amount: '5', note: 'Mine' });
  const mine = other.getByRole('listitem').filter({ hasText: 'Mine' });
  await mine.locator('input[name="id"]').evaluate((input: HTMLInputElement, id) => (input.value = id), theirId);
  await mine.getByRole('button', { name: /^Delete / }).click();
  await context.close();

  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: 'Private cost' })).toBeVisible();
});
