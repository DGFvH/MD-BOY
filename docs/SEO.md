# SEO and GEO plan

How Hashlite gets found by search engines (SEO) and named by AI assistants (GEO). This plan
replaces the launch-day plan. It rests on what was measured on 2026-12-12, eleven weeks after
launch: production data (totals only), the server logs, a crawl of the live site, live search
results for the main queries, and published research on what does and does not work.

## What the evidence said (2026-12-12)

| # | Finding | Confidence |
| --- | --- | --- |
| 1 | **No real traction yet.** A few dozen sign-ups, of which a handful looked genuine. | High |
| 2 | **Link spam used the share links.** Most accounts with documents posted pages of gambling links, by hand, a few a day. | High |
| 3 | **Reputation was clean**, but hosts may suspend a project for user spam, and a search engine can penalise a whole site for it. | High |
| 4 | **Nothing linked to or mentioned hashlite.io.** Whether Google and Bing had indexed the site was unknown: neither webmaster tool was set up. | High |
| 5 | **Crawlers can read the site.** Search and AI crawlers all get the full static HTML. | High |
| 6 | **Share pages leaked past `noindex`**: `robots.txt` blocked `/s/`, so crawlers never saw the `noindex`, and any `/s/…` address answered 200. | High |
| 7 | **The name is shared** with an unrelated project that used this domain in 2018–19, and with two near-name Markdown products. | Medium |
| 8 | **The main queries are held by old, well-linked sites.** Page one on Google is unlikely within 6–12 months. On Bing, sites under a year old do reach the top ten. | High for Bing |
| 9 | **The Word page missed what searchers want:** every "Markdown to Word" tool inspected gives a `.docx` file; Hashlite only copied. The PDF export lacked page size, margins and page numbers. | High |
| 10 | **Demand is moving from "edit" to "open an .md file".** Viewer and ".md file" searches grew several times over since 2024; editor and converter searches fell. | Medium |
| 11 | **"AI answer into Word/PDF" is real but small in search**, and the assistants now do much of it themselves. | Medium |
| 12 | **"Share Markdown by link" has almost no search demand.** | Medium |
| 13 | **AI assistants send well under 1% of website visits.** What gets a site named is being indexed and ranked in Google, Bing and Brave, plus many mentions on other sites. | Medium |
| 14 | **Popular GEO tactics show no measured effect:** `llms.txt`, extra schema, rewriting "for AI". FAQ rich results ended in 2026, HowTo in 2023. | High |
| 15 | **Listings and launches have low odds:** a few percent of Show HN posts get noticed, and the Markdown lists on GitHub have long queues of unmerged submissions. | High |

Limits: search volumes are third-party estimates, and until Search Console and Bing Webmaster
Tools are connected there is no first-party search data.

## The plan

Order matters: stop the spam, start measuring, fix what the audit found, build what searchers
want, then seek mentions. Search traffic builds over months, not weeks.

| Step | What | Status |
| --- | --- | --- |
| 1 | **Contain the spam** | Done 2026-12-13 |
| 2 | **Measure** | Counters live 2026-12-24; Search Console and Bing are the owner's to connect |
| 3 | **Fix what the audit found** | Done 2026-12-24 |
| 4 | **Build what searchers want** | Next |
| 5 | **Mentions and listings** | After step 4; see [LAUNCH.md](LAUNCH.md) |
| 6 | **Review at fixed points** | Weeks 2, 6 and 12, month 6 |

### Step 1. Contain the spam (done)

- **Accounts have a sharing status:** not reviewed, reviewed, or sharing switched off. It is
  decided in the database, so it holds for the app, the connector and the raw API alike
  (`supabase/migrations/20261213100000_share_safeguards.sql`).
- **Not reviewed:** at most three shared documents, links on the shared page are shown as text,
  and a document that looks like link spam cannot be shared.
- **Shared pages:** a link that does not work answers a real 404 (`middleware.js`); user links
  carry `rel="nofollow ugc"`; readers can report a document; `/acceptable-use` states the rules.
