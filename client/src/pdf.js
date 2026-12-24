// Page options for "Print / Save as PDF": paper size, margins, page numbers and a contents
// list. The browser makes the PDF; these options are CSS it follows when it prints.
import { h, modal, escapeHtml } from './ui.js';
import { getPrefs, setPref } from './storage.js';
import { usesLetter } from './paper.js';

const MARGINS = { narrow: '12mm', normal: '20mm', wide: '30mm' };

/** The options last chosen in this browser; before that, the paper of the visitor's region and no extras. */
export function pdfOptions() {
  const saved = getPrefs().pdf ?? {};
  return {
    paper: ['a4', 'letter'].includes(saved.paper) ? saved.paper : usesLetter(navigator.language) ? 'letter' : 'a4',
    margin: Object.hasOwn(MARGINS, saved.margin) ? saved.margin : 'normal',
    numbers: Boolean(saved.numbers),
    contents: Boolean(saved.contents),
  };
}

/** Page numbers come from CSS page margin boxes, which Chrome and Edge print; other browsers have their own setting. */
export const canNumberPages = () => typeof CSSMarginRule === 'function';

/** The @page rule for the options. */
export function pageCss({ paper, margin, numbers }) {
  const number = numbers ? ' @bottom-center { content: counter(page) " / " counter(pages); font: 9pt system-ui, sans-serif; color: #6b6b78; }' : '';
  return `@page { size: ${paper === 'letter' ? 'letter' : 'A4'}; margin: ${MARGINS[margin] ?? MARGINS.normal};${number} }`;
}

/**
 * Puts a contents list into a rendered document (the element that holds its blocks): after the
 * title (a first h1), else at the top. Lists h1 to h3, with links. Returns the list's element,
 * or null when there are fewer than two headings to list.
 */
export function insertContents(article) {
  const first = [...article.children].find((el) => !el.matches('.front-matter'));
  const title = first?.matches('h1') ? first : null;
  const headings = [...article.querySelectorAll(':scope > :is(h1, h2, h3)')].filter((el) => el !== title && el.id && el.textContent.trim());
  if (headings.length < 2) return null;
  const top = Math.min(...headings.map((el) => Number(el.tagName[1])));
  const nav = article.ownerDocument.createElement('nav');
  nav.className = 'pdf-contents';
  nav.setAttribute('aria-label', 'Contents');
  nav.innerHTML = `<p class="pdf-contents-title">Contents</p><ul>${headings.map((el) =>
    `<li class="pdf-l${Number(el.tagName[1]) - top + 1}"><a href="#${encodeURIComponent(el.id)}">${escapeHtml(el.textContent.trim())}</a></li>`).join('')}</ul>`;
  if (title) title.after(nav);
  else if (first) first.before(nav);
  else article.append(nav);
  return nav;
}

/** The same for a document's HTML (preview.renderStandalone output). */
export function withContents(bodyHtml) {
  const page = new DOMParser().parseFromString(`<body>${bodyHtml}</body>`, 'text/html'); // inert: loads nothing
  insertContents(page.body);
  return page.body.innerHTML;
}

/** Asks for the page options and remembers them. Resolves to the options, or undefined when the dialog is closed. */
export function askPdfOptions() {
  const now = pdfOptions();
  const numbered = canNumberPages();
  return modal({
    title: 'PDF page options',
    render: (close) => {
      const radio = (name, value, label) =>
        h('label', {}, h('input', { type: 'radio', name, value, checked: now[name] === value }), label);
      const check = (name, label, props = {}) =>
        h('label', {}, h('input', { type: 'checkbox', name, checked: now[name], ...props }), label);
      const form = h('form', {
        class: 'pdf-options',
        onSubmit: (e) => {
          e.preventDefault();
          const data = new FormData(form);
          const options = {
            paper: data.get('paper'),
            margin: data.get('margin'),
            numbers: numbered && data.has('numbers'),
            contents: data.has('contents'),
          };
          setPref('pdf', options);
          close(options);
        },
      },
      h('fieldset', {}, h('legend', {}, 'Paper size'), radio('paper', 'a4', 'A4'), radio('paper', 'letter', 'Letter')),
      h('fieldset', {}, h('legend', {}, 'Margins'), radio('margin', 'narrow', 'Narrow'), radio('margin', 'normal', 'Normal'), radio('margin', 'wide', 'Wide')),
      h('fieldset', {}, h('legend', {}, 'Add'),
        check('numbers', 'Page numbers', numbered ? {} : { checked: false, disabled: true }),
        check('contents', 'Contents list after the title')),
      h('p', { class: 'pdf-note' }, numbered
        ? 'Your browser’s print dialog opens next. Choose “Save as PDF” as the destination.'
        : 'Your browser’s print dialog opens next. Choose “Save as PDF” there. For page numbers in this browser, turn on “Headers and footers” in that dialog.'),
      h('div', { class: 'pdf-actions' },
        h('button', { type: 'button', onClick: () => close(undefined) }, 'Cancel'),
        h('button', { type: 'submit', autofocus: true }, 'Print / Save as PDF')));
      return form;
    },
  });
}
