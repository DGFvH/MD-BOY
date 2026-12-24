// "Print / Save as PDF" and its page options (client/src/pdf.js). A test cannot work the
// browser's print dialog, so printing is replaced by a note of what would be printed; the
// page that goes to the printer is then printed to a PDF here and its paper measured.
import { test, expect } from './fixtures.mjs';
import { register, newDocWith } from './app.mjs';

test.use({ locale: 'nl-NL' }); // a place that uses A4

const DOC = ['# Annual report', '', 'Intro.', '', '## First chapter', '', 'Text.', '', '### A detail', '', 'More.', '', '## Second chapter', '', 'End.'].join('\n');
const options = (page) => page.getByRole('dialog', { name: 'PDF page options' });

test('Save as PDF asks for paper, margins, page numbers and a contents list, and remembers them', async ({ page, context }) => {
  await page.addInitScript(() => {
    window.print = () => {}; // in the hidden frame too: it stays, so the test can read it
  });
  await page.goto(`/markdown-to-pdf-converter#text=${encodeURIComponent(DOC)}`);
  await expect(page.locator('.he-preview h1')).toHaveText('Annual report');
  const frames = page.locator('iframe.print-frame');
  const printed = (n) => frames.nth(n).getAttribute('srcdoc');

  // As offered: the paper of the visitor's region, normal margins, nothing added.
  await page.getByRole('button', { name: 'Save as PDF' }).click();
  await expect(options(page).getByLabel('A4')).toBeChecked();
  await expect(options(page).getByLabel('Normal')).toBeChecked();
  await expect(options(page).getByLabel('Page numbers')).not.toBeChecked();
  await options(page).getByRole('button', { name: 'Print / Save as PDF' }).click();
  await expect(frames).toHaveCount(1);
  expect(await printed(0)).toContain('@page { size: A4; margin: 20mm; }');
  expect(await printed(0)).not.toContain('<nav class="pdf-contents"');

  // Closing the dialog prints nothing.
  await page.getByRole('button', { name: 'Save as PDF' }).click();
  await options(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(options(page)).toBeHidden();
  await expect(frames).toHaveCount(1);

  // Everything changed.
  await page.getByRole('button', { name: 'Save as PDF' }).click();
  await options(page).getByLabel('Letter').check();
  await options(page).getByLabel('Wide').check();
  await options(page).getByLabel('Page numbers').check();
  await options(page).getByLabel('Contents list after the title').check();
  await options(page).getByRole('button', { name: 'Print / Save as PDF' }).click();
  await expect(frames).toHaveCount(2);
  const html = await printed(1);
  expect(html).toContain('@page { size: letter; margin: 30mm; @bottom-center { content: counter(page) " / " counter(pages);');

  // The contents list comes after the title, lists the other headings and links to them.
  const sheet = await context.newPage();
  await sheet.setContent(html);
  await expect(sheet.locator('main > h1 + nav.pdf-contents')).toBeVisible();
  await expect(sheet.locator('.pdf-contents a')).toHaveText(['First chapter', 'A detail', 'Second chapter']);
  for (const href of await sheet.locator('.pdf-contents a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))) {
    await expect(sheet.locator(`[id="${decodeURIComponent(href.slice(1))}"]`)).toHaveCount(1);
  }
  await expect(sheet.locator('.pdf-contents .pdf-l2')).toHaveText('A detail'); // one level in
  // Printed for real: the paper is Letter (612 × 792 points).
  const pdf = (await sheet.pdf({ preferCSSPageSize: true })).toString('latin1');
  expect(pdf).toMatch(/\/MediaBox\s*\[\s*0 0 612 792\s*\]/);

  // Ctrl+P prints straight away, with the choices just made; a reload keeps them.
  await page.reload();
  await expect(page.locator('.home-editor.ready')).toBeVisible();
  await page.locator('.he-preview').click();
  await page.keyboard.press('ControlOrMeta+P');
  await expect(frames).toHaveCount(1);
  await expect(options(page)).toBeHidden();
  expect(await printed(0)).toContain('@page { size: letter; margin: 30mm; @bottom-center');
  expect(await printed(0)).toContain('<nav class="pdf-contents"');
});

test('the app prints a saved document with the same page options', async ({ page }) => {
  await page.addInitScript(() => {
    window.print = () => {
      window.__print = {
        css: [...document.querySelectorAll('head style')].map((s) => s.textContent).filter((t) => t.includes('@page')).join('\n'),
        contents: [...document.querySelectorAll('.pane-preview .pdf-contents a')].map((a) => a.textContent),
        afterTitle: document.querySelector('.pane-preview .markdown-body > h1 + .pdf-contents') !== null,
      };
    };
  });
  await register(page);
  await newDocWith(page, DOC);

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Print / Save as PDF' }).click();
  await options(page).getByLabel('Narrow').check();
  await options(page).getByLabel('Contents list after the title').check();
  await options(page).getByRole('button', { name: 'Print / Save as PDF' }).click();

  await expect.poll(() => page.evaluate(() => window.__print)).toEqual({
    css: '@media print { @page { size: A4; margin: 12mm; } }',
    contents: ['First chapter', 'A detail', 'Second chapter'],
    afterTitle: true,
  });
  // The list is for the printed page only.
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(page.locator('.pane-preview .pdf-contents')).toHaveCount(0);
  await expect(page.locator('.pane-preview h1')).toHaveText('Annual report');
});
