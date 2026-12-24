// The free tool pages (/markdown-to-word, /mermaid-editor, …). Each is the home page editor
// with its own starting text and main button, plus a short how-to and FAQ. Pages are written
// by build/gen-pages.mjs (npm run gen:pages); edit this file, then run it.

const MINUTES = `# Team meeting notes

**Date:** 3 March · **Present:** Priya, Tom and Mei

## Decisions

1. The spring release moves to **14 April**
2. Support hours stay as they are until June

## Actions

| Who | What | By |
| :-- | :--- | :-- |
| Priya | Send the release plan to sales | 7 March |
| Tom | Book the usability tests | 10 March |
| Mei | Update the [pricing page](https://example.com/pricing) | 14 March |

## Notes

- Customers ask for a *dark theme* more than for any other feature
- The next meeting is on 17 March

> Agenda items for next time go in the shared document.
`;

const PROPOSAL = `# Project proposal: customer help centre

**Prepared by:** Dana Lee

## Summary

We propose a searchable help centre, so customers can find answers without waiting for support. It should cut repeat tickets by a third within six months.

## Scope

1. Move the 40 most-read articles to the new site
2. Add search and a feedback button to every article
3. Train the support team to keep articles current

## Budget

| Item | Cost | When |
| :--- | ---: | :--- |
| Platform licence | €2,400 | Yearly |
| Migration | €3,000 | Once |
| Training | €600 | Once |

> The help centre pays for itself once it prevents about 25 tickets a month.[^1]

## Next steps

- [x] Agree on the scope
- [ ] Choose a platform
- [ ] Plan the migration

[^1]: At an average handling cost of €20 per ticket.
`;

const TRIP = `# Trip report: Lisbon conference

**Dates:** 12–14 May · **Author:** Sam Rivera

## Summary

Three days, fourteen talks and two workshops. The main points are below.

## Costs

| Item | Cost |
| :--- | ---: |
| Flights | €310 |
| Hotel, 3 nights | €420 |
| Ticket | €595 |
| **Total** | **€1,325** |

Average cost per day:

$$
\\frac{1325}{3} \\approx 442
$$

## Notes

> [!TIP]
> Book the workshops early: both sold out within a week.

## Follow-up

- [x] Share the slides with the team
- [ ] Write up the workshop notes
`;

const WELCOME = `# Welcome pack for new colleagues

Paste formatted text in the box above and it is written as Markdown, like this example.

## Your first week

1. Collect your laptop from **IT** on the second floor
2. Read the *staff handbook*
   - Working hours
   - Holidays and sick leave
3. Meet your team lead

## Who to ask

| Question | Person | Where |
| --- | --- | --- |
| Laptop and accounts | Sam | [IT desk](https://example.com/it) |
| Pay and holidays | Noor | [HR page](https://example.com/hr) |

## Before you start

- [x] Sign your contract
- [ ] Add your photo to the staff page
`;

