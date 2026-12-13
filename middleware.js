// Runs on Vercel before a share link (/s/<token>) is served. A link that does not work
// (unknown, stopped, or switched off under the sharing rules) gets a real 404 instead of
// the page shell, so search engines and link checkers see that nothing is there.
// When the database cannot say in time, the page is served as before; it then shows
// the same message itself.
export const config = { matcher: '/s/:token' };

// "Carry on and serve the page": the response Vercel's next() helper (@vercel/functions)
// builds. Written out here so this file needs no package.
const next = () => new Response(null, { headers: { 'x-middleware-next': '1' } });

// The same public (publishable) key the website itself uses.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vqyhrsjyyuespscyjzpd.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_jUWXGB7AaQLMcWmPddsSfQ_SltDh3rE';
const TIMEOUT_MS = 2500;

const NOT_FOUND = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <meta name="color-scheme" content="light dark" />
    <title>Not available – Hashlite</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <style>
      body { font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; max-width: 560px; margin: 15vh auto; padding: 0 24px; }
      h1 { font-size: 28px; margin: 0 0 8px; }
      a { color: inherit; }
    </style>
  </head>
  <body>
    <main>
      <h1>Not available</h1>
      <p>This link is not shared (any more).</p>
      <p><a href="/">Go to Hashlite</a></p>
    </main>
  </body>
</html>
`;

/** true or false when the database answered, null when it could not be asked. */
async function linkWorks(token) {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/share_link_ok`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ p_token: token }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const answer = await res.json();
    return typeof answer === 'boolean' ? answer : null;
  } catch {
    return null;
  }
}

export default async function middleware(request) {
  const token = new URL(request.url).pathname.split('/')[2] ?? '';
  const works = /^[\w-]{22}$/.test(token) ? await linkWorks(token) : false;
  if (works !== false) return next();
  return new Response(request.method === 'HEAD' ? null : NOT_FOUND, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'no-referrer',
    },
  });
}