- **`robots.txt` disallows nothing**, so crawlers can read the `noindex` on `/app`, `/s/` and `/oauth/`.
- **A weekly check** reports to the owner only when a decision is needed.

### Step 2. Measure

- **First-party daily totals without cookies:** see "How to measure" below.
- **Search Console and Bing Webmaster Tools:** indexed pages, queries and manual actions. These
  are in the owner's accounts.
- For GEO, only two things are tracked: visits that arrive from AI assistants, and the AI
  reports of the two webmaster tools. Answers change from run to run, so "AI rank" trackers
  measure noise.

### Step 3. Fix what the audit found (done)

- **Sitemap dates are true.** Each page's `<lastmod>` is the day its content last changed, not
  the day of the deploy, and there is no `<priority>`. See "Technical SEO" below.
- **IndexNow submits only changed pages**, after a production deploy. It reaches Bing and a few
  other engines, not Google.
- **One address.** `md-boy.vercel.app` redirects to `hashlite.io` (`vercel.json`).
- **Structured data:** the FAQ and HowTo markup is gone, because it no longer has an effect; the
  questions stay on the pages as text. One `Organization` entry on the home page says who
  Hashlite is. The rest is kept.
- **Internal links:** every tool page links to its guide and every guide to its tools;
  `/learn/ai-chat-to-document` and `/connect` are linked from many more pages. `tests/site.test.mjs`
  checks this, and that no internal link is broken.
- **Titles:** eleven were longer than 60 characters. They were shortened with the page rewrites
  of step 4, so each title changed only once; `tests/site.test.mjs` now fails on a longer one.

### Step 4. Build what searchers want (done; all five items live since 2026-12-24)

Each item ships and is measured on its own. Ordered by strength of evidence.

1. **Word (live since 2026-12-24):** a real `.docx` download on `/markdown-to-word` and in the
   export menus, made in the browser by `client/src/docx.js`. Headings use Word's heading
   styles; tables, footnotes, task lists and math are Word's own; diagrams and images are
   placed as pictures. An image on a site that does not allow copying stays a link, and the
   page says so. Each download adds one to the `export` / `docx` total.
2. **Viewer (live since 2026-12-24):** `/markdown-viewer` shows an "Open or drop an .md file"
   box until a file is open, then the document alone in a reading layout, with its file name
   in the bar. A file can be picked, dropped anywhere on the page, or pasted. The page's
   wording covers "MD viewer", ".md file viewer" and "Markdown reader". New guide:
   `/learn/how-to-open-md-file`. Opens are counted as `open` / `file`, `drop` or `paste`.
3. **PDF (live since 2026-12-24):** "Print / Save as PDF" asks for A4 or Letter, the margins,
   page numbers and a contents list, and remembers them (`client/src/pdf.js`). The browser
   still makes the PDF, so page numbers need Chrome or Edge; the dialog and the page say so.
   `/markdown-to-pdf-converter` states what sets it apart: free, no watermark, images included.
4. **Converter pages (live since 2026-12-24):** every tool page has its own example (a test
   keeps it that way; the three main pages now share about 6% of their text, down from about
   30%), a how-to paragraph that names the button and the `.md` spelling, and a "Last updated"
   date filled in from `build/lastmod.json`. Every page title is 60 characters or fewer (also
   tested). The Mermaid and LaTeX pages are named for what they do, "Mermaid diagrams in
   Markdown" and "LaTeX math in Markdown", and say what they do not do; their addresses stay.
5. **One new tool (live since 2026-12-24):** `/paste-to-markdown`. Paste formatted text from
   Google Docs, Word, an email, a spreadsheet or a web page, or HTML source, and the Markdown
   appears in the editor (`client/src/paste-md.js`, with turndown, MIT). Headings, bold, italic,
   lists, checklists, links, tables and code are kept; pictures that exist only inside the
   document are left out and counted for the visitor. Each use adds one to `tool` /
   `paste-gdocs`, `paste-word`, `paste-sheet`, `paste-web`, `paste-html` or `paste-text`, which
   shows where people paste from. It was tested with LibreOffice's real output and with samples
   modelled on Google Docs and Word clipboard content (`tests/paste/`), not with those apps.