export const TOOLS = [
  {
    slug: 'markdown-to-word',
    name: 'Markdown to Word',
    h1: 'Markdown to Word converter',
    title: 'Markdown to Word (.docx) Converter – Free | Hashlite',
    description: 'Convert Markdown to a Word .docx file, free and in your browser. Headings, tables, code, footnotes and math become real Word formatting. No sign-up.',
    action: 'docx',
    sample: PROPOSAL,
    intro: 'Paste Markdown on the left, check the preview on the right, and click <strong>Download .docx</strong>. You get a real Word file: headings use Word’s heading styles, tables are Word tables, footnotes are Word footnotes and math becomes Word equations. The file is made in your browser, so your text is not uploaded. To convert an .md file to .docx, open it from the ⋯ menu first.',
    steps: [
      ['Paste your Markdown', 'Paste it into the editor above, or open an .md file from the ⋯ menu. The preview shows what the Word file will contain.'],
      ['Click Download .docx', 'The Word file is made in your browser and saved to your downloads folder, named after the document’s first heading.'],
      ['Open it in Word', 'Headings are real Word headings, so the navigation pane and an automatic table of contents work. Change fonts and colours with Word’s styles.'],
    ],
    faq: [
      ['Do I get a real .docx file?', 'Yes. Download .docx makes a Word file, not a web page with another name. It opens in Word and in other apps that read .docx files.'],
      ['Do headings become real Word headings?', 'Yes. # and ## become Heading 1 and Heading 2 in Word, so you can build a table of contents from them.'],
      ['What happens to tables, code and math?', 'Tables become Word tables with their column alignment. Code blocks keep a fixed-width font and their colours. Math between $ signs becomes Word equations you can edit, footnotes become Word footnotes and task lists become checkboxes.'],
      ['What about images and diagrams?', 'Images are placed in the file when the site they are on allows copying; otherwise the file has a link to the image. Mermaid diagrams are placed in the file as pictures.'],
      ['Can I paste into Word instead?', 'Yes. Choose Copy as formatted text in the ⋯ menu, then paste into an open Word document. Headings, lists, tables and links keep their formatting.'],
      ['Is my text uploaded?', 'No. Converting happens in your browser. Nothing is sent anywhere unless you choose Save to keep it in an account.'],
    ],
    related: ['markdown-to-google-docs', 'markdown-to-pdf-converter', 'markdown-to-html'],
    guides: [['/learn/ai-chat-to-document', 'How to turn an AI chat answer into a document'], ['/learn/markdown-vs-rich-text', 'Markdown vs rich text']],
  },
  {
    slug: 'markdown-to-google-docs',
    name: 'Markdown to Google Docs',
    h1: 'Markdown to Google Docs',
    title: 'Markdown to Google Docs – Keep the Formatting | Hashlite',
    description: 'Get Markdown into Google Docs with headings, lists, tables and code intact: copy it as formatted text here, then paste into a Doc. Free, no sign-up.',
    action: 'docs',
    sample: MINUTES,
    intro: 'Paste Markdown, or open an .md file, and click <strong>Copy for Google Docs</strong>. Then paste into a Google Doc with Ctrl+V (⌘V on a Mac). Headings, lists, tables, links and code keep their formatting, instead of arriving as # and ** symbols.',
    steps: [
      ['Paste your Markdown', 'For example an AI assistant’s answer, meeting notes or a README. The preview shows the result.'],
      ['Click Copy for Google Docs', 'The formatted version goes to your clipboard.'],
      ['Paste into Google Docs', 'Press Ctrl+V (⌘V on a Mac). Headings become Docs headings, so they show up in the document outline.'],
    ],
    faq: [
      ['Doesn’t Google Docs read Markdown itself?', 'It can: turn on Tools › Preferences › Enable Markdown, then use Edit › Paste from Markdown. Tables and code blocks usually come through better with Copy for Google Docs.'],
      ['How do I turn an .md file into a Google Doc?', 'Open the file here from the ⋯ menu, click Copy for Google Docs and paste into a new Doc. Or download a Word file on the Markdown to Word page and upload it to Google Drive: Docs opens .docx files.'],
      ['What about math?', 'Math may paste as plain text. For documents with a lot of math, save a PDF from the ⋯ menu instead.'],
      ['Does the same copy work in Word or in an email?', 'Yes. It is formatted text, so it pastes into Word, into an email and into most other editors that accept formatting.'],
      ['Do I need an account?', 'No. Everything on this page works without signing up.'],
    ],
    related: ['markdown-to-word', 'paste-to-markdown', 'markdown-to-pdf-converter'],
    guides: [['/learn/ai-chat-to-document', 'How to turn an AI chat answer into a document'], ['/learn/markdown-vs-rich-text', 'Markdown vs rich text']],
  },
  {
    slug: 'markdown-to-pdf-converter',
    name: 'Markdown to PDF',
    h1: 'Markdown to PDF converter',
    title: 'Markdown to PDF Converter – Free, No Watermark | Hashlite',
    description: 'Convert Markdown to PDF for free, with no watermark. Choose A4 or Letter, margins, page numbers and a contents list. Tables, code, math and images are included.',
    action: 'pdf',
    sample: TRIP,
    intro: 'Paste Markdown, or open an .md file, and click <strong>Save as PDF</strong>. Choose the paper size (A4 or Letter) and the margins, add page numbers or a contents list, and save the PDF from your browser’s print dialog. It is free, with no watermark and no page limit. Tables, coloured code, math, diagrams and images are in the PDF as you see them in the preview.',
    steps: [
      ['Paste or open your Markdown', 'Paste it into the editor, or open an .md file from the ⋯ menu. The preview shows what the PDF will contain.'],
      ['Click Save as PDF and set the page', 'Pick A4 or Letter and the margins, and tick page numbers or a contents list if you want them. Your choices are remembered.'],
      ['Save the PDF', 'Your browser’s print dialog opens with just the document. Choose “Save as PDF” as the destination and save.'],
    ],
    faq: [
      ['Is it really free? Is there a watermark?', 'It is free, with no sign-up, no watermark and no page limit. Your own browser makes the PDF, so your text is not uploaded.'],
      ['Can I choose the paper size and the margins?', 'Yes. Save as PDF asks for A4 or Letter, and for narrow, normal or wide margins. Some browsers, such as Safari, take the paper size from their own print dialog instead.'],
      ['How do I add page numbers?', 'Tick Page numbers in the page options. Each page gets its number and the total at the bottom, such as 2 / 8. This works in Chrome and Edge. In other browsers, turn on “Headers and footers” in the print dialog.'],
      ['Can it add a table of contents?', 'Yes. Tick Contents list, and a list of the document’s headings is placed after the title. In a PDF saved from Chrome or Edge, each entry is a link to its heading.'],
      ['How do I convert an .md file to PDF?', 'Open the file from the ⋯ menu, or drop it on the editor, then click Save as PDF. The file is read in your browser and is not uploaded.'],
      ['Are images, diagrams and math included?', 'Yes. Images, Mermaid diagrams and math are printed in the PDF as they look in the preview.'],
      ['How do I remove the date and web address at the edges of the page?', 'The browser adds those. Turn off “Headers and footers” in the print dialog.'],
      ['Are code blocks and tables split across pages?', 'Hashlite asks the browser to keep code blocks, table rows and diagrams together where it can.'],
      ['Can I convert many files at once?', 'This page converts one document at a time. For batch jobs, see the pandoc section in the Markdown to PDF guide.'],
    ],
    related: ['markdown-to-word', 'markdown-to-html', 'latex-math-editor'],
    guides: [['/learn/markdown-to-pdf', 'How to convert Markdown to PDF'], ['/learn/ai-chat-to-document', 'How to turn an AI chat answer into a document']],
  },
  {
    slug: 'markdown-to-html',
    name: 'Markdown to HTML',
    h1: 'Markdown to HTML converter',
    title: 'Markdown to HTML Converter – Free and Online | Hashlite',
    description: 'Convert Markdown (.md) to clean HTML, free. Copy the HTML source, or download a standalone page that works offline. Tables, code, math and diagrams included.',
    action: 'html',
    sample: `## Getting started

Install the package and import it:

\`\`\`bash
npm install my-package
\`\`\`

- Works in the browser and in Node
- **No dependencies**
- See the [docs](https://example.com)

| Option  | Default |
| ------- | ------- |
| \`debug\` | \`false\` |
`,
    intro: 'Paste Markdown, or open an .md file, and click <strong>Copy HTML</strong> for the HTML source. Or choose <strong>Download HTML</strong> in the ⋯ menu for a standalone page with the styles included. The HTML is sanitized, so scripts in the Markdown are removed.',
    steps: [
      ['Paste your Markdown', 'The preview shows the rendered HTML.'],
      ['Click Copy HTML', 'The HTML source goes to your clipboard, ready for a CMS, an email template or your own page.'],
      ['Or download a page', '⋯ › Download HTML gives a single .html file that works offline, with math as MathML and diagrams inlined.'],
    ],
    faq: [
      ['How do I convert an .md file to HTML?', 'Open the file from the ⋯ menu, or drop it on the editor. Then click Copy HTML, or download the page from the ⋯ menu.'],
      ['Which Markdown flavour is supported?', 'GitHub-flavoured Markdown: tables, task lists, footnotes, autolinks and callouts, plus math and Mermaid diagrams.'],
      ['Is raw HTML in the Markdown kept?', 'Safe HTML is kept; scripts, event handlers and forms are removed.'],
      ['Does the copied HTML include styles?', 'Copy HTML gives the document’s HTML without a stylesheet. Download HTML includes the styles in the file.'],
    ],
    related: ['paste-to-markdown', 'markdown-to-pdf-converter', 'markdown-viewer'],
    guides: [['/guide', 'Markdown cheat sheet']],
  },
  {
    slug: 'paste-to-markdown',
    name: 'Paste to Markdown',
    h1: 'Paste to Markdown converter',
    title: 'Paste to Markdown – HTML, Google Docs, Word to MD | Hashlite',
    description: 'Paste formatted text from Google Docs, Word, an email or a web page, or HTML source, and get clean Markdown. Free, in your browser, nothing uploaded.',
    action: 'copymd',
    tool: 'paste',
    sample: WELCOME,
    intro: 'Copy text in Google Docs, Word, an email or a web page, click in the box at the top and paste. The Markdown appears in the editor with a preview next to it: headings, bold and italic, lists, links and tables are kept. Pasting HTML source works the same way, so this is an HTML to Markdown converter too. Then click <strong>Copy Markdown</strong>, or download an .md file from the ⋯ menu.',
    steps: [
      ['Copy the formatted text', 'Select it in Google Docs, Word, your mail app or on a web page, and copy it.'],
      ['Paste it in the box', 'Click in the box above the editor and press Ctrl+V (⌘V on a Mac).'],
      ['Copy the Markdown', 'Check the preview, tidy up in the editor if you like, and click Copy Markdown.'],
    ],
    faq: [
      ['How do I convert a Google Doc to Markdown?', 'Select the text in Google Docs, copy it and paste it in the box. Headings, bold, italic, lists, links and tables are converted. Google Docs can also save a document as Markdown itself: File › Download › Markdown (.md).'],
      ['How do I convert a Word document to Markdown?', 'Open it in Word, select the text, copy it and paste it in the box. Headings, lists and tables keep their structure. A .docx file cannot be opened here directly.'],
      ['Can it convert HTML to Markdown?', 'Yes. Paste the HTML source, or copy part of a web page and paste that. Both are written as Markdown.'],
      ['What happens to images?', 'Images that are on the web keep their address. Pictures that are stored inside the document, as in Word, are left out, and the page tells you how many. An image address from Google Docs may stop working later, so check those.'],
      ['What is not converted?', 'Colours, fonts, text sizes, underlining and page layout: Markdown has no way to write them. Merged table cells become ordinary cells.'],
      ['Is my text uploaded?', 'No. The conversion happens in your browser. Nothing is sent anywhere unless you choose Save to keep it in an account.'],
    ],
    related: ['markdown-to-google-docs', 'markdown-to-word', 'csv-to-markdown-table'],
    guides: [['/learn/markdown-vs-rich-text', 'Markdown vs rich text'], ['/guide', 'Markdown cheat sheet']],
  },
  {
    slug: 'markdown-viewer',
    name: 'Markdown viewer',
    h1: 'Online Markdown viewer',
    title: 'Markdown Viewer – Open .md Files Online, Free | Hashlite',
    description: 'Free online MD viewer. Open or drop an .md file, or paste Markdown, and read it formatted, with tables, code, math and diagrams. Private, no sign-up.',
    action: 'open',
    view: 'preview',
    viewer: true,
    sample: '',
    intro: 'This Markdown viewer opens <code>.md</code> files in your browser. Click <strong>Open .md file</strong>, drop a file on the page, or paste Markdown, and read it formatted: headings, tables, task lists, coloured code, math and Mermaid diagrams. It works as an MD file viewer and Markdown reader on Windows, Mac, Linux, Chromebooks and phones, with nothing to install. The file is read in your browser and is not uploaded.',
    steps: [
      ['Open an .md file', 'Click Open .md file and choose the file, or drag it from a folder onto the page. You can also paste Markdown from the clipboard.'],
      ['Read it', 'The document is shown formatted, in one column made for reading. Links work, and task lists show as checkboxes.'],
      ['Edit or export if you like', 'The pencil button shows the Markdown, so you can change it. From the ⋯ menu, save it as a PDF, a Word file or a web page.'],
    ],
    faq: [
      ['What is an .md file?', 'A plain text file written in Markdown: text with simple marks such as # for a heading and ** for bold. README files, notes and the answers of AI assistants are often .md files. Any text editor can open one; a Markdown viewer shows it formatted.'],
      ['How do I open an .md file?', 'Click Open .md file above and choose the file, or drag it onto this page. That works the same on Windows, Mac, Linux and Chromebooks. On a phone, tap Open .md file and choose the file in your files app.'],
      ['Is the file uploaded?', 'No. The file is read by your browser, and nothing is sent to a server. The text is kept in this browser, so it is still there after a reload; choose New document in the ⋯ menu to clear it.'],
      ['Which files can I open?', '.md, .markdown, .mdown, .mkd and plain .txt files up to 5 MB.'],
      ['Does a README look the way it does on GitHub?', 'Very nearly. The viewer reads the same Markdown as GitHub: tables, task lists, footnotes, callouts such as > [!NOTE], coloured code, math and Mermaid diagrams.'],
      ['Are images in the file shown?', 'Images with a full web address (https://…) are shown. Images stored next to the file on your computer can’t be reached from a web page.'],
      ['Can I edit the file, or save it as PDF or Word?', 'Yes. The pencil button opens the editor. The ⋯ menu has Print / Save as PDF, Download Word (.docx), Download HTML and Download Markdown.'],
    ],
    related: ['readme-editor', 'markdown-to-pdf-converter', 'markdown-to-word'],
    guides: [['/learn/how-to-open-md-file', 'How to open an .md file'], ['/learn/ai-chat-to-document', 'How to turn an AI chat answer into a document'], ['/guide', 'Markdown cheat sheet']],
  },
  {
    slug: 'csv-to-markdown-table',
    name: 'CSV to Markdown table',
    h1: 'CSV to Markdown table converter',
    title: 'CSV to Markdown Table – Excel and Google Sheets | Hashlite',
    description: 'Convert CSV, TSV or cells copied from Excel or Google Sheets into a Markdown table. Choose alignment and header row, then copy. Free, instant, private.',
    action: 'copymd',
    tool: 'csv',
    toolSample: 'Name,Role,Location\nAda Lovelace,Engineer,London\nGrace Hopper,"Rear Admiral, US Navy",Arlington\nAlan Turing,Mathematician,Manchester',
    sample: `| Name         | Role                  | Location   |
| ------------ | --------------------- | ---------- |
| Ada Lovelace | Engineer              | London     |
| Grace Hopper | Rear Admiral, US Navy | Arlington  |
| Alan Turing  | Mathematician         | Manchester |
`,
    intro: 'Paste CSV, tab-separated text, or cells copied straight from Excel or Google Sheets. The Markdown table appears below with a live preview. Commas inside quotes, and pipes in cells, are handled for you.',
    steps: [
      ['Paste your data', 'Copy cells from a spreadsheet, or paste a CSV or TSV file’s contents. The separator is detected.'],
      ['Pick options', 'Say whether the first row is the header, and choose the column alignment.'],
      ['Copy the table', 'Click Copy Markdown, or keep editing the table in the editor.'],
    ],
    faq: [
      ['Can I paste from Excel or Google Sheets?', 'Yes. Copied cells arrive as tab-separated text, which is detected automatically.'],
      ['What happens to | characters in my data?', 'They are escaped as \\| so they don’t break the table.'],
      ['Can Markdown tables merge cells?', 'No. Standard Markdown tables have no merged cells. See the Markdown tables guide for workarounds.'],
    ],
    related: ['markdown-table-generator', 'markdown-to-word', 'markdown-to-html'],
    guides: [['/learn/markdown-tables', 'Markdown tables: syntax, alignment and escaping']],
  },
  {
    slug: 'markdown-table-generator',
    name: 'Markdown table generator',
    h1: 'Markdown table generator',
    title: 'Markdown Table Generator – Build Tables in a Grid | Hashlite',
    description: 'Create Markdown tables without counting pipes. Type into a grid, add rows and columns, set alignment, and copy the Markdown. Free and instant.',
    action: 'copymd',
    tool: 'grid',
    sample: `| Name  | Role     | Since |
| ----- | -------- | ----- |
| Ada   | Engineer | 2021  |
| Grace | Admiral  | 2019  |
`,
    intro: 'Type into the grid and the Markdown table is written for you, neatly aligned. Add or remove rows and columns, paste cells from a spreadsheet, and copy the result.',
    steps: [
      ['Fill in the grid', 'Type in the cells. Use + Row and + Column to grow the table.'],
      ['Set the alignment', 'Choose left, center or right alignment, and whether the first row is a header.'],
      ['Copy the Markdown', 'Click Copy Markdown and paste it into your README, docs or notes.'],
    ],
    faq: [
      ['Can I paste a whole block of cells?', 'Yes. Paste cells copied from a spreadsheet into any grid cell; the grid grows to fit.'],
      ['Why are the columns padded with spaces?', 'It makes the Markdown easy to read. The spaces don’t change how the table looks.'],
      ['Where do Markdown tables work?', 'On GitHub, GitLab, in most documentation tools and note apps, and in Hashlite.'],
    ],
    related: ['csv-to-markdown-table', 'readme-editor', 'markdown-to-word'],
    guides: [['/learn/markdown-tables', 'Markdown tables: syntax, alignment and escaping']],
  },
  {
    slug: 'mermaid-editor',
    name: 'Mermaid diagrams in Markdown',
    h1: 'Mermaid diagrams in Markdown',
    title: 'Mermaid Diagrams in Markdown – Live Preview | Hashlite',
    description: 'Write Mermaid diagrams inside a Markdown document and see them as you type: flowcharts, sequence diagrams, Gantt charts. Save as PDF, Word or HTML. Free.',
    action: 'pdf',
    sample: `# Diagrams with Mermaid

\`\`\`mermaid
flowchart LR
  A[Write Markdown] --> B{Looks good?}
  B -- Yes --> C[Export PDF]
  B -- No --> A
\`\`\`

\`\`\`mermaid
sequenceDiagram
  participant You
  participant Hashlite
  You->>Hashlite: Paste Markdown
  Hashlite-->>You: Live preview
\`\`\`
`,
    intro: 'Write Mermaid code in a <code>```mermaid</code> block and the diagram is drawn as you type, inside a normal Markdown document with your text around it. Then save the document as a PDF, a Word file or a web page. This page is for documents that contain diagrams; it does not export one diagram as an image file.',
    steps: [
      ['Write a mermaid block', 'Start a code block with ```mermaid and describe the diagram.'],
      ['Watch the preview', 'The diagram redraws as you type. Syntax errors are shown instead of the diagram.'],
      ['Save the document', 'Save as PDF, download a Word file with the diagrams as pictures, or download HTML with the diagrams inlined as SVG.'],
    ],
    faq: [
      ['Which diagram types work?', 'All Mermaid types, including flowchart, sequence, class, state, entity-relationship, Gantt, pie and mindmap.'],
      ['Can I download one diagram as an SVG or PNG file?', 'Not as a file of its own. Diagrams are saved as part of the document: in the PDF, in the Word file as pictures, and in the HTML download as SVG.'],
      ['Can I mix diagrams with text?', 'Yes. Diagrams sit in a normal Markdown document, with headings, lists and tables around them.'],
      ['Does it work in dark mode?', 'Yes. Diagrams follow the colour theme, and printing always uses a light version.'],
    ],
    related: ['latex-math-editor', 'markdown-to-pdf-converter', 'readme-editor'],
    guides: [['/learn/markdown-math-and-diagrams', 'Math and diagrams in Markdown']],
  },
  {
    slug: 'latex-math-editor',
    name: 'LaTeX math in Markdown',
    h1: 'LaTeX math in Markdown',
    title: 'LaTeX Math in Markdown – Live Equation Preview | Hashlite',
    description: 'Write equations in LaTeX syntax inside a Markdown document, with a live preview by KaTeX. Save as PDF, Word or HTML. Not a full LaTeX compiler. Free.',
    action: 'pdf',
    sample: `# Math with KaTeX

Inline math: the area of a circle is $A = \\pi r^2$.

Display math:

$$
\\int_0^\\infty e^{-x^2}\\,dx = \\frac{\\sqrt{\\pi}}{2}
$$

$$
\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}
\\begin{pmatrix} x \\\\ y \\end{pmatrix}
=
\\begin{pmatrix} ax + by \\\\ cx + dy \\end{pmatrix}
$$
`,
    intro: 'Type LaTeX between <code>$…$</code> for inline math or <code>$$…$$</code> for display equations, and see it typeset as you type, inside a normal Markdown document. Then save the document as a PDF, a Word file or a web page. This page is for math in Markdown; it does not compile whole LaTeX documents.',
    steps: [
      ['Write your equations', 'Use $…$ inline and $$…$$ on their own lines for display math.'],
      ['Check the preview', 'Equations are typeset with KaTeX as you type. Errors are shown in red.'],
      ['Save the document', 'Save as PDF, download a Word file with the equations as Word equations, or download HTML with the math as MathML.'],
    ],
    faq: [
      ['Which LaTeX commands are supported?', 'Most math-mode commands: fractions, roots, sums, integrals, matrices, aligned equations, Greek letters and more. KaTeX’s documentation lists them all.'],
      ['Can I write whole LaTeX documents?', 'No. This is Markdown with LaTeX math, not a full LaTeX compiler. Packages and document classes aren’t supported.'],
      ['Does the math work in exports?', 'Yes. The PDF shows it as typeset, the Word file has equations you can edit in Word, and HTML downloads include it as MathML, which browsers display without extra files.'],
    ],
    related: ['mermaid-editor', 'markdown-to-pdf-converter', 'markdown-to-html'],
    guides: [['/learn/markdown-math-and-diagrams', 'Math and diagrams in Markdown']],
  },
  {
    slug: 'readme-editor',
    name: 'README editor',
    h1: 'README editor with live preview',
    title: 'README.md Editor – Live GitHub-Style Preview | Hashlite',
    description: 'Write a README.md with a live, GitHub-style preview: tables, task lists, code, callouts, math and Mermaid diagrams. Start from a template. Free, no sign-up.',
    action: 'copymd',
    sample: `# Project name

One sentence about what this project does and who it is for.

## Installation

\`\`\`bash
npm install project-name
\`\`\`

## Usage

\`\`\`js
import { hello } from 'project-name';
hello('world');
\`\`\`

## Features

- [x] Does one thing well
- [ ] Planned: another thing

> [!TIP]
> Keep the first screen short: what it is, how to install, how to use.

## License

MIT
`,
    intro: 'Start from the README template, paste your own, or open your README.md from the ⋯ menu. The preview follows GitHub-flavoured Markdown: tables, task lists, fenced code with highlighting, callouts, math and Mermaid diagrams.',
    steps: [
      ['Edit the template', 'Replace the placeholders with your project’s details.'],
      ['Check the preview', 'It renders the way GitHub does for the features most READMEs use.'],
      ['Copy it', 'Click Copy Markdown, or download it from the ⋯ menu and rename it to README.md.'],
    ],
    faq: [
      ['Is the preview identical to GitHub?', 'Very close for standard features: headings, tables, task lists, code, callouts, math and Mermaid. GitHub-only extras like @mentions and issue links aren’t resolved.'],
      ['Can I keep several READMEs?', 'Choose Save to keep them in a free account, with folders and version history.'],
      ['What should a README contain?', 'What the project is, how to install it, how to use it, and how to contribute. Keep the first screen short.'],
    ],
    related: ['markdown-table-generator', 'markdown-viewer', 'mermaid-editor'],
    guides: [['/guide', 'Markdown cheat sheet'], ['/learn/markdown-tables', 'Markdown tables: syntax, alignment and escaping']],
  },
];

export const toolBySlug = (slug) => TOOLS.find((t) => t.slug === slug);
