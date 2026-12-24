// The anonymous daily totals: client/src/track.js sends them, public.track in
// supabase/migrations/20261224100000_counters.sql adds them up. A browser test switches
// counting on and answers the request itself, so no test adds to the real totals.
import { test, expect } from './fixtures.mjs';
import { resetTestAccount, signedIn, TEST_EMAIL } from './account.mjs';
import { sourceOf, pageOf } from '../client/src/track.js';
import { randomBytes } from 'node:crypto';

const TRACK = '**/rest/v1/rpc/track';

/** Switches counting on for this page; resolves to the list of what the page sent so far. */
async function counted(page) {
  const sent = [];
  await page.addInitScript(() => {
    window.__hashliteCountAnyway = true;
  });
  await page.route(TRACK, (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  return sent;
}

const entry = (event, page, detail = '') => ({ p_event: event, p_page: page, p_detail: detail });
const of = (sent, event) => sent.filter((s) => s.p_event === event);

test('where a visit came from is reduced to its kind', () => {
  const home = 'https://hashlite.io/';
  expect(sourceOf('', home)).toBe('direct');
  expect(sourceOf('https://www.google.com/', home)).toBe('search');
  expect(sourceOf('https://www.google.co.uk/search?q=markdown', home)).toBe('search');
  expect(sourceOf('https://www.bing.com/search?q=markdown+editor', home)).toBe('search');
  expect(sourceOf('https://duckduckgo.com/', home)).toBe('search');
  expect(sourceOf('android-app://com.google.android.googlequicksearchbox/', home)).toBe('search');
  expect(sourceOf('https://chatgpt.com/', home)).toBe('ai');
  expect(sourceOf('https://www.perplexity.ai/search/abc', home)).toBe('ai');
  expect(sourceOf('https://gemini.google.com/app', home)).toBe('ai'); // not "search"
  expect(sourceOf('', 'https://hashlite.io/markdown-to-word?utm_source=chatgpt.com')).toBe('ai');
  expect(sourceOf('https://mail.google.com/', home)).toBe('other'); // a link in an email
  expect(sourceOf('https://news.ycombinator.com/item?id=1', home)).toBe('other');
  expect(sourceOf('https://hashlite.io/guide', home)).toBe('internal');
  expect(sourceOf('https://hashlite.io/s/abcdefghijklmnopqrstuv', home)).toBe('share');
  expect(sourceOf('', 'https://hashlite.io/?from=share')).toBe('share');
  expect(sourceOf('not an address', home)).toBe('direct');
});

test('a page is counted by its path, without tokens or ids', () => {
  expect(pageOf('/')).toBe('/');
  expect(pageOf('/markdown-to-word/')).toBe('/markdown-to-word');
  expect(pageOf('/learn/markdown-tables/index.html')).toBe('/learn/markdown-tables');
  expect(pageOf('/s/abcdefghijklmnopqrstuv')).toBe('/s');
  expect(pageOf('/app')).toBe('/app');
  expect(pageOf('/oauth/authorize')).toBe('/oauth');
  expect(pageOf('/wp-login.php')).toBe('/other');
  expect(pageOf('/anything/at/all', '/404')).toBe('/404'); // the 404 page names itself
});

test('nothing is counted for an automated browser', async ({ page }) => {
  const requests = [];
  page.on('request', (req) => {
    if (req.url().includes('/rpc/track')) requests.push(req.url());
  });
  await page.goto('/');
  await page.locator('#try .cm-content').click();
  await page.keyboard.type('Not counted. ');
  await expect(page.locator('.he-stored')).toHaveText('Saved in this browser');
  expect(requests).toEqual([]);
});

test('a visit from a search engine is one view of that page', async ({ page }) => {
  const sent = await counted(page);
  await page.goto('/markdown-to-word', { referer: 'https://www.google.com/' });
  await expect(page.locator('#try.ready')).toBeVisible();
  await expect.poll(() => sent).toEqual([entry('view', '/markdown-to-word', 'search')]);
});

test('editing, pasting and exports are counted, each use of the editor once', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const sent = await counted(page);
  await page.goto('/?utm_source=chatgpt.com');
  await expect.poll(() => sent).toEqual([entry('view', '/', 'ai')]);

  await page.locator('#try .cm-content').click();
  await page.keyboard.type('Some text. ');
  await page.keyboard.type('More text.');
  await expect.poll(() => of(sent, 'tool')).toEqual([entry('tool', '/', 'edit')]);

  await page.evaluate(() => navigator.clipboard.writeText('pasted'));
  await page.keyboard.press('ControlOrMeta+V');
  await expect.poll(() => of(sent, 'tool')).toEqual([entry('tool', '/', 'edit'), entry('tool', '/', 'paste')]);

  await page.getByRole('button', { name: 'More actions' }).click();
  await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Download Markdown (.md)' }).click()]);
  await page.getByRole('button', { name: 'More actions' }).click();
  await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', { name: 'Download HTML (.html)' }).click()]);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Copy as formatted text' }).click();
  await expect.poll(() => of(sent, 'export')).toEqual([entry('export', '/', 'md'), entry('export', '/', 'html'), entry('export', '/', 'formatted')]);

  // Nothing but the fixed words leaves the page: no text, no title.
  expect(JSON.stringify(sent)).not.toMatch(/Some text|pasted/);
});

