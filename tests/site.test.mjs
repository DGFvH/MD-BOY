// Checks on the public website's source that need no browser: sitemap dates, structured
// data, internal links and the redirect of the old address. Run with: npm run test:site
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PUBLIC_PAGES, applyPublicUrl, pageFingerprint, sitemapXml } from '../build/site.mjs';
import { changedPaths, currentFingerprints, readLastmod, refreshed, sitemapDates } from '../build/lastmod.mjs';
import { TOOLS } from '../build/tools.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const source = (page) => readFileSync(`${ROOT}client/${page.file}`, 'utf8');
const PAGES = PUBLIC_PAGES.map((page) => ({ ...page, html: source(page) }));
const byPath = new Map(PAGES.map((page) => [page.path, page]));
const mainOf = (html) => html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
const linksIn = (html) => [...html.matchAll(/<a\s[^>]*href="(\/[^"]*)"/g)].map((m) => m[1].replace(/[#?].*$/, '').replace(/(.)\/$/, '$1'));
const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse(m[1]);
    return data['@graph'] ?? [data];
  });

test('the fingerprint follows the title, description and main content only', () => {
  const page = (title, description, main, footer = 'a') =>
    `<html><head><title>${title}</title>\n<meta name="description" content="${description}" /></head><body><header>x</header><main id="main">${main}</main><footer>${footer}</footer></body></html>`;
  const base = pageFingerprint(page('T', 'D', '<p>Hello</p>'));
  assert.equal(pageFingerprint(page('T', 'D', '<p>Hello</p>', 'another footer')), base);
  assert.equal(pageFingerprint(page('T', 'D', '<p>Hello</p>').replace('<p>Hello</p>', '  <p>Hello</p>\n ')), base);
  assert.notEqual(pageFingerprint(page('T2', 'D', '<p>Hello</p>')), base);
  assert.notEqual(pageFingerprint(page('T', 'D2', '<p>Hello</p>')), base);
  assert.notEqual(pageFingerprint(page('T', 'D', '<p>Hello!</p>')), base);
  for (const p of PAGES) assert.ok(mainOf(p.html).length > 200, `${p.path} has a <main>`);
});

test('a date moves only when the page changed', () => {
  const stored = { '/a': { hash: '1', date: '2026-01-01' }, '/b': { hash: '2', date: '2026-02-02' }, '/gone': { hash: '9', date: '2026-03-03' } };
  const fresh = refreshed(stored, { '/a': '1', '/b': 'changed', '/new': '5' }, '2026-12-31');
  assert.deepEqual(fresh, { '/a': { hash: '1', date: '2026-01-01' }, '/b': { hash: 'changed', date: '2026-12-31' }, '/new': { hash: '5', date: '2026-12-31' } });
  assert.deepEqual(changedPaths(fresh, stored).sort(), ['/b', '/gone', '/new']);
  assert.deepEqual(changedPaths(stored, stored), []);
});

test('build/lastmod.json is up to date (run "npm run gen:lastmod" after editing a page)', () => {
  const stored = readLastmod();
  const prints = currentFingerprints();
  assert.deepEqual(Object.keys(stored).sort(), PUBLIC_PAGES.map((p) => p.path).sort());
  const today = new Date().toISOString().slice(0, 10);
  for (const [path, entry] of Object.entries(stored)) {
    assert.equal(entry.hash, prints[path], `${path} changed since build/lastmod.json was written`);
    assert.match(entry.date, /^\d{4}-\d\d-\d\d$/);
    assert.ok(entry.date <= today, `${path} is dated in the future`);
  }
});

test('the sitemap lists every public page with its own date and no priority', () => {
  const dates = sitemapDates();
  const xml = sitemapXml('https://example.test', dates);
  assert.equal((xml.match(/<url>/g) ?? []).length, PUBLIC_PAGES.length);
  for (const page of PUBLIC_PAGES) {
    assert.ok(xml.includes(`<url><loc>https://example.test${page.path}</loc><lastmod>${readLastmod()[page.path].date}</lastmod></url>`), page.path);
  }
  assert.ok(!xml.includes('<priority>') && !xml.includes('<changefreq>'));
  assert.ok(new Set(Object.values(dates)).size > 1, 'pages changed on different days');
});

test('structured data parses, and has no FAQ or HowTo markup', () => {
  for (const page of PAGES) {
    const types = jsonLd(page.html).map((item) => item['@type']);
    assert.ok(!types.includes('FAQPage') && !types.includes('HowTo'), `${page.path}: ${types}`);
  }
  const home = jsonLd(byPath.get('/').html);
  const organizations = PAGES.flatMap((page) => jsonLd(page.html)).filter((item) => item['@type'] === 'Organization');
  assert.equal(organizations.length, 1);
  assert.equal(organizations[0]['@id'], '%PUBLIC_URL%/#organization');
  assert.equal(organizations[0].name, 'Hashlite');
  assert.ok(existsSync(`${ROOT}client/public/${organizations[0].logo.replace('%PUBLIC_URL%/', '')}`));
  assert.equal(home.find((item) => item['@type'] === 'WebSite').publisher['@id'], organizations[0]['@id']);
  // The questions themselves stay on the pages as text.
  assert.ok(mainOf(byPath.get('/').html).includes('Do I need an account?'));
  assert.ok(mainOf(byPath.get('/markdown-to-word').html).includes('<details>'));
  // A stated modification date is filled in from build/lastmod.json when the site is built.
  for (const page of PAGES) {
    for (const item of jsonLd(page.html)) if ('dateModified' in item) assert.equal(item.dateModified, '%LASTMOD%', page.path);
  }
});

