# Mentions and listings

Step 5 of the [SEO and GEO plan](SEO.md). The evidence says to expect little from listings and
launches, so the effort is small too: a few listings that cost minutes, and one launch post
once step 4 has shipped. Everything is posted from the owner's own accounts and is honest about
what Hashlite is. No extra accounts, no asking for votes, no planted reviews, and not the same
text in many places.

## What to say in one line

> Hashlite: a free Markdown editor that opens straight into the editor. No sign-up. Paste
> Markdown (for example from an AI chat), then save it as PDF, Word or HTML, or copy it into
> Google Docs.

## Worth doing

| What | Effort | Notes |
| --- | --- | --- |
| **GitHub repository "About"** | 2 minutes | Website `https://hashlite.io`; description: `Hashlite: a free online Markdown editor with live preview. Save as PDF, Word or HTML, or copy into Google Docs.` |
| **AlternativeTo** | 10 minutes | Text below. People look there for alternatives to StackEdit, Dillinger and HackMD |
| **MCP registry** | Once | Publishing the connector there feeds the other MCP directories |
| **`/connect`: one-click install link** | Small | For assistants that support adding a connector by link |
| **Show HN** | One post | Only after step 4, when the `.docx` download and the viewer are live. Text below |
| **Connector directory of an AI assistant** | 1–2 hours | Optional; may need a paid plan |

## Not doing, and why

- **Paid listings:** no evidence they bring users.
- **The Markdown lists on GitHub:** dozens to hundreds of submissions wait there unmerged.
- **Product Hunt:** a launch there needs an audience to bring along.
- **Posting in forums and on Reddit on the owner's behalf:** it reads as advertising, and most
  communities forbid it.

## AlternativeTo

- **Name:** Hashlite
- **Website:** `https://hashlite.io`
- **Short description:** Free online Markdown editor with live preview. No sign-up.
- **Description:**
  > Hashlite is a free Markdown editor that runs in the browser and opens straight into the
  > editor. Write or paste Markdown and see it formatted instantly, with tables, task lists,
  > code, math and diagrams. Export to PDF, Word (.docx) or HTML, or copy it as formatted text
  > for Google Docs. Nothing leaves your browser unless you save to a free account, which adds
  > folders, search, version history and share links. No ads.
- **Licence and price:** free; proprietary.
- **Platform:** online / web-based.
- **Tags:** Markdown editor, live preview, export to PDF, no registration required, math
  (KaTeX), diagrams (Mermaid).
- **Alternative to:** StackEdit, Dillinger, HackMD.

## Show HN (after step 4)

Best on a weekday morning, US Eastern time. Answer every comment.

**Title:** `Show HN: Hashlite – a Markdown editor that opens straight into the editor, no sign-up`

**URL:** `https://hashlite.io`

**Text:**

> I kept pasting Markdown from AI chats and READMEs into editors that wanted an account first,
> so I built Hashlite. The home page is the editor: paste or type, see the preview, and export
> to PDF, Word (.docx) or HTML, or copy it as formatted text into Google Docs. Tables, task lists,
> KaTeX math and Mermaid diagrams work. Nothing leaves your browser unless you choose to save
> to an account (then you get folders, search, version history and share links).
>
> A few details: `hashlite.io/#text=<url-encoded markdown>` opens text directly (the fragment
> never reaches a server), there are small tools such as CSV → Markdown table, and it installs
> as a PWA with a share target, so on a phone you can share text to it.
>
> Built with CodeMirror 6, markdown-it and Supabase. It is free and has no ads. Feedback very
> welcome, especially on what's missing for your Markdown workflow.

Update the text for what step 4 added before posting.

## Search engines

- **Google Search Console:** add `hashlite.io` as a Domain property (DNS verification at the
  registrar) and submit `https://hashlite.io/sitemap.xml`.
- **Bing Webmaster Tools:** import the site from Search Console. After every production deploy,
  `.github/workflows/indexnow.yml` tells Bing which pages changed.
- Read both at the review points of the plan: which pages are indexed, and which queries show
  Hashlite.
