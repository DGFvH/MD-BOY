// Steps the browser tests share: signing in to a test account and writing a document.
import { expect } from './fixtures.mjs';
import { resetTestAccount, TEST_EMAIL, TEST_PASSWORD } from './account.mjs';

// Signs in to a freshly emptied Supabase test account (the welcome document is
// created on the first sign-in, as for a new user).
export async function register(page, email = TEST_EMAIL) {
  await resetTestAccount(email);
  await page.goto('/app');
  const signIn = page.getByRole('heading', { name: 'Welcome back' });
  const signUp = page.getByRole('heading', { name: 'Create your account' });
  await expect(signIn.or(signUp)).toBeVisible();
  if (await signUp.isVisible()) await page.locator('.auth-switch .link-btn', { hasText: 'Sign in' }).click();
  await expect(signIn).toBeVisible();
  await page.fill('#auth-email', email);
  await page.fill('#auth-password', TEST_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('.cm-content')).toBeVisible({ timeout: 15_000 });
}

export async function newDocWith(page, text) {
  await page.getByRole('button', { name: 'New doc' }).click();
  await expect(page.locator('.title-input')).toBeFocused(); // the new document is open
  await page.keyboard.press('Enter');
  await page.locator('.cm-content').click();
  await page.keyboard.insertText(text);
  await expect(page.locator('.save-status')).toHaveText('Saved', { timeout: 5000 });
}
