// Keeps build/lastmod.json: for every public page, a fingerprint of its content and the day
// that content last changed. The sitemap's <lastmod> comes from this file, so a date moves
// only when the page itself changes, not on every deploy.
//
//   npm run gen:lastmod              bring the file up to date after editing pages; commit it
//   npm run gen:lastmod -- --check   exit 1 if the file is out of date (tests/site.test.mjs)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PUBLIC_PAGES, pageFingerprint } from './site.mjs';

const CLIENT = fileURLToPath(new URL('../client/', import.meta.url));
const FILE = fileURLToPath(new URL('./lastmod.json', import.meta.url));
const today = () => new Date().toISOString().slice(0, 10);

/** The committed file: { "/path": { "hash": "…", "date": "YYYY-MM-DD" } }. */
export function readLastmod() {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    return {};
  }
}

export function currentFingerprints() {
  return Object.fromEntries(PUBLIC_PAGES.map((p) => [p.path, pageFingerprint(readFileSync(CLIENT + p.file, 'utf8'))]));
}

/** `stored` brought up to date: a page that is new or whose content changed gets `date`. */
export function refreshed(stored, prints, date) {
  return Object.fromEntries(
    Object.entries(prints).map(([path, hash]) => [path, stored[path]?.hash === hash ? stored[path] : { hash, date }]),
  );
}

/** Paths that differ between two versions of the file, removed pages included. */
export function changedPaths(now, before) {
  const changed = Object.keys(now).filter((path) => before[path]?.hash !== now[path].hash);
  const removed = Object.keys(before).filter((path) => !(path in now));
  return [...changed, ...removed];
}

/**
 * path -> date, for the sitemap. A page that changed after the file was last written gets
 * today's date, so the sitemap is right even then; the tests fail until the file is updated.
 */
export function sitemapDates(date = today()) {
  const fresh = refreshed(readLastmod(), currentFingerprints(), date);
  return Object.fromEntries(Object.entries(fresh).map(([path, entry]) => [path, entry.date]));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const stored = readLastmod();
  const fresh = refreshed(stored, currentFingerprints(), today());
  const stale = changedPaths(fresh, stored);
  if (process.argv.includes('--check')) {
    if (stale.length) {
      console.error(`build/lastmod.json is out of date for: ${stale.join(', ')}\nRun "npm run gen:lastmod" and commit the result.`);
      process.exit(1);
    }
    console.log('build/lastmod.json is up to date.');
  } else {
    writeFileSync(FILE, `${JSON.stringify(fresh, null, 2)}\n`);
    console.log(stale.length ? `Updated: ${stale.join(', ')}` : 'Nothing changed.');
  }
}
