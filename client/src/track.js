// Anonymous daily totals: how often a page is opened, from what kind of place, and which
// features are used. Nothing is stored in the browser and nothing identifies a visitor: no
// cookie, no id, and not the address of the page they came from (only its kind: "search",
// "ai", ...). The request carries no sign-in. The database adds one to that day's counter:
// public.track in supabase/migrations, described for visitors on /privacy#statistics.

const env = import.meta.env ?? {}; // absent when a test imports this file in Node
const API = env.VITE_SUPABASE_URL;
const KEY = env.VITE_SUPABASE_PUBLISHABLE_KEY;

function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}
const SITE_HOST = hostOf(env.VITE_PUBLIC_URL);

const AI_HOSTS = [
  /(^|\.)chatgpt\.com$/, /(^|\.)openai\.com$/, /(^|\.)claude\.ai$/, /(^|\.)perplexity\.ai$/, /^gemini\.google\.com$/,
  /^copilot\.microsoft\.com$/, /(^|\.)copilot\.com$/, /(^|\.)you\.com$/, /(^|\.)phind\.com$/, /(^|\.)poe\.com$/,
  /(^|\.)deepseek\.com$/, /(^|\.)grok\.com$/, /(^|\.)meta\.ai$/, /(^|\.)mistral\.ai$/, /^duck\.ai$/,
];
// Assistants often open links without a referrer but with ?utm_source=<their name>.
const AI_NAMES = /^(chatgpt|openai|perplexity|claude|gemini|copilot|grok|deepseek|mistral|phind|poe)\b/;
const SEARCH_HOSTS = [
  /^(www\.)?google\.[a-z.]{2,6}$/, /(^|\.)bing\.com$/, /(^|\.)duckduckgo\.com$/, /(^|\.)search\.yahoo\.[a-z.]{2,6}$/,
  /(^|\.)yandex\.[a-z.]{2,6}$/, /^ya\.ru$/, /(^|\.)baidu\.com$/, /(^|\.)ecosia\.org$/, /^search\.brave\.com$/,
  /(^|\.)startpage\.com$/, /(^|\.)qwant\.com$/, /(^|\.)kagi\.com$/, /(^|\.)naver\.com$/, /(^|\.)seznam\.cz$/,
];
const matches = (list, host) => list.some((re) => re.test(host));

/**
 * The kind of place a visit came from: 'ai', 'search', 'share' (a shared document),
 * 'internal' (another page of this site), 'direct' (typed, bookmarked, or an app that sends
 * no referrer) or 'other' (any other site). An AI answer inside a search engine counts as
 * 'search': the browser cannot tell the two apart.
 */
export function sourceOf(referrer, href) {
  const url = new URL(href);
  if (url.searchParams.get('from') === 'share') return 'share';
  if (AI_NAMES.test((url.searchParams.get('utm_source') ?? '').toLowerCase())) return 'ai';
  let ref;
  try {
    ref = new URL(referrer);
  } catch {
    return 'direct';
  }
  const host = ref.hostname.toLowerCase();
  if (host === url.hostname.toLowerCase()) return ref.pathname.startsWith('/s/') ? 'share' : 'internal';
  if (matches(AI_HOSTS, host)) return 'ai';
  if (matches(SEARCH_HOSTS, host)) return 'search';
  // The Google app on Android reports itself as android-app://com.google.android.googlequicksearchbox
  if (ref.protocol === 'android-app:' && host.includes('googlequicksearchbox')) return 'search';
  return 'other';
}

/** The page to count: its path only. Share tokens and document ids never leave the browser. */
export function pageOf(pathname, marked = '') {
  if (marked) return marked; // <html data-page="/404">
  const path = pathname.toLowerCase().replace(/\/index\.html$/, '/').replace(/\/+$/, '') || '/';
  if (path === '/s' || path.startsWith('/s/')) return '/s';
  if (path === '/app' || path.startsWith('/app/')) return '/app';
  if (path.startsWith('/oauth/')) return '/oauth';
  return /^\/[a-z0-9/-]{0,60}$/.test(path) ? path : '/other';
}

const BOTS = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|facebookexternalhit|whatsapp|curl|wget/i;

// Counted on the real site only, and not for crawlers or automated browsers. Browser tests
// switch counting on with window.__hashliteCountAnyway and answer the request themselves.
function counting() {
  if (!API || !KEY) return false;
  if (globalThis.__hashliteCountAnyway === true) return true;
  if (!SITE_HOST || location.hostname.toLowerCase() !== SITE_HOST) return false;
  return !navigator.webdriver && !BOTS.test(navigator.userAgent);
}

/** Adds one to today's counter for this page. Never throws and never waits. */
export function count(event, detail = '') {
  try {
    if (!counting()) return;
    fetch(`${API}/rest/v1/rpc/track`, {
      method: 'POST',
      keepalive: true, // also when the page is left right after, as with "Save"
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ p_event: event, p_page: pageOf(location.pathname, document.documentElement.dataset.page), p_detail: detail }),
    }).catch(() => {});
  } catch {
    // Counting must never get in the way of the page.
  }
}

const seen = new Set();
/** The same, at most once per page load: "this visit used the editor", not every keystroke. */
export function countOnce(event, detail = '') {
  const key = `${event}:${detail}`;
  if (seen.has(key)) return;
  seen.add(key);
  count(event, detail);
}

/** One view per page load, with where the visit came from. Pages loaded ahead of time count when shown. */
export function countView() {
  const go = () => countOnce('view', sourceOf(document.referrer, location.href));
  if (document.prerendering) document.addEventListener('prerenderingchange', go, { once: true });
  else go();
}
