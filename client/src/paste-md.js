// Formatted text to Markdown: takes the HTML that Google Docs, Word, a mail app or a web page
// puts on the clipboard (or HTML source someone pastes) and writes it as Markdown.
//
// The HTML is parsed into an inert document (nothing in it runs or loads), tidied of each
// app's habits, and then written out by turndown. Browser only: it needs DOMParser.
import TurndownService from 'turndown';

// Where a paste came from, as the page says it: "Converted to Markdown from …".
const SOURCES = {
  gdocs: 'Google Docs',
  word: 'Word',
  sheet: 'a spreadsheet',
  web: 'formatted text',
  html: 'HTML source',
};

/** A name for where clipboard HTML came from: a key of SOURCES. */
export function sourceOf(html) {
  if (/docs-internal-guid/.test(html)) return 'gdocs';
  if (/google-sheets-html-origin|urn:schemas-microsoft-com:office:excel/.test(html)) return 'sheet';
  if (/urn:schemas-microsoft-com:office:word|class="?Mso|mso-list/.test(html)) return 'word';
  return 'web';
}

/** Does plain text look like HTML source, such as a pasted page or snippet? */
export function looksLikeHtml(text) {
  const t = text.trim();
  return /^<(!doctype|[a-z][a-z0-9]*)\b[^>]*>/i.test(t) && /<\/[a-z][a-z0-9]*>\s*$/i.test(t);
}

// ---- Tidying ----------------------------------------------------------------

const styleOf = (el) => el.getAttribute('style') ?? '';
const unwrap = (el) => el.replaceWith(...el.childNodes);

function rename(el, tag) {
  const next = el.ownerDocument.createElement(tag);
  next.append(...el.childNodes);
  el.replaceWith(next);
  return next;
}

function wrapContents(el, tag) {
  const inner = el.ownerDocument.createElement(tag);
  inner.append(...el.childNodes);
  el.append(inner);
}

// A code editor copies its text as coloured <span>s in a "white-space: pre" box. That is
// text, not formatting, so the plain-text copy is the one to use.
function isEditorCopy(body) {
  const boxes = [...body.children].filter((el) => !/^(META|STYLE)$/.test(el.tagName));
  return boxes.length > 0
    && boxes.every((el) => /white-space:\s*pre/i.test(styleOf(el)))
    && !body.querySelector('h1, h2, h3, h4, h5, h6, ul, ol, table, p, b, strong, em, i, a[href]');
}

// Google Docs and Word write bold, italic and the like as styles on <span>s.
function stylesToTags(body) {
  for (const el of body.querySelectorAll('b, strong')) {
    if (/^(normal|[1-4]00)$/.test(el.style.fontWeight)) unwrap(el); // Google Docs wraps everything in <b style="font-weight:normal">
  }
  for (const el of [...body.querySelectorAll('span[style], font[style]')]) {
    if (!el.textContent.trim()) continue;
    const st = el.style;
    if (/mono|courier|consolas|menlo/i.test(st.fontFamily) && !el.closest('pre, code')) wrapContents(el, 'code');
    if (/^(bold|bolder|[6-9]00)$/.test(st.fontWeight)) wrapContents(el, 'strong');
    if (/italic|oblique/.test(st.fontStyle)) wrapContents(el, 'em');
    if (/line-through/.test(`${st.textDecoration} ${st.textDecorationLine}`)) wrapContents(el, 'del');
    if (st.verticalAlign === 'super') wrapContents(el, 'sup');
    if (st.verticalAlign === 'sub') wrapContents(el, 'sub');
  }
  // A heading is bold already; marking it again would write "# **Title**".
  for (const el of body.querySelectorAll(':is(h1, h2, h3, h4, h5, h6) :is(strong, b)')) unwrap(el);
}

// The "Title" style of Google Docs and Word is a paragraph in large type, not a heading.
// The first one becomes the top heading.
function titles(body) {
  const title = body.querySelector('p.MsoTitle') ?? [...body.querySelectorAll('p')].find((p) => {
    const run = p.children.length === 1 && p.firstElementChild.matches('span') ? p.firstElementChild : null;
    return run && p.textContent.trim() === run.textContent.trim() && parseFloat(run.style.fontSize) >= 26 && /pt$/.test(run.style.fontSize);
  });
  if (title && title.textContent.trim()) rename(title, 'h1');
}

// Word writes a list as loose paragraphs: "mso-list: l0 level2 lfo1", each with its bullet
// or number as text. Rebuild the lists from the levels.
function wordLists(body) {
  const isItem = (el) => el?.tagName === 'P' && /mso-list\s*:[^;]*level\d/i.test(styleOf(el));
  const runs = [];
  for (const p of body.querySelectorAll('p')) {
    if (!isItem(p)) continue;
    if (isItem(p.previousElementSibling) && runs.length) runs.at(-1).push(p);
    else runs.push([p]);
  }
  for (const run of runs) {
    const stack = []; // the open lists, outermost first
    for (const p of run) {
      const level = Number(/level(\d+)/i.exec(styleOf(p))[1]);
      const markerEl = [...p.querySelectorAll('span')].find((s) => /mso-list\s*:\s*ignore/i.test(styleOf(s)));
      const marker = (markerEl?.textContent ?? '').trim();
      markerEl?.remove();
      while (stack.length && stack.at(-1).level > level) stack.pop();
      if (!stack.length || stack.at(-1).level < level) {
        const list = body.ownerDocument.createElement(/^(\d+|[a-z]{1,3}|[ivxlc]+)[.)]$/i.test(marker) ? 'ol' : 'ul');
        const parent = stack.at(-1)?.list.lastElementChild;
        if (parent) parent.append(list);
        else p.before(list);
        stack.push({ level, list });
      }
      const li = body.ownerDocument.createElement('li');
      li.append(...p.childNodes);
      stack.at(-1).list.append(li);
      p.remove();
    }
  }
}

