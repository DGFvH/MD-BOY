// Markdown → Word (.docx). Loaded only when someone asks for a Word file: the docx
// library is large. Works from the same sanitized HTML as "Download HTML"
// (preview.renderStandalone), so a Word file has what the preview shows.
import { Document, Packer } from 'docx';
import { htmlToContent } from 'docx/html';

export const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const FONT = 'Calibri';
const MONO = 'Consolas';
const INK = '1F2328';
const MUTED = '57606A';
const LINE = 'D0D7DE';

// How the HTML looks in Word. Headings and links use Word's own styles (below), so they can be
// restyled in Word and the navigation pane and table of contents work. Space after a paragraph
// is set here, not as a document default, so that table cells stay compact.
const WORD_CSS = `
p { margin: 0 0 8pt; }
.footnote-item p { margin: 0 0 2pt; }
p:has(math[display="block"]) { text-align: center; }
code, kbd, pre { font-family: ${MONO}; font-size: 10pt; }
code { background: #EFF1F3; }
kbd { border: 1px solid #${LINE}; }
pre { background: #F6F8FA; border: 1px solid #${LINE}; padding: 6pt 8pt; margin: 0 0 10pt; line-height: 1.3; }
pre code { background: none; }
blockquote { margin: 0 0 8pt 0; padding-left: 10pt; border-left: 3px solid #${LINE}; color: #${MUTED}; }
blockquote p { color: #${MUTED}; }
table { border-collapse: collapse; margin: 0 0 10pt; }
.table-wrap + * { margin-top: 10pt; }
th, td { border: 1px solid #${LINE}; padding: 3pt 6pt; }
th { background: #F6F8FA; font-weight: bold; }
hr { border: 0; border-top: 1px solid #${LINE}; margin: 12pt 0; }
mark { background: #FFF2A8; }
.markdown-alert { padding-left: 10pt; border-left: 3px solid #${LINE}; margin: 0 0 8pt 0; }
.markdown-alert-title { font-weight: bold; }
.markdown-alert-note { border-left-color: #0969DA; }
.markdown-alert-note .markdown-alert-title { color: #0969DA; }
.markdown-alert-tip { border-left-color: #1A7F37; }
.markdown-alert-tip .markdown-alert-title { color: #1A7F37; }
.markdown-alert-important { border-left-color: #8250DF; }
.markdown-alert-important .markdown-alert-title { color: #8250DF; }
.markdown-alert-warning { border-left-color: #9A6700; }
.markdown-alert-warning .markdown-alert-title { color: #9A6700; }
.markdown-alert-caution { border-left-color: #CF222E; }
.markdown-alert-caution .markdown-alert-title { color: #CF222E; }
.hljs-comment, .hljs-quote { color: #6E7781; font-style: italic; }
.hljs-keyword, .hljs-selector-tag, .hljs-literal, .hljs-doctag, .hljs-meta .hljs-keyword, .hljs-template-tag, .hljs-type { color: #CF222E; }
.hljs-string, .hljs-regexp, .hljs-meta .hljs-string { color: #0A3069; }
.hljs-number, .hljs-attr, .hljs-attribute, .hljs-variable, .hljs-template-variable, .hljs-selector-attr, .hljs-selector-class, .hljs-selector-id, .hljs-operator, .hljs-meta { color: #0550AE; }
.hljs-title, .hljs-title.class_, .hljs-title.function_, .hljs-section { color: #8250DF; }
.hljs-built_in, .hljs-symbol { color: #953800; }
.hljs-name, .hljs-selector-pseudo { color: #116329; }
.hljs-addition { color: #116329; background: #DAFBE1; }
.hljs-deletion { color: #82071E; background: #FFEBE9; }
.hljs-emphasis { font-style: italic; }
.hljs-strong { font-weight: bold; }
`;

const heading = (size, before, extra = {}) => ({
  run: { font: FONT, size, bold: true, color: INK, ...extra },
  paragraph: { spacing: { before, after: 120 }, keepNext: true },
});

const STYLES = {
  default: {
    document: { run: { font: FONT, size: 22, color: INK }, paragraph: { spacing: { line: 276, lineRule: 'auto' } } }, // the rule is spelled out: LibreOffice crops pictures without it
    heading1: heading(40, 360),
    heading2: heading(32, 320),
    heading3: heading(26, 280),
    heading4: heading(24, 240),
    heading5: heading(22, 240),
    heading6: heading(22, 240, { color: MUTED }),
    listParagraph: { paragraph: { spacing: { after: 60 } } },
    hyperlink: { run: { color: '0969DA', underline: { type: 'single' } } },
    footnoteText: { run: { font: FONT, size: 18 } },
  },
};

// Letter paper where it is the standard; A4 everywhere else.
const usesLetter = (locale = '') => /-(US|CA|MX|PH|CL|CO|VE|PR)\b/i.test(locale);
const PAGE = {
  a4: { width: 11906, height: 16838 },
  letter: { width: 12240, height: 15840 },
};
const MARGIN = 1440; // one inch
const pageFor = (locale) => (usesLetter(locale) ? PAGE.letter : PAGE.a4);

/**
 * A Word document from a document's HTML. Pure (no DOM), so it also runs in tests.
 * Images must already be data URLs; see prepareHtml.
 */
export function documentFromHtml(html, { title = 'Untitled', author = '', locale = '' } = {}) {
  const page = pageFor(locale);
  const warnings = [];
  const children = htmlToContent(html, {
    stylesheet: WORD_CSS,
    maxImageWidth: Math.floor(((page.width - 2 * MARGIN) / 1440) * 96),
    onWarning: (warning) => warnings.push(warning),
  });
  const doc = new Document({
    title,
    creator: author,
    lastModifiedBy: author,
    styles: STYLES,
    sections: [{
      properties: { page: { size: page, margin: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } } },
      children,
    }],
  });
  return { doc, warnings };
}