test('the viewer counts how a document was opened: picked, dropped or pasted', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const sent = await counted(page);
  await page.goto('/markdown-viewer');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('.he-drop-btn').click()]);
  await chooser.setFiles({ name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from('# Picked') });
  await expect(page.locator('.he-preview h1')).toHaveText('Picked');
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File(['# Dropped'], 'b.md', { type: 'text/markdown' }));
    document.body.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('.he-preview h1')).toHaveText('Dropped');
  await page.evaluate(() => navigator.clipboard.writeText('# Pasted'));
  await page.locator('.he-preview').click();
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.locator('.he-preview h1')).toHaveText('Pasted');
  const open = (detail) => entry('open', '/markdown-viewer', detail);
  await expect.poll(() => of(sent, 'open')).toEqual([open('file'), open('drop'), open('paste')]);
  expect(JSON.stringify(sent)).not.toMatch(/Picked|Dropped|Pasted|a\.md|b\.md/); // no text and no file name leaves the page
});

test('a document handed over in a link, and the table tool, are counted', async ({ page }) => {
  const sent = await counted(page);
  await page.goto(`/#text=${encodeURIComponent('# From a link')}`);
  await expect(page.locator('#try .markdown-body h1')).toHaveText('From a link');
  await expect.poll(() => of(sent, 'open')).toEqual([entry('open', '/', 'link')]);

  await page.goto('/csv-to-markdown-table');
  await page.locator('#tt-input').fill('a,b\n1,2');
  await expect.poll(() => of(sent, 'tool')).toEqual([entry('tool', '/csv-to-markdown-table', 'csv')]);
});

test('the sign-up form and a shared page are counted without anything about the visitor', async ({ page }) => {
  await resetTestAccount(TEST_EMAIL);
  const { sb } = await signedIn(TEST_EMAIL);
  const { data: doc, error } = await sb.rpc('create_document', { p_title: 'Counted', p_content: '# Counted page', p_folder_id: null });
  if (error) throw error;
  const token = randomBytes(16).toString('base64url');
  const shared = await sb.from('documents').update({ share_token: token }).eq('id', doc.id);
  if (shared.error) throw shared.error;

  const sent = await counted(page);
  await page.goto(`/s/${token}`);
  await expect(page.locator('#doc h1')).toHaveText('Counted page');
  await expect.poll(() => sent).toEqual([entry('view', '/s', 'direct')]);
  expect(JSON.stringify(sent)).not.toContain(token);

  // "Write your own" on a shared page leads to the editor; that visit counts as coming from a share.
  await page.getByRole('link', { name: /Write your own/ }).click();
  await expect(page.locator('#try.ready')).toBeVisible();
  await expect.poll(() => of(sent, 'view').at(-1)).toEqual(entry('view', '/', 'share'));

  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  await expect.poll(() => of(sent, 'signup_start')).toEqual([entry('signup_start', '/app')]);
  // The request carries the site's public key only: no sign-in, no cookie.
  const [request] = await Promise.all([
    page.waitForRequest(TRACK),
    page.goto('/guide'),
  ]);
  expect(request.headers().authorization).toBeUndefined();
  expect(request.headers().cookie).toBeUndefined();
});