function lists(body) {
  // Google Docs puts a nested list next to the item it belongs to, not inside it.
  for (const list of [...body.querySelectorAll(':is(ul, ol) > :is(ul, ol)')]) {
    const item = list.previousElementSibling;
    if (item?.tagName === 'LI') item.append(list);
    else {
      const li = body.ownerDocument.createElement('li');
      list.before(li);
      li.append(list);
    }
  }
  for (const li of body.querySelectorAll('li')) {
    // Checklists: Google Docs marks the item; web pages have a checkbox in it.
    const box = li.querySelector(':scope > input[type="checkbox"], :scope > p:first-child > input[type="checkbox"]');
    if (li.getAttribute('role') === 'checkbox') {
      li.dataset.task = li.getAttribute('aria-checked') === 'true' ? 'x' : ' ';
      li.querySelector(':scope > img')?.remove(); // Google Docs draws the box as a picture
    } else if (box) li.dataset.task = box.checked ? 'x' : ' ';
    box?.remove();
    // One paragraph in an item is just the item's text.
    for (const p of [...li.children].filter((el) => el.tagName === 'P')) unwrap(p);
  }
}

function tables(body) {
  for (const table of [...body.querySelectorAll('table')].reverse()) {
    const rows = [...table.rows].filter((row) => row.closest('table') === table);
    const cells = rows.flatMap((row) => [...row.cells]);
    // A table that holds another table, or that has one cell, is page layout: keep what is in it.
    const layout = table.querySelector('table') || cells.length < 2 || table.getAttribute('role') === 'presentation';
    if (layout) {
      for (const cell of cells) rename(cell, 'div');
      for (const el of [...table.querySelectorAll('tr, thead, tbody, tfoot, colgroup, caption')].filter((x) => x.closest('table') === table)) {
        if (el.tagName === 'COLGROUP') el.remove();
        else unwrap(el);
      }
      unwrap(table);
    } else {
      // The first row becomes the header, which is bold already.
      for (const el of rows[0].querySelectorAll('strong, b')) unwrap(el);
    }
  }
}

