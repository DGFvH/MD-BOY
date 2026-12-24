# Mentions and listings

Step 5 of the [SEO and GEO plan](SEO.md). The evidence says to expect little from listings and
launches, so the effort is small too: a few listings that cost minutes, and one launch post.
Everything is posted from the owner's own accounts and is honest about what Hashlite is. No
extra accounts, no asking for votes, no planted reviews, and not the same text in many places.

## What to say in one line

> Hashlite: a free Markdown editor that opens straight into the editor. No sign-up. Paste
> Markdown (for example from an AI chat), then save it as PDF, Word or HTML, or copy it into
> Google Docs.

## Worth doing

| What | Effort | Notes |
| --- | --- | --- |
| **GitHub repository "About"** | 2 minutes | Website `https://hashlite.io`; description: `Hashlite: a free online Markdown editor with live preview. Save as PDF, Word or HTML, or copy into Google Docs.` |
| **AlternativeTo** | 10 minutes | Text below. People look there for alternatives to StackEdit, Dillinger and HackMD |
| **MCP Registry** | Done, 2026-12-24 | Listed as `io.hashlite/hashlite`. Other MCP directories copy from it. See below |
| **`/connect`: one-click install link** | Done, 2026-12-24 | "Add Hashlite to Claude" and one for the documents connector |
| **Show HN** | One post | Step 4 is live, so it can go out. Text below |
| **Claude's connector directory** | 1–2 hours | Optional; needs a paid Claude plan. Texts below |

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

## Show HN

Best on a weekday morning, US Eastern time. Answer every comment. About 2–3% of Show HN posts
reach 30 points, so treat it as one honest try.

**Title:** `Show HN: Hashlite – a Markdown editor that opens straight into the editor, no sign-up`

**URL:** `https://hashlite.io`

**Text:**

> I kept pasting Markdown from AI chats and READMEs into editors that wanted an account first,
> so I built Hashlite. The home page is the editor: paste or type, see the preview, and export
> to PDF, Word (.docx) or HTML, or copy it as formatted text into Google Docs. Tables, task lists,
> KaTeX math and Mermaid diagrams work. Nothing leaves your browser unless you choose to save
> to an account (then you get folders, search, version history and share links).
>
> A few details: the Word file is made in the browser, with real heading styles and tables;
> the PDF export lets you pick A4 or Letter, margins, a contents list and, in Chrome and Edge,
> page numbers (no watermark); you can drop an .md file on hashlite.io/markdown-viewer to just read it; and
> hashlite.io/paste-to-markdown goes the other way, from Google Docs, Word or a web page to
> Markdown. `hashlite.io/#text=<url-encoded markdown>` opens text directly (the fragment never
> reaches a server), and there is an MCP connector, so an AI assistant can hand you a link
> that opens the document it wrote (hashlite.io/connect).
>
> Built with CodeMirror 6, markdown-it and Supabase. It is free and has no ads. Feedback very
> welcome, especially on what's missing for your Markdown workflow.

## MCP Registry

The public connector (`https://hashlite.io/api/mcp`) has been listed in the official MCP
Registry since 2026-12-24 as **`io.hashlite/hashlite`**, version 1.0.0. The entry is
`server.json` in the repository root. To read it back:

```bash
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.hashlite/hashlite"
```

What to know about it:

- **The name proves the domain.** Only someone who controls `hashlite.io` can publish under
  `io.hashlite/`. The registry checks this by reading `/.well-known/mcp-registry-auth`, which
  holds the public half of a signing key (`client/public/.well-known/`).
- **No key is kept.** The private half was made for the one publish and deleted afterwards. It
  was never in the repository.
- **An entry cannot be edited or erased.** A change is a new version. An entry can be hidden
  (status `deleted`) and shown again, but its record stays. The registry's terms put the
  entry's text (name, description, addresses) in the public domain.
- **Only the public connector is listed.** The documents connector needs a Hashlite account
  and was left out: one entry is enough.
- **Other directories** read this registry on their own schedule. Nothing more is submitted to
  them, and none is paid.

To publish a new version (for example when the connector gets a new tool):

1. Set the same new `version` in `mcp/server.js` and `server.json` (`npm run test:mcp` checks
   that they match) and adjust the description if needed (100 characters at most).
