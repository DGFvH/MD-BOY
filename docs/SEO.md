# SEO and GEO plan

How Hashlite gets found by search engines (SEO) and cited by AI answer engines such as
ChatGPT, Perplexity, Claude and Google AI Overviews (GEO).

## Goals

1. Rank for "online Markdown editor" style queries. The home page *is* the editor, so a
   visitor can start typing or pasting at once, with no sign-up.
2. Rank for Markdown syntax queries ("Markdown cheat sheet", "Markdown table") with `/guide`,
   and turn some of that traffic into users.
3. Be the tool AI assistants name, with correct facts, when someone asks for a free Markdown
   editor with live preview, math or diagrams, and above all when someone asks what to do with
   the Markdown an AI assistant just wrote (view it, fix it, turn it into a PDF or a Word/Docs
   document).

## Pages, keywords and search intent

| Page | Primary keywords | Secondary | Intent |
| --- | --- | --- | --- |
| `/` | free online markdown editor, markdown editor with live preview, online markdown viewer | markdown editor online, markdown preview, markdown to pdf/html, mermaid / math markdown editor, self-hosted markdown editor | Transactional: find a tool and start writing |
| `/guide` | markdown cheat sheet | markdown syntax, markdown table, markdown task list, markdown footnote, markdown callout, markdown math | Informational: learn or look up syntax |
| `/learn` | learn markdown | markdown tutorial, markdown guide | Informational hub |
| `/learn/ai-chat-to-document` | ai answer to pdf, copy ai answer to word / google docs | paste markdown into google docs, markdown to word, ai chat formatting lost | Informational / task (HowTo) |
| `/learn/markdown-to-pdf` | markdown to pdf | convert markdown to pdf, pandoc markdown to pdf, vs code markdown pdf | Informational / task (HowTo) |
| `/learn/markdown-tables` | markdown table | markdown table alignment, escape pipe in markdown table, markdown table line break, merge cells | Informational |
| `/learn/markdown-math-and-diagrams` | markdown math, mermaid markdown | latex in markdown, katex markdown, mermaid flowchart / sequence / gantt, github math | Informational |
| `/learn/markdown-vs-rich-text` | markdown vs rich text | markdown vs word, markdown vs google docs, why use markdown | Informational / comparison |
| `/privacy` | hashlite privacy | — | Navigational / trust |
| `/app` | — (noindex) | — | The app itself |
| `/404.html` | — (noindex) | — | — |

## On-page checklist (implemented)

- [x] Unique `<title>` (≤ 60 chars) and meta description (140–160 chars) on every page.
- [x] Exactly one `<h1>` per page, with the primary keyword; logical `h2`/`h3` below it.
- [x] Canonical URL, Open Graph (`og:type`, `og:title`, `og:description`, `og:url`, `og:image`,
      `og:site_name`) and Twitter card (`summary_large_image`) tags.
- [x] Social card `public/og.png` (1200×630), icons `favicon.svg`, `icon-192.png`, `icon-512.png`,
      `apple-touch-icon.png`; `theme-color` `#4f46e5`.
- [x] Real app screenshot (`public/screenshot.webp`, 1440×900, ~65 KB) with descriptive alt text
      and explicit width/height (no layout shift).
- [x] JSON-LD: landing has `WebSite` + `SoftwareApplication` (free `Offer`, `featureList`,
      `screenshot`) + `FAQPage` that mirrors the visible FAQ word for word; guide has `TechArticle`;
      `/learn` has `CollectionPage` + `BreadcrumbList`; each article has `TechArticle` (PDF article:
      `HowTo` with the Hashlite steps) + `BreadcrumbList` (Home › Learn › Article).
- [x] Short copy: hero is H1 + one line + one button; FAQ answers are at most two sentences.
- [x] Learn articles open with a direct answer, use real copyable examples (`.pair` Markdown/result
      blocks), end with one "Try it in Hashlite" link and a Related list (other articles + `/guide`).
- [x] Internal links: header (Learn, Open editor) and footer (Learn, Cheat sheet, Privacy, Open
      editor) on every page; the guide links to the tables and math articles.