function links(body) {
  for (const a of body.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    // Links copied from Google's own pages go through a redirect.
    const viaGoogle = /^https?:\/\/(www\.)?google\.[a-z.]+\/url\?/.test(href) && new URL(href).searchParams.get('q');
    if (!a.textContent.trim() && !a.querySelector('img')) a.remove(); // an icon link, such as a heading's anchor
    else if (viaGoogle && /^https?:\/\//.test(viaGoogle)) a.setAttribute('href', viaGoogle);
    else if (!/^(https?:|mailto:|tel:|#|\/)/i.test(href)) unwrap(a);
  }
}

/** Keeps pictures that are on the web; returns how many others (inside the document) were left out. */
function images(body) {
  let dropped = 0;
  for (const img of [...body.querySelectorAll('img')]) {
    const src = img.getAttribute('src') ?? '';
    const tiny = Number(img.getAttribute('width')) === 1 || Number(img.getAttribute('height')) === 1; // tracking pixels
    if (/^https?:\/\//i.test(src) && !tiny) continue;
    if (!tiny && src) dropped += 1;
    img.remove();
  }
  return dropped;
}

function tidy(body) {
  body.querySelectorAll('style, script, meta, link, title, xml, noscript, template, iframe, object, embed, svg, button, select, textarea, input:not([type="checkbox"])')
    .forEach((el) => el.remove());
  const comments = [];
  const walker = body.ownerDocument.createTreeWalker(body, NodeFilter.SHOW_COMMENT);
  while (walker.nextNode()) comments.push(walker.currentNode);
  comments.forEach((c) => c.remove());
  for (const el of [...body.querySelectorAll('*')]) {
    if (el.tagName.includes(':')) el.remove(); // Word's <o:p> and the like
    else if (/display\s*:\s*none|mso-hide\s*:\s*all/i.test(styleOf(el)) || el.hidden) el.remove();
  }
  wordLists(body);
  titles(body);
  stylesToTags(body);
  lists(body);
  tables(body);
  links(body);
  for (const p of body.querySelectorAll('p.MsoQuote, p.MsoIntenseQuote')) rename(p, 'blockquote');
  for (const el of body.querySelectorAll('sup, sub')) [...el.attributes].forEach((a) => el.removeAttribute(a.name));
  return images(body);
}

// ---- Writing Markdown -------------------------------------------------------

const languageOf = (el) =>
  /\b(?:language|lang|highlight-source)-([\w+#-]+)/.exec(`${el.className} ${el.firstElementChild?.className ?? ''} ${el.parentElement?.className ?? ''}`)?.[1] ?? '';

function writer() {
  const td = new TurndownService({
    headingStyle: 'atx',
    hr: '---',
    bulletListMarker: '-',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
    strongDelimiter: '**',
  });
  td.keep(['sup', 'sub']);
  // Text such as "<div>" would be read as HTML in Markdown; a backslash keeps it as text.
  const escape = td.escape.bind(td);
  td.escape = (text) => escape(text).replace(/<(?=[a-z/!?])/gi, '\\<');
  td.addRule('strikethrough', { filter: ['del', 's', 'strike'], replacement: (content) => (content.trim() ? `~~${content}~~` : content) });
  td.addRule('highlight', { filter: 'mark', replacement: (content) => (content.trim() ? `==${content}==` : content) });
  td.addRule('code block', {
    filter: 'pre',
    replacement(content, node) {
      const code = node.textContent.replace(/\n$/, '');
      const fence = '`'.repeat(Math.max(3, ...[...code.matchAll(/`+/g)].map((m) => m[0].length + 1)));
      return `\n\n${fence}${languageOf(node)}\n${code}\n${fence}\n\n`;
    },
  });
  td.addRule('list item', {
    filter: 'li',
    replacement(content, node, options) {
      const list = node.parentNode;
      const items = [...list.children].filter((el) => el.tagName === 'LI');
      const marker = list.nodeName === 'OL' ? `${(Number(list.getAttribute('start')) || 1) + items.indexOf(node)}. ` : `${options.bulletListMarker} `;
      const task = node.dataset.task ? `[${node.dataset.task}] ` : '';
      const body = content.replace(/^\n+/, '').replace(/\n+$/, '').replace(/\n/g, `\n${' '.repeat(marker.length)}`);
      return `${marker}${task}${body}${node.nextElementSibling ? '\n' : ''}`;
    },
  });
  // Tables: the first row is the header, as Markdown needs one.
  const sideOf = (el) => (el ? el.getAttribute('align') || el.style.textAlign : '');
  const alignOf = (cell) => ({ left: ':--', center: ':-:', right: '--:' })[(sideOf(cell) || sideOf(cell.firstElementChild) || '').toLowerCase()] ?? '---';
  td.addRule('table cell', {
    filter: ['th', 'td'],
    replacement(content, node) {
      const text = content.trim().replace(/\n{2,}/g, '<br>').replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
      return ` ${text} |${' |'.repeat(Math.max(0, (Number(node.getAttribute('colspan')) || 1) - 1))}`;
    },
  });
  td.addRule('table row', {
    filter: 'tr',
    replacement(content, node) {
      const first = node.closest('table')?.rows[0] === node;
      const rule = first ? `\n|${[...node.cells].map((cell) => ` ${alignOf(cell)} |${' --- |'.repeat(Math.max(0, (Number(cell.getAttribute('colspan')) || 1) - 1))}`).join('')}` : '';
      return `\n|${content}${rule}`;
    },
  });
  td.addRule('table section', { filter: ['thead', 'tbody', 'tfoot'], replacement: (content) => content });
  td.addRule('table', { filter: 'table', replacement: (content) => `\n\n${content.trim()}\n\n` });
  td.addRule('table caption', { filter: 'caption', replacement: (content) => (content.trim() ? `\n\n${content.trim()}\n\n` : '') });
  return td;
}

let shared;

/**
 * HTML to Markdown. Returns { markdown, dropped }: `dropped` counts the pictures that were
 * left out because they exist only inside the document they were copied from.
 */
export function htmlToMarkdown(html) {
  const page = new DOMParser().parseFromString(html, 'text/html');
  const dropped = tidy(page.body);
  shared ??= writer();
  const markdown = shared.turndown(page.body)
    .replace(/\u00a0/g, ' ')
    .replace(/^[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { markdown: markdown ? `${markdown}\n` : '', dropped };
}

/**
 * What to put in the editor for a paste. `html` and `text` are the clipboard's two versions.
 * Returns { markdown, kind, from, dropped }: kind is a key of SOURCES, or 'text' when the
 * clipboard held plain text, which is used as it is.
 */
export function clipboardToMarkdown({ html = '', text = '' }) {
  if (html.trim()) {
    const page = new DOMParser().parseFromString(html, 'text/html');
    if (!isEditorCopy(page.body)) {
      const kind = sourceOf(html);
      const { markdown, dropped } = htmlToMarkdown(html);
      if (markdown) return { markdown, kind, from: SOURCES[kind], dropped };
    }
  }
  if (looksLikeHtml(text)) {
    const { markdown, dropped } = htmlToMarkdown(text);
    if (markdown) return { markdown, kind: 'html', from: SOURCES.html, dropped };
  }
  const plain = text.replace(/\r\n?/g, '\n').trim();
  return { markdown: plain ? `${plain}\n` : '', kind: 'text', from: '', dropped: 0 };
}
