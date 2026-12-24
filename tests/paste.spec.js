// /paste-to-markdown: formatted text (the HTML an app puts on the clipboard) or HTML source
// in, Markdown out (client/src/paste-md.js). The samples in tests/paste/ are modelled on what
// Google Docs, Word, Google Sheets, a web page and a code editor put on the clipboard;
// writer.html is LibreOffice's own output. Each .md file is the Markdown expected for it.
import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures.mjs';

const file = (name) => readFileSync(new URL(`./paste/${name}`, import.meta.url), 'utf8');
const status = (page) => page.locator('.tt-status');

async function open(page, context) {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/paste-to-markdown');
  await expect(page.locator('.table-tool.ready')).toBeVisible();
  await expect(page.locator('.he-preview h1')).toHaveText('Welcome pack for new colleagues');
}

/** What a paste does: a paste event that carries the clipboard's formatted and plain versions. */
async function paste(page, { html = '', text = '' }, target = '.pt-box') {
  await page.evaluate(({ html, text, target }) => {
    const data = new DataTransfer();
    if (html) data.setData('text/html', html);
    if (text) data.setData('text/plain', text);
    document.querySelector(target).dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, { html, text, target });
}

/** The Markdown now in the editor, as the page's own button copies it. */
async function markdown(page) {
  await page.getByRole('button', { name: 'Copy Markdown' }).click();
  return page.evaluate(() => navigator.clipboard.readText());
}

test('a paste from Google Docs becomes Markdown, can be undone, and is counted', async ({ page, context }) => {
  const sent = [];
  await page.addInitScript(() => {
    window.__hashliteCountAnyway = true;
  });
  await page.route('**/rest/v1/rpc/track', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  await open(page, context);

  await paste(page, { html: file('gdocs.html'), text: 'the plain version' });
  await expect(status(page)).toHaveText('Converted to Markdown from Google Docs: 62 words.');
  expect(await markdown(page)).toBe(file('gdocs.md'));
  // The preview shows it formatted: the title, the nested list, the checklist and the table.
  await expect(page.locator('.he-preview h1')).toHaveText('Launch plan');
  await expect(page.locator('.he-preview ul ul li')).toHaveText(['Pricing page', 'Help pages']);
  await expect(page.locator('.he-preview input[type="checkbox"]')).toHaveCount(2);
  await expect(page.locator('.he-preview input[type="checkbox"]').first()).toBeChecked();
  await expect(page.locator('.he-preview th')).toHaveText(['Task', 'Owner']);
  await expect(page.locator('.he-preview td').first()).toHaveText('Copy | design');
  await expect(page.locator('.pt-box')).toHaveText(''); // the text goes to the editor, not into the box
  await expect.poll(() => sent.filter((s) => s.p_event === 'tool')).toContainEqual({ p_event: 'tool', p_page: '/paste-to-markdown', p_detail: 'paste-gdocs' });

  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.he-preview h1')).toHaveText('Welcome pack for new colleagues');
});

test('Word, a web page, LibreOffice and a spreadsheet each come out as clean Markdown', async ({ page, context }) => {
  await open(page, context);

  // Word: its Title style, lists written as loose paragraphs, a table, and a picture that is only on the PC.
  await paste(page, { html: file('word.html'), text: 'plain' });
  await expect(status(page)).toHaveText('Converted to Markdown from Word: 45 words. One picture is stored inside the document, not on the web, and was left out.');
  expect(await markdown(page)).toBe(file('word.md'));
  await expect(page.locator('.he-preview ul ul li')).toHaveText('Including transport');
  await expect(page.locator('.he-preview ol li')).toHaveText(['Ask for quotes', 'Choose one']);

  // A web page: code with its language, a checklist, a layout table around a real one; nothing that runs.
  await paste(page, { html: file('web.html'), text: 'plain' });
  await expect(status(page)).toHaveText('Converted to Markdown from formatted text: 57 words.');
  const web = await markdown(page);
  expect(web).toBe(file('web.md'));
  expect(web).not.toMatch(/javascript:|alert\(|pixel\.gif|Copy/);

  await paste(page, { html: file('writer.html'), text: 'plain' });
  expect(await markdown(page)).toBe(file('writer.md'));

  await paste(page, { html: file('sheet.html'), text: 'Item\tQty\nPens\t12' });
  await expect(status(page)).toHaveText('Converted to Markdown from a spreadsheet: 4 words.');
  expect(await markdown(page)).toBe(file('sheet.md'));
  await expect(page.locator('.he-preview th').nth(1)).toHaveCSS('text-align', 'right');
});

test('HTML source is converted, plain text is kept, and the clipboard button works', async ({ page, context }) => {
  await open(page, context);

  // HTML typed or copied as source arrives as plain text.
  await paste(page, { text: '<h1>Release notes</h1>\n<p>Version <strong>2.1</strong> is <em>out</em>.</p>\n<ul><li>Faster</li><li>Smaller</li></ul>' });
  await expect(status(page)).toHaveText('Converted to Markdown from HTML source: 9 words.');
  expect(await markdown(page)).toBe('# Release notes\n\nVersion **2.1** is *out*.\n\n- Faster\n- Smaller\n');

  // Plain text has nothing to convert.
  await paste(page, { text: 'Just a line.\r\nAnd another, with 2 < 3.' });
  await expect(status(page)).toHaveText('That was plain text (8 words), so it is in the editor as it was.');
  expect(await markdown(page)).toBe('Just a line.\nAnd another, with 2 < 3.\n');

  // A code editor copies colours with its text: the text is what counts, and Markdown in it stays Markdown.
  await paste(page, { html: file('vscode.html'), text: '# Title\n- **bold** item' });
  await expect(status(page)).toContainText('That was plain text');
  expect(await markdown(page)).toBe('# Title\n- **bold** item\n');

  await paste(page, { html: '<p> </p>' });
  await expect(status(page)).toHaveText('There was no text to convert. Copy some text first, then paste it here.');
  expect(await markdown(page)).toBe('# Title\n- **bold** item\n');

  // A paste anywhere on the page outside the editor counts; one in the editor is the editor's own.
  await paste(page, { html: '<h2>Anywhere</h2>' }, 'body');
  await expect(status(page)).toHaveText('Converted to Markdown from formatted text: 1 word.');
  await paste(page, { html: '<h2>In the editor</h2>', text: 'typed' }, '.home-editor .cm-content');
  await expect(status(page)).toHaveText('Converted to Markdown from formatted text: 1 word.');
  expect(await markdown(page)).not.toContain('## In the editor');

  // Text that looks like a tag stays text.
  await paste(page, { html: '<p>Use the &lt;div&gt; tag, not &lt;script&gt;alert(1)&lt;/script&gt;.</p>' });
  expect(await markdown(page)).toBe('Use the \\<div> tag, not \\<script>alert(1)\\</script>.\n');
  await expect(page.locator('.he-preview p')).toHaveText('Use the <div> tag, not <script>alert(1)</script>.');

  // The button reads the clipboard itself.
  await page.evaluate(() => navigator.clipboard.write([new ClipboardItem({
    'text/html': new Blob(['<p>From the <b>clipboard</b> button</p>'], { type: 'text/html' }),
    'text/plain': new Blob(['From the clipboard button'], { type: 'text/plain' }),
  })]));
  await page.getByRole('button', { name: 'Paste from clipboard' }).click();
  await expect(status(page)).toHaveText('Converted to Markdown from formatted text: 4 words.');
  expect(await markdown(page)).toBe('From the **clipboard** button\n');
});