test('titles fit in search results, and each tool page has its own example and date', () => {
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');
  for (const page of PAGES) {
    const title = decode(page.html.match(/<title>([^<]*)<\/title>/)[1]);
    assert.ok(title.length <= 60, `${page.path}: the title has ${title.length} characters: ${title}`);
  }
  assert.equal(new Set(PAGES.map((page) => page.html.match(/<title>([^<]*)<\/title>/)[1])).size, PAGES.length, 'no two pages share a title');
  // A page that only repeats another page's example adds nothing for a searcher.
  const samples = TOOLS.map((tool) => tool.sample).filter(Boolean);
  assert.equal(new Set(samples).size, samples.length, 'no two tool pages share an example');
  // The date people read is the same one the sitemap gives: filled in when the site is built.
  for (const tool of TOOLS) {
    const html = byPath.get(`/${tool.slug}`).html;
    assert.ok(mainOf(html).includes('<p class="updated">Last updated <time datetime="%LASTMOD%">%LASTMOD_TEXT%</time></p>'), tool.slug);
    assert.ok(tool.title.includes(' | Hashlite') && tool.intro.length > 150, tool.slug);
  }
});

test('internal links point to pages that exist', () => {
  const known = new Set([...byPath.keys(), '/app']);
  for (const page of PAGES) {
    for (const href of linksIn(page.html)) {
      assert.ok(known.has(href) || existsSync(`${ROOT}client/public${href}`), `${page.path} links to ${href}, which does not exist`);
    }
  }
});

test('tools and guides link to each other, and no page is nearly unlinked', () => {
  const inbound = new Map(PAGES.map((page) => [page.path, new Set()]));
  for (const page of PAGES) {
    for (const href of new Set(linksIn(mainOf(page.html)))) if (href !== page.path) inbound.get(href)?.add(page.path);
  }
  const isGuide = (path) => path === '/guide' || path.startsWith('/learn/');
  for (const tool of TOOLS) {
    const path = `/${tool.slug}`;
    assert.ok(tool.guides.length > 0, `${path} names a guide`);
    for (const [href] of tool.guides) assert.ok(linksIn(mainOf(byPath.get(path).html)).includes(href), `${path} links to ${href}`);
    assert.ok([...inbound.get(path)].some(isGuide), `${path} is linked from a guide`);
  }
  for (const [path, from] of inbound) {
    if (path === '/') continue;
    const least = path === '/privacy' || path === '/acceptable-use' ? 1 : 3; // those two are in every footer
    assert.ok(from.size >= least, `${path} is linked from ${from.size} page(s): ${[...from]}`);
  }
  assert.ok(inbound.get('/connect').size >= 5, `/connect: ${[...inbound.get('/connect')]}`);
  assert.ok(inbound.get('/learn/ai-chat-to-document').size >= 8, `/learn/ai-chat-to-document: ${[...inbound.get('/learn/ai-chat-to-document')]}`);
});

test('the old vercel.app address redirects to hashlite.io', () => {
  const { redirects } = JSON.parse(readFileSync(`${ROOT}vercel.json`, 'utf8'));
  const rules = redirects.filter((r) => r.has?.some((h) => h.type === 'host'));
  // Two rules: on Vercel "/:path*" does not match the home page itself.
  assert.deepEqual(rules.map((r) => [r.source, r.destination, r.permanent]), [
    ['/', 'https://hashlite.io/', true],
    ['/:path*', 'https://hashlite.io/:path*', true],
  ]);
  for (const rule of rules) {
    const host = new RegExp(`^${rule.has[0].value}$`);
    assert.ok(host.test('md-boy.vercel.app'));
    assert.ok(!host.test('hashlite.io') && !host.test('md-boy-git-some-branch.vercel.app'));
  }
});


test('/connect has install links that fill in the name and address of each connector', () => {
  const page = source(byPath.get('/connect'));
  // The links that open the "Add custom connector" window, not the plain link to the Connectors page.
  const links = (html) =>
    [...html.matchAll(/href="(https:\/\/claude\.ai\/[^"]*)"/g)].map((m) => new URL(m[1].replaceAll('&amp;', '&'))).filter((url) => url.searchParams.has('modal'));
  const found = links(applyPublicUrl(page, 'https://hashlite.io'));
  assert.deepEqual(found.map((url) => [url.origin + url.pathname, ...['modal', 'connectorName', 'connectorUrl'].map((key) => url.searchParams.get(key))]), [
    ['https://claude.ai/customize/connectors', 'add-custom-connector', 'Hashlite', 'https://hashlite.io/api/mcp'],
    ['https://claude.ai/customize/connectors', 'add-custom-connector', 'Hashlite documents', 'https://hashlite.io/api/account-mcp'],
  ]);
  // A build without a public address has no address to put in the link, so it leaves the buttons out.
  const bare = applyPublicUrl(page, '');
  assert.equal(links(bare).length, 0);
  assert.ok(!bare.includes('%PUBLIC_URL'));
});

test('the MCP Registry can read its proof file on this domain', () => {
  // Only the public half of a signing key; the registry reads it when a new entry is published.
  const proof = readFileSync(`${ROOT}client/public/.well-known/mcp-registry-auth`, 'utf8');
  assert.match(proof, /^v=MCPv1; k=ed25519; p=[A-Za-z0-9+/]{43}=\n$/);
  const { headers } = JSON.parse(readFileSync(`${ROOT}vercel.json`, 'utf8'));
  const rule = headers.find((h) => h.source === '/.well-known/mcp-registry-auth');
  assert.equal(rule.headers.find((h) => h.key === 'Content-Type').value, 'text/plain; charset=utf-8');
});