Held until the week-12 numbers: Word to Markdown, a small translation pilot, a page about
sharing by link, a browser button for chat pages.

### Step 5. Mentions and listings (the repository's part done on 2026-12-24)

Small and honest; see [LAUNCH.md](LAUNCH.md). No paid listings, no extra accounts, no planted
reviews.

- **MCP Registry (published 2026-12-24):** the public connector is listed as
  `io.hashlite/hashlite`, version 1.0.0, from `server.json`. The registry checked that the
  publisher controls `hashlite.io` by reading `/.well-known/mcp-registry-auth`. Other MCP
  directories copy from this registry on their own schedule; none of them says how often, so a
  listing elsewhere is not promised. Expect little direct traffic: the registry holds about
  90,000 servers.
- **`/connect` (live since 2026-12-24):** an "Add Hashlite to Claude" button and one for the
  documents connector. They use Claude's documented install link, which opens the "Add custom
  connector" window with the name and address filled in; the visitor confirms. The by-hand
  steps were brought in line with Claude's current documentation.
- **Left to the owner, all optional:** an AlternativeTo listing, the Claude connector directory
  and one Show HN post. The texts are ready in [LAUNCH.md](LAUNCH.md).
- **How to tell whether it did anything:** calls to the connector itself are not counted. The
  signs are visits to `/connect`, and documents opened from a connector link, which arrive as
  `open` / `link` in the daily totals (see "How to measure").

### Step 6. Review at fixed points (targets, not forecasts)

| When | Target | If missed |
| --- | --- | --- |
| Week 2 | No working spam links; Search Console and Bing verified; counters live | If spam still gets working links: sharing for reviewed accounts only |
| Week 6 | At least 80% of sitemap pages indexed in Google and Bing; first impressions on five or more pages | Read the indexing reasons in Search Console and fix those first |
| Week 12 | Tens to low hundreds of search clicks a month; `.docx` and the viewer in real use | Decide the held items from query and country data; stop work on pages with no impressions |
| Month 6 | Hundreds to low thousands of visits a month, if pages reach Bing's first page and Google's long tail | Rework or remove pages with zero impressions |

## What is left out, and why

- **More home-page copy, `llms.txt` work, schema "for AI", rewriting for AI, AI rank trackers:**
  no measured effect (finding 14). `llms.txt` stays as it is; it costs nothing.
- **Many blog posts, or dozens of languages:** competitors who did this gained little.
- **Making shared documents searchable:** link-shared pages belong outside the index, and it
  would reward spam.
- **A browser extension for chat pages:** a few existing ones hold most installs, and the
  assistants are closing the gap. Looked at again at week 12.
- **Removing email confirmation:** it would lower the bar for spam accounts.
- **Performance work:** speed is a secondary ranking signal and nothing shows a failure.

## Pages and what each is for

| Page | Searches it is for |
| --- | --- |
| `/` | online Markdown editor, Markdown editor with live preview |
| `/markdown-viewer` | Markdown viewer, .md file viewer, open an .md file |
| `/markdown-to-word`, `/markdown-to-google-docs`, `/markdown-to-pdf-converter`, `/markdown-to-html` | Markdown to Word / Google Docs / PDF / HTML |
| `/paste-to-markdown` | Formatted text (Google Docs, Word, web page) or HTML source to Markdown |
| `/csv-to-markdown-table`, `/markdown-table-generator` | CSV to Markdown table, Markdown table generator |
| `/mermaid-editor`, `/latex-math-editor`, `/readme-editor` | Mermaid diagrams and LaTeX math in a Markdown document, and README editing, with a live preview |
| `/tools` | the list of tools |
| `/guide` | Markdown cheat sheet, Markdown syntax |
| `/learn/ai-chat-to-document` | an AI answer into PDF, Word or Google Docs |
| `/learn/how-to-open-md-file`, `/learn/markdown-to-pdf`, `/learn/markdown-tables`, `/learn/markdown-math-and-diagrams`, `/learn/markdown-vs-rich-text` | how-to and syntax questions |
| `/connect` | connecting Hashlite to an AI assistant (MCP) |
| `/privacy`, `/acceptable-use` | trust |
| `/app`, `/s/…`, `/oauth/…`, `/404` | not indexed |

