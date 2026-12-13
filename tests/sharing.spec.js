// The rules for share links (supabase/migrations/20261213100000_share_safeguards.sql),
// with three test accounts: one that has not been reviewed, one that has, and one for
// which sharing is switched off.
import { test, expect } from './fixtures.mjs';
import { resetTestAccount, signedIn, TEST_EMAIL, TRUSTED_EMAIL, BLOCKED_EMAIL } from './account.mjs';
import { register, newDocWith } from './app.mjs';
import { randomBytes } from 'node:crypto';

const newToken = () => randomBytes(16).toString('base64url');
const links = (n) => Array.from({ length: n }, (_, i) => `- [Site ${i + 1}](https://example.com/${i + 1})`).join('\n');

// An emptied test account, used through the API as the app does.
async function account(email) {
  await resetTestAccount(email);
  const { sb } = await signedIn(email);
  return {
    sb,
    async add(title, content) {
      const { data, error } = await sb.rpc('create_document', { p_title: title, p_content: content, p_folder_id: null });
      if (error) throw error;
      return data.id;
    },
    async write(id, content) {
      const { error } = await sb.from('documents').update({ content }).eq('id', id);
      if (error) throw error;
    },
    /** Resolves { token, error }: error is what the database answered when it refused. */
    async share(id) {
      const token = newToken();
      const { error } = await sb.from('documents').update({ share_token: token }).eq('id', id);
      return { token, error };
    },
    async unshare(id) {
      const { error } = await sb.from('documents').update({ share_token: null }).eq('id', id);
      if (error) throw error;
    },
  };
}

test('an account that has not been reviewed shares pages with links shown as text', async ({ page, request }) => {
  const me = await account(TEST_EMAIL);
  const id = await me.add('Reading list', '# Reading list\n\nSee [the docs](https://example.com/docs) and <https://example.org/>.\n\n[Back to the top](#reading-list)\n');
  const { token, error } = await me.share(id);
  expect(error).toBeNull();
  expect((await request.get(`/s/${token}`)).status()).toBe(200);

  await page.goto(`/s/${token}`);
  const doc = page.locator('#doc');
  await expect(doc.locator('h1')).toHaveText('Reading list');
  await expect(doc.locator('a[href^="http"]')).toHaveCount(0);
  await expect(doc).toContainText('the docs (https://example.com/docs)');
  await expect(doc).toContainText('and https://example.org/.');
  await expect(doc.locator('a[href="#reading-list"]')).toHaveText('Back to the top');
  await expect(page.locator('#note')).toContainText('Links in this document are shown as text');
  await expect(page.locator('#note a')).toHaveAttribute('href', '/acceptable-use#new-accounts');
  await expect(page.getByRole('link', { name: /Write your own/ })).toHaveAttribute('href', '/?from=share');

  // A reader reports the page.
  await page.getByRole('button', { name: 'Report this document' }).click();
  await page.getByLabel('What is wrong with this document?').fill('A report from the end-to-end tests.');
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Thank you. The report was sent and will be looked at.')).toBeVisible();
});

test('an account that has not been reviewed can share three documents, and none full of links', async ({ request }) => {
  const me = await account(TEST_EMAIL);
  const ids = [];
  for (let i = 1; i <= 4; i++) ids.push(await me.add(`Note ${i}`, `Note ${i}.\n`));
  const tokens = [];
  for (const id of ids.slice(0, 3)) {
    const shared = await me.share(id);
    expect(shared.error).toBeNull();
    tokens.push(shared.token);
  }
  expect((await me.share(ids[3])).error).toMatchObject({ code: 'HL403', details: 'limit' });

  // A link that was stopped answers 404, and makes room for another one.
  await me.unshare(ids[0]);
  expect((await request.get(`/s/${tokens[0]}`)).status()).toBe(404);
  const heavy = await me.add('Links', `${links(5)}\n`);
  expect((await me.share(heavy)).error).toMatchObject({ code: 'HL403', details: 'links' });
  expect((await me.share(ids[3])).error).toBeNull();

  // Links added after sharing: the link stops working.
  expect((await request.get(`/s/${tokens[1]}`)).status()).toBe(200);
  await me.write(ids[1], `${links(5)}\n`);
  const dead = await request.get(`/s/${tokens[1]}`);
  expect(dead.status()).toBe(404);
  expect(dead.headers()['x-robots-tag']).toBe('noindex');
  expect(await dead.text()).toContain('This link is not shared (any more).');

  // Addresses that never were a link.
  expect((await request.get(`/s/${newToken()}`)).status()).toBe(404);
  expect((await request.get('/s/not-a-token')).status()).toBe(404);
});

test('the share dialog explains a refusal and takes a request for a review', async ({ page }) => {
  await register(page);
  await newDocWith(page, `# Links\n\n${links(5)}\n`);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: /Share read-only link/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Share a read-only link' });
  await expect(dialog.getByText('Your account has not been reviewed yet')).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Sharing rules' })).toHaveAttribute('href', '/acceptable-use');

  await dialog.getByRole('button', { name: 'Create link' }).click();
  await expect(dialog.getByRole('alert')).toContainText('documents with 5 or more links to other sites can only be shared from a reviewed account');
  await expect(dialog.getByRole('button', { name: 'Create link' })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Ask for a review' }).click();
  await expect(dialog.getByText('Your request was sent. Reviews are usually done within a week.')).toBeVisible();
});

test('a reviewed account shares clickable links, marked as user content', async ({ page }) => {
  const me = await account(TRUSTED_EMAIL);
  const ids = [];
  for (let i = 1; i <= 4; i++) ids.push(await me.add(`Sources ${i}`, `# Sources ${i}\n\n${links(6)}\n`));
  let token;
  for (const id of ids) {
    const shared = await me.share(id);
    expect(shared.error).toBeNull();
    token = shared.token;
  }

  await page.goto(`/s/${token}`);
  await expect(page.locator('#doc h1')).toHaveText('Sources 4');
  const anchors = page.locator('#doc a[href^="https://example.com/"]');
  await expect(anchors).toHaveCount(6);
  for (const rel of await anchors.evaluateAll((list) => list.map((a) => a.rel))) expect(rel).toBe('nofollow ugc noopener noreferrer');
  await expect(page.locator('#note')).toBeHidden();
});

test('an account with sharing switched off cannot create a link', async ({ page }) => {
  const me = await account(BLOCKED_EMAIL);
  const id = await me.add('Note', 'Just a note.\n');
  expect((await me.share(id)).error).toMatchObject({ code: 'HL403', details: 'blocked' });

  await register(page, BLOCKED_EMAIL);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: /Share read-only link/ }).click();
  const dialog = page.getByRole('dialog', { name: 'Share a read-only link' });
  await expect(dialog.getByRole('alert')).toContainText('Sharing is switched off for this account');
  await expect(dialog.getByRole('button', { name: 'Create link' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Ask for a review' })).toBeVisible();
});