2. Make a new key pair outside the repository and put the public half in the proof file:

   ```bash
   openssl genpkey -algorithm Ed25519 -out key.pem
   echo "v=MCPv1; k=ed25519; p=$(openssl pkey -in key.pem -pubout -outform DER | tail -c 32 | base64)" \
     > client/public/.well-known/mcp-registry-auth
   openssl pkey -in key.pem -noout -text | grep -A3 "priv:" | tail -n +2 | tr -d ' :\n' > key.hex
   ```

3. Commit the proof file and `server.json`, push, and wait until the site serves the new file.
4. With the registry's `mcp-publisher` tool, from the repository root:

   ```bash
   mcp-publisher validate
   mcp-publisher login http --domain hashlite.io --private-key-file /path/to/key.hex
   mcp-publisher publish
   mcp-publisher logout
   ```

5. Delete `key.pem` and `key.hex`.

If the login fails with status 401, the registry could not read the proof file: it asks from
Google Cloud with the user agent `mcp-registry/1.0` and follows no redirects, so a firewall or
bot rule on the site would stop it. Today the site has no such rule.

## Claude's connector directory (optional)

A listing here is the only one that shows Hashlite inside Claude itself. It is submitted by the
owner at `https://claude.ai/directory/manage` ("Submit new", then "MCP connector"), from a paid
Claude plan (Pro, Max, Ultra, Team or Enterprise). Before submitting, add the connector with the
button on `/connect` and try each of the three tools once: the portal asks to confirm that.

- **Server URL:** `https://hashlite.io/api/mcp`
- **Name:** Hashlite
- **One-liner** (200 characters at most):
  > Open the Markdown documents Claude writes in a free online editor, ready to save as PDF,
  > Word or HTML.
- **Description** (2,000 characters at most):
  > Hashlite is a free online Markdown editor. With this connector, Claude can give you a link
  > that opens a document it wrote in the editor, with a live preview next to it. From there
  > you can edit it, save it as a PDF, download a Word (.docx), HTML or .md file, or copy it as
  > formatted text into Google Docs or an email. Tables, task lists, math (KaTeX) and Mermaid
  > diagrams are supported.
  >
  > The connector can also turn CSV or spreadsheet cells into a Markdown table, and point you
  > to Hashlite's free tools, such as Markdown to Word and a Markdown viewer.
  >
  > No account is needed and the connector stores nothing. The text of a document travels
  > inside the link, after the #, which browsers do not send to a server. Documents of up to
  > about 20 KB of text fit in a link.
- **Categories:** the closest to documents, writing or productivity in the portal's list.
- **Documentation URL:** `https://hashlite.io/connect`
- **Privacy policy URL:** `https://hashlite.io/privacy`
- **Support contact:** the owner's own address (not written in this repository).
- **Icon:** `client/public/icon-512.png`
- **URL slug:** `hashlite` (it cannot be changed after publication)
- **Use cases:**
  1. Turn an answer or a draft from Claude into a PDF or a Word file.
  2. Edit a document Claude wrote, with a live preview, before sending it on.
  3. Turn pasted CSV or spreadsheet cells into a Markdown table.
- **What users need first:** nothing. No account, no plan.
- **Reads or writes:** reads only. All three tools are marked read-only.
- **Company:** Hashlite, `https://hashlite.io`
- **Authentication:** none.
- **Data handling:** the API is Hashlite's own; no health data, no sponsored content.
- **Prompts to try each tool:**
  1. "Write a one-page project plan and open it in Hashlite."
  2. "Turn this CSV into a Markdown table: name,score / Ada,9 / Lin,7"
  3. "Which Hashlite tools are there?"

The documents connector (`/api/account-mcp`) could be listed the same way later. It writes to
the user's documents and signs in with OAuth, so its review can ask for more, such as a test
account.

## Search engines

- **Google Search Console:** add `hashlite.io` as a Domain property (DNS verification at the
  registrar) and submit `https://hashlite.io/sitemap.xml`.
- **Bing Webmaster Tools:** import the site from Search Console. After every production deploy,
  `.github/workflows/indexnow.yml` tells Bing which pages changed.
- Read both at the review points of the plan: which pages are indexed, and which queries show
  Hashlite.
