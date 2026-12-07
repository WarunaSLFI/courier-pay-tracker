import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { addShift, signUp } from './helpers';

/** No serious or critical WCAG 2.1 A/AA problems on the page. */
async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}

for (const path of ['/', '/login', '/signup']) {
  test(`${path} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await expectNoSeriousViolations(page);
  });
}

test('the dashboard with shifts has no serious accessibility problems', async ({ page }) => {
  await signUp(page);
  await addShift(page, { start: '08:00', end: '12:00', pay: '64', note: 'Accessibility check' });
  await expect(page.getByText('Accessibility check')).toBeVisible();
  await expectNoSeriousViolations(page);
});

test('the demo dashboard has no serious accessibility problems', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await expect(page.getByRole('region', { name: 'Demo account' })).toBeVisible();
  await expectNoSeriousViolations(page);
});