const withTimeout = (promise, ms) =>
  Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

function loadImage(src, { cors = false } = {}) {
  return withTimeout(new Promise((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('The image could not be loaded.'));
    img.src = src;
  }), 10000);
}

/** Draws an image on a canvas and returns it as a data URL Word can show. Throws if the browser may not read it. */
function toDataUrl(image, width, height, { type = 'image/png', scale = 1 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL(type, 0.9);
}

const MAX_SIDE = 2000; // larger pictures are scaled down, to keep the file small
const WORD_READS = /^data:image\/(png|jpeg|gif);base64,/i;
const PHOTO = /^data:image\/(jpeg|webp|avif)|\.(jpe?g|webp|avif)(?:[?#]|$)/i;

/** A picture as a PNG or JPEG data URL, whatever it was (WebP, SVG, on another site…). */
async function embeddable(src) {
  if (WORD_READS.test(src)) return src;
  const image = await loadImage(src, { cors: !src.startsWith('data:') });
  const width = image.naturalWidth || 300;
  const height = image.naturalHeight || 150;
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return toDataUrl(image, width, height, { type: PHOTO.test(src) ? 'image/jpeg' : 'image/png', scale });
}

// Safari will not turn a drawing with HTML in it into a picture; other browsers will.
const PROBE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><foreignObject width="2" height="2"><div xmlns="http://www.w3.org/1999/xhtml">a</div></foreignObject></svg>')}`;
let htmlLabels;
/** Whether diagrams can keep their HTML labels. If not, draw them with plain labels (renderStandalone's plainDiagrams). */
export function picturesHtmlLabels() {
  htmlLabels ??= loadImage(PROBE).then((image) => Boolean(toDataUrl(image, 2, 2)), () => false).catch(() => false);
  return htmlLabels;
}

/** A drawn diagram (inline SVG) as a PNG, at twice its size (within limits) so it stays sharp in print. */
async function diagramImage(svg, fontFamily) {
  const [, , boxWidth, boxHeight] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  const width = boxWidth || parseFloat(svg.getAttribute('width')) || 600;
  const height = boxHeight || parseFloat(svg.getAttribute('height')) || 300;
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  copy.removeAttribute('style');
  // As a picture, the drawing has no page to inherit its font from.
  const xml = new XMLSerializer().serializeToString(copy).replaceAll('font-family:inherit', `font-family:${fontFamily}`);
  const image = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`);
  return { src: toDataUrl(image, width, height, { scale: Math.min(2, 4000 / Math.max(width, height)) }), width, height };
}

/**
 * Gets a document's HTML ready for Word, in the browser: diagrams become pictures, pictures
 * are embedded, and what Word has no use for is removed. Returns the HTML and what could not
 * be embedded: `linked` pictures stay as links, `diagrams` are left out. `author` is the
 * front matter's author, if it names one.
 */
export async function prepareHtml(html) {
  const page = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html'); // inert: loads nothing
  const body = page.body;
  const notes = { linked: 0, diagrams: 0 };
  const fontFamily = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const author = /^author:[ \t]*["']?(.+?)["']?[ \t]*$/m.exec(body.querySelector('.front-matter pre')?.textContent ?? '')?.[1] ?? '';

  // The front matter is metadata, not text: Word gets its title and author as document properties.
  for (const node of body.querySelectorAll('.front-matter, .footnote-backref, .mermaid-error')) node.remove();
  // The sanitizer leaves the LaTeX source behind as loose text inside <math>.
  for (const math of body.querySelectorAll('math')) {
    for (const node of [...math.childNodes]) if (node.nodeType === 3) node.remove();
  }

  await Promise.all([...body.querySelectorAll('.mermaid-block')].map(async (block) => {
    const svg = block.querySelector('svg');
    if (!svg) return; // a diagram with an error: its source is shown as code
    try {
      const { src, width, height } = await diagramImage(svg, fontFamily);
      const img = page.createElement('img');
      img.setAttribute('src', src);
      img.setAttribute('width', String(Math.round(width)));
      img.setAttribute('height', String(Math.round(height)));
      img.setAttribute('alt', svg.getAttribute('aria-roledescription') ? `Diagram (${svg.getAttribute('aria-roledescription')})` : 'Diagram');
      const p = page.createElement('p');
      p.append(img);
      block.replaceWith(p);
    } catch {
      notes.diagrams += 1;
      const p = page.createElement('p');
      p.textContent = '[A diagram is not included here. Print / Save as PDF keeps diagrams.]';
      block.replaceWith(p);
    }
  }));

  await Promise.all([...body.querySelectorAll('img')].map(async (img) => {
    const src = img.getAttribute('src') ?? '';
    if (WORD_READS.test(src)) return;
    try {
      img.setAttribute('src', await embeddable(new URL(src, location.href).href));
    } catch {
      // It is missing, or the site it is on does not let other pages read it: keep a link to it.
      notes.linked += 1;
      const link = page.createElement('a');
      link.setAttribute('href', src);
      link.textContent = img.getAttribute('alt') || 'Image';
      img.replaceWith(link);
    }
  }));

  return { html: body.innerHTML, notes, author };
}

/** The Word file for a document: { blob, notes }. `html` is preview.renderStandalone() output. */
export async function buildDocx({ title, html }) {
  const ready = await prepareHtml(html);
  const { doc } = documentFromHtml(ready.html, { title, author: ready.author, locale: navigator.language });
  return { blob: await Packer.toBlob(doc), notes: ready.notes };
}
