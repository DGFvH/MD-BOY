// A read-only shared document: /s/<token>. The token is the only key; the database
// function returns that one document, never anything else.
import 'katex/dist/katex.min.css';
import { supabase } from './supabase.js';
import { renderMarkdown } from './preview.js';
import { renderDiagrams } from './render/mermaid.js';
import { h } from './ui.js';
import { countView } from './track.js';

const article = document.getElementById('doc');
const note = document.getElementById('note');
const foot = document.getElementById('foot');
const token = location.pathname.split('/').filter(Boolean)[1] ?? location.hash.slice(1);
const dark = matchMedia('(prefers-color-scheme: dark)').matches;

countView(); // as "/s": the token is not sent

function show(message) {
  article.replaceChildren(h('h1', {}, 'Not available'), h('p', {}, message), h('p', {}, h('a', { href: '/' }, 'Go to Hashlite')));
}

// The database decides whether this document's links may be clickable (links_ok).
// Before the database knew about that, the function had another name and no such answer.
let canReport = true;
async function fetchDocument() {
  let res = await supabase.rpc('shared_page', { p_token: token });
  if (res.error?.code === 'PGRST202') {
    canReport = false; // reports arrived in the database together with shared_page
    res = await supabase.rpc('get_shared_document', { p_token: token });
  }
  return res;
}

// Links to other sites become plain text, with the address written out so it can still be
// copied. Links inside the page (headings, footnotes) keep working.
function linksAsText(root) {
  let changed = 0;
  for (const a of [...root.querySelectorAll('a, area')]) {
    const href = a.getAttribute('href') ?? a.getAttribute('xlink:href');
    if (!href || href.startsWith('#')) continue;
    changed++;
    // A link in an image map or a drawing has no text of its own: it just stops being a link.
    if (!(a instanceof HTMLAnchorElement)) {
      a.removeAttribute('href');
      a.removeAttribute('xlink:href');
      continue;
    }
    const span = h('span', { class: 'plain-link' }, ...a.childNodes);
    const shown = span.textContent.trim();
    // What to write out: the web address, or the bare email address or phone number.
    const address = href.replace(/^(mailto|tel):/i, '').replace(/^([^?]*@[^?]*)\?.*$/, '$1');
    if (shown !== address && shown !== address.replace(/^https?:\/\//, '').replace(/\/$/, '')) {
      span.append(shown || span.querySelector('img') ? ` (${address})` : address);
    }
    a.replaceWith(span);
  }
  return changed;
}

// Links in other people's documents are marked as user content for search engines.
function markUserLinks(root) {
  for (const a of root.querySelectorAll('a, area')) {
    const href = a.getAttribute('href') ?? a.getAttribute('xlink:href');
    if (href && !href.startsWith('#')) a.setAttribute('rel', 'nofollow ugc noopener noreferrer');
  }
}

function reportForm() {
  const reason = h('textarea', { id: 'report-reason', rows: '3', maxlength: '1000', required: true, placeholder: 'For example: spam, a scam, illegal content' });
  const status = h('p', { class: 'muted', role: 'status' });
  const send = h('button', { type: 'submit', class: 'btn btn-secondary' }, 'Send report');
  return h('form', {
    class: 'share-report',
    onSubmit: async (e) => {
      e.preventDefault();
      send.disabled = true;
      const { error } = await supabase.rpc('report_document', { p_token: token, p_reason: reason.value });
      if (error) {
        status.textContent = error.code === 'HL400' ? error.message : 'The report could not be sent. Please try again later.';
        send.disabled = false;
        return;
      }
      e.target.replaceChildren(h('p', { role: 'status' }, 'Thank you. The report was sent and will be looked at.'));
    },
  },
  h('label', { for: 'report-reason' }, 'What is wrong with this document?'),
  reason,
  h('div', {}, send),
  status);
}

async function load() {
  if (!/^[\w-]{22}$/.test(token ?? '')) return show('This link is not valid.');
  const { data, error } = await fetchDocument();
  if (error) return show(error.status === 0 ? 'You appear to be offline.' : 'This document could not be loaded.');
  const doc = data?.[0];
  if (!doc) return show('This link is not shared (any more).');
  document.title = `${doc.title} – Hashlite`;
  article.innerHTML = renderMarkdown(doc.content);
  // Read-only: checkboxes can't be ticked here.
  for (const box of article.querySelectorAll('input[type="checkbox"]')) box.disabled = true;
  if (doc.links_ok === true) markUserLinks(article);
  else if (linksAsText(article)) {
    note.replaceChildren('Links in this document are shown as text, because its author’s account has not been reviewed yet. ',
      h('a', { href: '/acceptable-use#new-accounts' }, 'Why?'));
    note.hidden = false;
  }
  renderDiagrams(article, dark ? 'dark' : 'default');

  const report = h('button', { type: 'button', class: 'link-btn', onClick: () => report.replaceWith(reportForm()) }, 'Report this document');
  foot.replaceChildren(
    h('p', {}, `Last updated ${doc.updated_at.slice(0, 10)} · Written with `, h('a', { href: '/?from=share' }, 'Hashlite'), ', a free online Markdown editor.'),
    h('p', {}, canReport ? [report, ' · '] : null, h('a', { href: '/acceptable-use' }, 'Sharing rules')));
  foot.hidden = false;
}

load();
