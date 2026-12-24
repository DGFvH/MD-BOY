import { defineConfig, loadEnv } from 'vite';
import { PUBLIC_PAGES, applyPublicUrl, normalizePublicUrl, robotsTxt, sitemapXml, llmsTxt } from './build/site.mjs';
import { sitemapDates } from './build/lastmod.mjs';
import { TOOLS } from './build/tools.mjs';
import { fileURLToPath } from 'node:url';

// @vscode/markdown-it-katex depends on an older KaTeX. The app passes it the top-level
// KaTeX (whose CSS it loads), so point the plugin's own import there too: one copy, one version.
function singleKatex() {
  const importer = fileURLToPath(new URL('./client/src/preview.js', import.meta.url));
  return {
    name: 'hashlite:single-katex',
    enforce: 'pre',
    resolveId(source, from) {
      if (source === 'katex' && from?.includes('@vscode/markdown-it-katex')) {
        return this.resolve('katex', importer, { skipSelf: true });
      }
    },
  };
}

// Fills %PUBLIC_URL%, %LASTMOD% and %LASTMOD_TEXT% in every page and writes robots.txt,
// sitemap.xml and llms.txt. The dates (the sitemap's, %LASTMOD% for "dateModified", and
// %LASTMOD_TEXT% for the "Last updated" line people read) come from build/lastmod.json:
// the day each page's content last changed. Without a public URL, tags that need an absolute
// address are left out.
// "2026-12-24" as "24 December 2026".
const dayInWords = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function publicSite(publicUrl) {
  const base = normalizePublicUrl(publicUrl);
  const dates = sitemapDates();
  const pathOf = new Map(PUBLIC_PAGES.map((p) => [`/${p.file}`, p.path]));
  const today = new Date().toISOString().slice(0, 10);
  return {
    name: 'hashlite:public-site',
    transformIndexHtml: {
      order: 'post',
      handler: (html, ctx) => {
        const day = dates[pathOf.get(ctx.path)] ?? today;
        return applyPublicUrl(html, base).replaceAll('%LASTMOD%', day).replaceAll('%LASTMOD_TEXT%', dayInWords(day));
      },
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(base) });
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt(base) });
      if (base) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(base, dates) });
    },
  };
}

const ROOT_DIR = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => ({
  root: 'client',
  envDir: ROOT_DIR,
  plugins: [singleKatex(), publicSite(loadEnv(mode, ROOT_DIR, 'VITE_').VITE_PUBLIC_URL)],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
    // Public pages (landing, guide, privacy, 404) are plain HTML + a little CSS;
    // the editor lives at /app.
    rollupOptions: {
      input: {
        landing: fileURLToPath(new URL('./client/index.html', import.meta.url)),
        app: fileURLToPath(new URL('./client/app/index.html', import.meta.url)),
        guide: fileURLToPath(new URL('./client/guide/index.html', import.meta.url)),
        privacy: fileURLToPath(new URL('./client/privacy/index.html', import.meta.url)),
        'acceptable-use': fileURLToPath(new URL('./client/acceptable-use/index.html', import.meta.url)),
        notFound: fileURLToPath(new URL('./client/404.html', import.meta.url)),
        share: fileURLToPath(new URL('./client/s/index.html', import.meta.url)),
        learn: fileURLToPath(new URL('./client/learn/index.html', import.meta.url)),
        'markdown-to-pdf': fileURLToPath(new URL('./client/learn/markdown-to-pdf/index.html', import.meta.url)),
        'markdown-tables': fileURLToPath(new URL('./client/learn/markdown-tables/index.html', import.meta.url)),
        'markdown-math-and-diagrams': fileURLToPath(new URL('./client/learn/markdown-math-and-diagrams/index.html', import.meta.url)),
        'markdown-vs-rich-text': fileURLToPath(new URL('./client/learn/markdown-vs-rich-text/index.html', import.meta.url)),
        'ai-chat-to-document': fileURLToPath(new URL('./client/learn/ai-chat-to-document/index.html', import.meta.url)),
        'how-to-open-md-file': fileURLToPath(new URL('./client/learn/how-to-open-md-file/index.html', import.meta.url)),
        tools: fileURLToPath(new URL('./client/tools/index.html', import.meta.url)),
        connect: fileURLToPath(new URL('./client/connect/index.html', import.meta.url)),
        authorize: fileURLToPath(new URL('./client/oauth/authorize/index.html', import.meta.url)),
        ...Object.fromEntries(TOOLS.map((t) => [t.slug, fileURLToPath(new URL(`./client/${t.slug}/index.html`, import.meta.url))])),
      },
    },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
}));
