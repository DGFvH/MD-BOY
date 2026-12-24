// The Word download (client/src/docx.js): the files are opened here as the zip packages
// they are, and checked for real Word structure, not for looks.
import { test, expect } from './fixtures.mjs';
import { register, newDocWith } from './app.mjs';
import { readFileSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';

/** Clicks what starts a download and returns the Word file: its name and its parts as text. */
async function wordFile(page, click) {
  const [download] = await Promise.all([page.waitForEvent('download'), click()]);
  const parts = unzipSync(new Uint8Array(readFileSync(await download.path())));
  const text = (name) => (parts[name] ? strFromU8(parts[name]) : '');
  return {
    name: download.suggestedFilename(),
    body: text('word/document.xml'),
    footnotes: text('word/footnotes.xml'),
    links: text('word/_rels/document.xml.rels'),
    properties: text('docProps/core.xml'),
    types: text('[Content_Types].xml'),
    pictures: Object.keys(parts).filter((name) => name.startsWith('word/media/')),
  };
}

const fromMenu = (page) => async () => {
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Download Word (.docx)' }).click();
};
const count = (text, part) => text.split(part).length - 1;

test('the Word page downloads a real Word file and counts it', async ({ page }) => {
  const sent = [];
  await page.addInitScript(() => {
    window.__hashliteCountAnyway = true;
  });
  await page.route('**/rest/v1/rpc/track', (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' }, body: '' });
  });
  await page.goto('/markdown-to-word');
  const button = page.getByRole('button', { name: 'Download .docx' });
  await expect(button).toBeVisible();

  const file = await wordFile(page, () => button.click());
  expect(file.name).toBe('Project proposal- customer help centre.docx');
  expect(file.types).toContain('wordprocessingml.document.main+xml');
  await expect(page.getByText('Word file downloaded.')).toBeVisible();

  // Headings are Word's own heading styles; the table, the footnote and the task list are Word's too.
  expect(count(file.body, '<w:pStyle w:val="Heading1"/>')).toBe(1);
  expect(count(file.body, '<w:pStyle w:val="Heading2"/>')).toBe(4);
  expect(count(file.body, '<w:tbl>')).toBe(1);
  expect(count(file.body, '<w:tr>')).toBe(4);
  expect(file.body).toContain('<w:jc w:val="right"/>'); // the Cost column is right-aligned
  expect(count(file.body, '<w:footnoteReference')).toBe(1);
  expect(file.footnotes).toContain('At an average handling cost');
  expect(count(file.body, '<w14:checkbox>')).toBe(3);
  expect(file.body).not.toContain('[^1]');
  expect(file.pictures).toEqual([]);

  await expect.poll(() => sent.filter((s) => s.p_event === 'export')).toEqual([{ p_event: 'export', p_page: '/markdown-to-word', p_detail: 'docx' }]);
});

const DIAGRAM = '```mermaid\nflowchart LR\n  A[Write] --> B[Preview]\n```';

test('diagrams and images become pictures, math an equation, and an image that may not be copied a link', async ({ page, baseURL }) => {
  const elsewhere = `http://127.0.0.1:${new URL(baseURL).port}/og.png`; // the same server under another name: another site to the browser
  const text = ['---', 'title: Quarterly notes', 'author: Dana Lee', '---', '', '# Quarterly notes', '', 'Energy is $E = mc^2$.', '', DIAGRAM, '',
    '![Card](/og.png)', '', `![Elsewhere](${elsewhere})`, ''].join('\n');
  await page.goto(`/#text=${encodeURIComponent(text)}`);
  await expect(page.locator('.he-preview .mermaid-block.rendered')).toBeVisible();

  const file = await wordFile(page, fromMenu(page));
  expect(file.name).toBe('Quarterly notes.docx');
  await expect(page.getByText('Word file downloaded. One image could not be copied into the file, so it links to it.')).toBeVisible();

  expect(file.pictures).toHaveLength(2); // the diagram and the image from this site
  expect(file.pictures.every((name) => name.endsWith('.png'))).toBe(true);
  expect(count(file.body, '<m:oMath>')).toBe(1);
  expect(file.body).not.toContain('mc^2'); // the formula's source is not left behind as text
  expect(file.links).toContain(`Target="${elsewhere}"`);
  expect(file.body).toContain('Elsewhere');

  // Front matter is metadata: not printed, but the author is the file's author.
  expect(file.body).not.toContain('author:');
  expect(file.properties).toContain('<dc:creator>Dana Lee</dc:creator>');
  expect(file.properties).toContain('<dc:title>Quarterly notes</dc:title>');
});

test('diagrams are pictures too in a browser that cannot draw their HTML labels', async ({ page }) => {
  // Safari refuses to read back a canvas once a drawing with HTML in it was put on it.
  await page.addInitScript(() => {
    const refused = new WeakSet();
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (image, ...rest) {
      const src = image instanceof HTMLImageElement ? image.src : '';
      if (src.startsWith('data:image/svg') && decodeURIComponent(src).includes('<foreignObject')) {
        refused.add(this.canvas);
        window.__drawingsWithHtml = (window.__drawingsWithHtml ?? 0) + 1;
      }
      return drawImage.call(this, image, ...rest);
    };
    const toDataURL = HTMLCanvasElement.prototype.toDataURL;
    HTMLCanvasElement.prototype.toDataURL = function (...args) {
      if (refused.has(this)) throw new DOMException('The operation is insecure.', 'SecurityError');
      return toDataURL.apply(this, args);
    };
  });
  const text = `# Flows\n\n${DIAGRAM}\n\n\`\`\`mermaid\nsequenceDiagram\n  User->>Server: Save\n  Server-->>User: Saved\n\`\`\`\n`;
  await page.goto(`/#text=${encodeURIComponent(text)}`);
  await expect(page.locator('.he-preview .mermaid-block.rendered')).toHaveCount(2);

  const file = await wordFile(page, fromMenu(page));
  expect(file.pictures).toHaveLength(2);
  expect(file.body).not.toContain('A diagram is not included');
  expect(await page.evaluate(() => window.__drawingsWithHtml)).toBe(1); // the one try that found this out; the diagrams had plain labels
  await expect(page.getByText('Word file downloaded.', { exact: true })).toBeVisible();
});

test('a saved document downloads as Word with its uploaded image in the file', async ({ page }) => {
  await register(page);
  await newDocWith(page, '# Pictures\n\n');
  await page.evaluate(async () => {
    // A 1×1 PNG.
    const b64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'dot.png', { type: 'image/png' }));
    document.querySelector('.cm-content').dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  const img = page.locator('.pane-preview .markdown-body img[alt="dot"]');
  await expect.poll(() => img.evaluate((el) => el.naturalWidth)).toBe(1);
  await expect(page.locator('.save-status')).toHaveText('Saved', { timeout: 5000 });

  const file = await wordFile(page, fromMenu(page));
  expect(file.name).toBe('Pictures.docx');
  expect(count(file.body, '<w:pStyle w:val="Heading1"/>')).toBe(1);
  expect(file.pictures).toHaveLength(1); // the image store lets the page copy it
  await expect(page.getByText('Word file downloaded.', { exact: true })).toBeVisible();
});