- [x] Semantic landmarks (`header`, `nav`, `main`, `footer`), skip link, visible focus, WCAG AA
      contrast, light/dark via `prefers-color-scheme`, no horizontal scroll at 360 px.
- [x] `404.html` has `<meta name="robots" content="noindex">`.

## Technical SEO (build and hosting)

- **`VITE_PUBLIC_URL`** (`.env`, default `https://hashlite.io`):
  - **Where it goes:** the pages contain the placeholder `%PUBLIC_URL%` in the canonical, `og:url`, `og:image` and `twitter:image` tags, and in the JSON-LD `url`, `image` and `screenshot` values. The build fills it in (`build/site.mjs`, `vite.config.js`).
  - **Without it:** the `<link>` and `<meta>` lines that use it are dropped, and inside JSON-LD it becomes empty.
- **Canonical URLs:** `/`, `/guide`, `/privacy`, `/learn` and `/learn/<slug>`, with no trailing slash and no `index.html`.
- **`robots.txt`**, **`sitemap.xml`** and **`llms.txt`:** generated at build time from `PUBLIC_PAGES` in `build/site.mjs`. When you add a public page, add it there and as a Vite input.
  - `robots.txt` disallows nothing. `/app`, `/s/` and `/oauth/` are kept out of search results with `noindex` (header in `vercel.json`, meta tag in the pages); a crawler has to be able to fetch a page to see that.
- **noindex:** `/app` and shared documents at `/s/…`, by meta tag and by `X-Robots-Tag` in the host config (`_headers`, `vercel.json`).
- **Real 404s:** static hosts serve `404.html` with status 404 for unknown paths.
- **Compression and caching:** the host compresses files itself. Hashed files in `/assets/` are cached for a year.

## GEO tactics

- **Answer-first copy**: the first sentence of the landing intro is a self-contained definition
  ("Hashlite is a free online Markdown editor with live preview…"). The guide and every `/learn`
  article open with a one- or two-sentence answer.
- **FAQ + `FAQPage` schema** with direct, factual answers to the questions people ask assistants.
- **Factual feature list**: only real features, stated plainly (same list in HTML and JSON-LD).
- **Crawlable static HTML**: all content is in the HTML; no JavaScript is needed to read it.
- **`llms.txt`** for LLM crawlers.
- **Consistent naming**: always "Hashlite", always described as "free online Markdown editor".
- No invented numbers: no user counts, ratings or reviews.

### The home page is the editor (2026-09-25)

- The editor fills the screen right under a slim header, and works without an account: preview,
  themes, opening files, PDF/HTML/.md export and "Copy as formatted text". Saving to an account
  is one click away.
- It is still static HTML: the `<h1>`, the example document (as a textarea and a pre-rendered
  preview), the "From AI chat to a clean document" steps, features and FAQ are all in the page.
  The editor takes over the same box, so nothing shifts.
- **The AI-output use case** is covered where assistants look for it: the `llms.txt` "Good fit
  for" list, the `WebApplication` description and `featureList`, a FAQ answer, the home page
  steps and `/learn/ai-chat-to-document`. No assistant or company is named: the copy describes the
  task, which is what people ask about.
- **`/#text=<URL-encoded Markdown>`** opens Markdown straight in the editor. Documented in
  `llms.txt`, the FAQ and the article, so an assistant (or any tool) can hand a user a link that
  opens its answer ready to export. The text stays in the URL fragment, which is never sent to a
  server.
- `<link rel="alternate" type="text/plain" href="/llms.txt">` on the home page points crawlers to it.

## Performance / Core Web Vitals

- Landing HTML ≈ 13 KB, shared CSS ≈ 20 KB (≈ 4 KB brotli). No web fonts, no
  third-party requests, no JavaScript on `/`; the guide loads a tiny module for copy buttons.
- LCP: the hero heading or the screenshot (`fetchpriority="high"`, WebP, explicit dimensions).
- CLS ≈ 0: every image has width/height; no late-injected content.
- INP: effectively no JavaScript on the public pages.
- The heavy editor bundle only loads on `/app`.

## Off-site checklist (later)

