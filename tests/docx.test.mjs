// The part of the Word export that needs no browser: HTML in, Word document out.
// Run with: npm run test:docx
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Packer } from 'docx';
import { unzipSync, strFromU8 } from 'fflate';
import { documentFromHtml } from '../client/src/docx.js';

async function parts(html, options) {
  const { doc, warnings } = documentFromHtml(html, options);
  const files = unzipSync(new Uint8Array(await Packer.toBuffer(doc)));
  const text = (name) => strFromU8(files[name]);
  return { warnings, body: text('word/document.xml'), styles: text('word/styles.xml'), properties: text('docProps/core.xml') };
}

const HTML = `<h1 id="report">Report</h1>
<p>Some <strong>bold</strong> text, <code>code</code> and a <a href="https://example.com/">link</a>.</p>
<h2 id="numbers">Numbers</h2>
<div class="table-wrap"><table><thead><tr><th style="text-align:left">Item</th><th style="text-align:right">Cost</th></tr></thead>
<tbody><tr><td style="text-align:left">Licence</td><td style="text-align:right">€2,400</td></tr></tbody></table></div>
<pre data-lang="js"><code class="language-js"><span class="hljs-keyword">const</span> a = <span class="hljs-number">1</span>;
  indented();</code></pre>
<blockquote><p>A quote.</p></blockquote>
<div class="markdown-alert markdown-alert-note"><p class="markdown-alert-title">Note</p><p>Mind this.</p></div>`;

test('headings use Word’s heading styles, and tables, code and callouts keep their formatting', async () => {
  const { warnings, body, styles } = await parts(HTML, { title: 'Report' });
  assert.deepEqual(warnings, []);
  assert.match(body, /<w:pStyle w:val="Heading1"\/>/);
  assert.match(body, /<w:pStyle w:val="Heading2"\/>/);
  assert.match(body, /<w:tbl>/);
  assert.match(body, /<w:jc w:val="right"\/>/);
  assert.match(body, /<w:shd w:fill="F6F8FA"/); // the header row and the code block are shaded
  assert.match(body, /w:ascii="Consolas"/);
  assert.match(body, /<w:color w:val="CF222E"\/>/); // the keyword keeps its colour
  assert.match(body, /<w:br\/><w:t xml:space="preserve"> {2}indented\(\);<\/w:t>/); // code keeps its line breaks and spaces
  assert.match(body, /<w:left w:val="single" w:color="0969DA"/); // the note has its coloured bar
  assert.match(body, /<w:hyperlink /);
  // The body font is a document default, so it can be changed in Word in one place.
  assert.match(styles, /<w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri"/);
  // Cells stay compact: no paragraph spacing inside the table.
  const cell = body.match(/<w:tc>(?:(?!<\/w:tc>).)*Licence.*?<\/w:tc>/s)[0];
  assert.doesNotMatch(cell, /<w:spacing/);
});

test('the page is Letter where that is the standard, and A4 elsewhere', async () => {
  const size = async (locale) => (await parts('<p>Hi</p>', { locale })).body.match(/<w:pgSz w:w="(\d+)" w:h="(\d+)"/).slice(1, 3).map(Number);
  assert.deepEqual(await size('en-US'), [12240, 15840]);
  assert.deepEqual(await size('fr-CA'), [12240, 15840]);
  assert.deepEqual(await size('en-GB'), [11906, 16838]);
  assert.deepEqual(await size('nl-NL'), [11906, 16838]);
  assert.deepEqual(await size(''), [11906, 16838]);
});

test('the title and author become the file’s properties, and nothing names the tool', async () => {
  const named = await parts('<p>Hi</p>', { title: 'Plan <2027> & more', author: 'Dana Lee' });
  assert.match(named.properties, /<dc:title>Plan &lt;2027&gt; &amp; more<\/dc:title>/);
  assert.match(named.properties, /<dc:creator>Dana Lee<\/dc:creator>/);
  const anonymous = await parts('<p>Hi</p>', { title: 'Plan' });
  assert.doesNotMatch(anonymous.properties, /Hashlite|Un-named/i);
});
