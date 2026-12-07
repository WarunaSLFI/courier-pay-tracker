import { expect, test } from '@playwright/test';
import { PASSWORD, field, formError, signUp } from './helpers';

test('the dashboard needs a login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
});

test('sign up, log out and log back in', async ({ page }) => {
  const { email } = await signUp(page, 'Aino Courier');
  await expect(page.getByRole('heading', { name: 'Hi Aino 👋' })).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);

  // Wrong password: a general message that doesn't tell whether the email exists
  await field(page, 'Email').fill(email);
  await field(page, 'Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(formError(page)).toHaveText('Wrong email or password');

  await field(page, 'Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test('the same email cannot sign up twice', async ({ page, browser }) => {
  const { email } = await signUp(page);

  const other = await browser.newPage();
  await other.goto('/signup');
  await field(other, 'Name').fill('Someone Else');
  await field(other, 'Email').fill(email);
  await field(other, 'Password').fill(PASSWORD);
  await other.getByRole('button', { name: 'Create account' }).click();
  await expect(formError(other)).toHaveText('An account with this email already exists');
  await other.close();
});
