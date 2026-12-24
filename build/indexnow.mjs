// Tells IndexNow (Bing, Yandex, Seznam, Naver…) which pages changed, so they are crawled
// again soon. Google does not take part in IndexNow. Run by .github/workflows/indexnow.yml
// after a production deploy; unchanged pages are not submitted again.
//
//   node build/indexnow.mjs --since <commit>   pages whose entry in build/lastmod.json differs from that commit
//   node build/indexnow.mjs --all              every public page
//   add --dry-run to print the addresses without sending them
//
// The key is public by design: the file client/public/<key>.txt proves the site owns it.
import { execFileSync } from 'node:child_process';
import { changedPaths, readLastmod } from './lastmod.mjs';

const args = process.argv.slice(2);
const since = args.includes('--since') ? args[args.indexOf('--since') + 1] : '';
const SITE = (process.env.SITE || 'https://hashlite.io').replace(/\/+$/, '');
const KEY = process.env.INDEXNOW_KEY || 'ad436353fe883c0341beda944d922d98';

if (!since && !args.includes('--all')) {
  console.error('Give --since <commit> or --all.');
  process.exit(2);
}

/** build/lastmod.json as it was at a commit; null if that commit is unknown or older than the file. */
function lastmodAt(commit) {
  try {
    return JSON.parse(execFileSync('git', ['show', `${commit}:build/lastmod.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch {
    return null;
  }
}

const now = readLastmod();
const before = since ? lastmodAt(since) : null;
const paths = before ? changedPaths(now, before) : Object.keys(now);
if (since && !before) console.log(`No build/lastmod.json at ${since}: submitting every page.`);

if (!paths.length) {
  console.log('No page changed; nothing to submit.');
  process.exit(0);
}

const urlList = paths.map((path) => `${SITE}${path}`);
console.log(`${urlList.length} page(s):\n${urlList.join('\n')}`);
if (args.includes('--dry-run')) process.exit(0);

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow answered HTTP ${response.status}`);
if (!response.ok) process.exit(1);