## On-page rules

- **One job per page:** a unique `<title>` and meta description, one `<h1>`, and the tool or the
  answer first, above the explanation.
- **Static HTML:** every public page is complete without JavaScript. On the home and tool pages
  the editor takes over a box that is already in the page.
- **Facts only:** real features, stated plainly; no user counts, ratings or reviews. The site
  copy says "AI assistant" and names none, except `/connect`.
- **Links:** every tool names its guides (`guides` in `build/tools.mjs`), every guide links to
  its tools, and each page lists related pages.
- **Social and icons:** canonical URL, Open Graph and Twitter card tags, `og.png`, icons.

## Technical SEO (build and hosting)

- **`VITE_PUBLIC_URL`** (`.env`, default `https://hashlite.io`): the pages contain the
  placeholder `%PUBLIC_URL%` in canonical, Open Graph and JSON-LD values, and the build fills it
  in (`build/site.mjs`, `vite.config.js`). Without it, the tags that need an absolute address
  are dropped.
- **Public pages** are listed in `PUBLIC_PAGES` in `build/site.mjs`. `robots.txt`,
  `sitemap.xml` and `llms.txt` are generated from it at build time. A new public page goes
  there and into the Vite inputs.
- **Last-changed dates:**
  - **The file:** `build/lastmod.json` holds, for each public page, a fingerprint of its title,
    description and `<main>`, and the day that fingerprint last changed. Header, footer, styles
    and scripts do not count.
  - **Keeping it current:** run `npm run gen:lastmod` after editing a page and commit the
    result. `npm run test:site` fails while the file is out of date.
  - **Where the date is used:** the sitemap's `<lastmod>`, and `%LASTMOD%` in a page, which the
    build fills in (the articles' `dateModified`).
- **IndexNow:**
  - **When:** `.github/workflows/indexnow.yml` runs after each production deploy.
  - **What:** it compares `build/lastmod.json` with the previous successful production deploy
    and submits only the pages that differ (`build/indexnow.mjs`). No changed page, no request.
  - **By hand:** run the workflow with "all" ticked to submit every page.
- **One address:** `www.hashlite.io` and `md-boy.vercel.app` redirect to `hashlite.io`.
  Canonical URLs have no trailing slash and no `index.html`.
- **Structured data (JSON-LD):**
  - **Home:** `Organization`, `WebSite`, `WebApplication`.
  - **Tool pages:** `WebApplication`, `BreadcrumbList`.
  - **Guides:** `TechArticle`, `BreadcrumbList`.
  - **`/tools`, `/learn`:** `CollectionPage`, `BreadcrumbList`.
  - No `FAQPage` or `HowTo`.
- **`noindex`:** `/app`, `/s/…` and `/oauth/…`, by `X-Robots-Tag` (`vercel.json`) and by meta
  tag. `robots.txt` disallows nothing, because a crawler has to fetch a page to see its `noindex`.
- **Real 404s:** unknown paths get `404.html` with status 404, and so do share links that do
  not work.
- **Caching:** hashed files in `/assets/` are cached for a year.

## GEO: what is kept

What gets a site named by an assistant is the same as what gets it found: pages that are
indexed and ranked, and mentions elsewhere. So GEO here is mostly the plan above. Kept because
they are cheap and true:

- **Answer-first copy** and a plain, factual feature list.
- **`llms.txt`**, generated at build time.
- **`/#text=<URL-encoded Markdown>`** opens Markdown straight in the editor, and the connector
  at `/api/mcp` lets an assistant hand over such a link (see `/connect`).
- **Consistent naming:** always "Hashlite", always "free online Markdown editor".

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
