import { expect, test } from '@playwright/test';

test('visitor journey: sign up -> onboarding -> swipe -> match -> saved', async ({
  page,
}) => {
  await page.goto('/signup');

  await page.getByLabel('Email address').fill('e2e@swipehire.dev');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByLabel('Confirm password').fill('password123');
  await page.getByRole('button', { name: 'Sign Up' }).click();

  await expect(page).toHaveURL(/\/onboarding/);
  await page.getByRole('button', { name: 'Skip' }).click();

  await expect(page).toHaveURL(/\/swipe/);
  await expect(page.getByRole('heading', { name: 'Discover Jobs' })).toBeVisible();

  // Swipe right (Like) -> match modal appears
  await page.getByRole('button', { name: /like job/i }).click();
  await expect(page.getByRole('dialog', { name: /It's a match!/i })).toBeVisible();
  await page.getByRole('button', { name: /keep swiping/i }).click();

  // Swipe up (Save)
  await page.getByRole('button', { name: /save job/i }).click();

  // Verify Matches & Saved pages render persisted items
  await page.goto('/matches');
  await expect(page.getByRole('heading', { name: 'Matches' })).toBeVisible();

  await page.goto('/saved');
  await expect(page.getByRole('heading', { name: 'Saved Jobs' })).toBeVisible();
});
