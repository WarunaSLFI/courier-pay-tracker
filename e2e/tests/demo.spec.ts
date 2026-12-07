import { expect, test, type Page } from '@playwright/test';

async function startDemo(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

const deleteButtons = (page: Page) => page.getByRole('button', { name: /^Delete / }).filter({ visible: true });

test('"Try the demo" opens a dashboard full of sample shifts', async ({ page }) => {
  await startDemo(page);

  await expect(page.getByRole('heading', { name: /^Hi Aino/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Demo account' })).toContainText('This is a demo account');
  expect(await deleteButtons(page).count()).toBeGreaterThan(20);
  await expect(page.getByRole('region', { name: /^Pay this year/ })).toContainText('per hour');
  await expect(page.getByRole('img', { name: 'Hours per week for the last 8 weeks' })).toBeVisible();
});

test("each visitor gets their own copy, so changes don't reach anyone else", async ({ page, browser }) => {
  await startDemo(page);
  const before = await deleteButtons(page).count();

  await deleteButtons(page).first().click();
  await expect(deleteButtons(page)).toHaveCount(before - 1);

  const context = await browser.newContext();
  const other = await context.newPage();
  await startDemo(other);
  await expect(deleteButtons(other)).toHaveCount(before);
  await context.close();
});

test('leaving the demo deletes it and goes to sign-up', async ({ page }) => {
  await startDemo(page);
  await page.getByRole('button', { name: 'Leave the demo and create your own account' }).click();
  await expect(page).toHaveURL(/\/signup$/);

  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});