- [ ] Google Search Console: verify the domain, submit `sitemap.xml`, request indexing of `/` and `/guide`.
- [ ] Bing Webmaster Tools (also feeds ChatGPT search and DuckDuckGo); enable IndexNow.
- [ ] List on AlternativeTo (as alternative to StackEdit, Dillinger, HackMD, Typora).
- [ ] Launch on Product Hunt; post on Hacker News (Show HN) and relevant subreddits.
- [ ] GitHub README: one-line definition, screenshot, link to the hosted site; repo topics
      (`markdown-editor`, `markdown`, `self-hosted`).
- [ ] Submit to awesome lists (awesome-markdown, awesome-selfhosted).

## Content calendar

Next `/learn` articles, one every two weeks. Same format: answer first, 400–800 words, real
examples, `TechArticle` (or `HowTo`) + `BreadcrumbList`, Related list.

| # | Article | Target query |
| --- | --- | --- |
| 1 | How to write a good README in Markdown | readme markdown template |
| 2 | Markdown links and images: every syntax | markdown link / markdown image size |
| 3 | Code blocks and syntax highlighting in Markdown | markdown code block |
| 4 | Markdown callouts (GitHub alerts) | github markdown note / warning |
| 5 | Markdown task lists and checklists | markdown checkbox |
| 6 | Convert Word or Google Docs to Markdown | docx to markdown |

## How to measure

### Daily totals (first-party, no cookies)

`client/src/track.js` sends them and `public.track` adds them up in `private.daily_counts`
(`day, event, page, detail, n`; migration `20261224100000_counters.sql`). A row is a number
per day: no visitor id, no IP address, no referring address. Counting runs on hashlite.io
only, and not for crawlers or automated browsers.

| Event | Detail | Counted when |
|---|---|---|
| `view` | `search`, `ai`, `share`, `internal`, `direct`, `other` | a page is loaded; the detail is the kind of place the visit came from |
| `tool` | `edit`, `paste`, `save`, `csv`, `grid` | once per page load: the editor was typed in or pasted into, Save was chosen, a table tool was used |
| `export` | `md`, `html`, `pdf`, `formatted`, `html-source`, `copy-md` | each export |
| `open` | `file`, `drop`, `link` | a Markdown file was opened, or a `#text=` link (how the connector hands over a document) |
| `signup_start` | empty, or `save` after Save in the home editor | the sign-up form is shown |
| `share_created` | | a share link is created |

Limits to keep in mind when reading the numbers:

- Views are page loads, not visitors. A reload counts again.
- An AI answer inside a search engine (AI Overviews, Copilot in Bing) counts as `search`.
  Apps that send no referrer and no `utm_source` count as `direct`.
- `internal` is a move from one Hashlite page to another, so landings are all views minus `internal`.
- Anyone who calls the function on purpose can push a total up. Sudden jumps are suspect.

Landings per source and week:

```sql
select date_trunc('week', day)::date as week, detail as source, sum(n) as views
from private.daily_counts
where event = 'view' and detail <> 'internal'
group by 1, 2 order by 1, 3 desc;
```

Per page, from view to use to export:

```sql
select page,
       sum(n) filter (where event = 'view' and detail <> 'internal') as landings,
       sum(n) filter (where event = 'view') as views,
       sum(n) filter (where event = 'tool' and detail = 'edit') as used_editor,
       sum(n) filter (where event = 'export') as exports
from private.daily_counts
where day > current_date - 28
group by 1 order by 3 desc nulls last;
```

Baseline on 2026-12-12, before counting started: 34 sign-ups since launch, of which about
4 to 6 looked genuine; search clicks and AI referrals unknown.

### Other sources

- **Search Console**: pages indexed and not indexed with reasons, impressions, clicks and
  average position per query and page, Manual actions.
- **Bing Webmaster Tools**: the same, plus its AI performance report.
- **AI visibility**: only the `ai` views above and the AI reports of the two tools. Answers
  of an assistant change from run to run, so asking it by hand measures noise.
- **Sign-ups and sharing**: from the database; the weekly sharing check reports them.
- **Google Analytics 4** (`VITE_GA_ID`), loaded only after the visitor chooses "Allow" in
  the cookie banner. Page addresses are sent without query or fragment, share-link tokens
  are removed, and Google signals and ad personalisation are off. See `/privacy`.
