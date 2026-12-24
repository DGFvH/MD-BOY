// The editor on the home page: the app's editor and preview for one document, kept in this
// browser, with no account needed. Everything that doesn't need a server works here:
// formatting, split view, math, diagrams, themes, opening files and every export.
// "Save" hands the text to the app, which stores it in an account.
//
// The page ships a plain textarea and a pre-rendered preview, so it reads (and indexes)
// without JavaScript; this module swaps in the real editor in the same box.
import 'katex/dist/katex.min.css';
import './widgets.css';
import './home-editor.css';
import { undo } from '@codemirror/commands';
import { createEditor, commands } from './editor.js';
import { createPreview, documentStats } from './preview.js';
import {
  exportMarkdown, exportHtml, exportDocx, buildStandaloneHtml, pickMarkdownFiles, readMarkdownFiles, titleFromMarkdown, copyRichText, printStandalone, exportCredit,
} from './export.js';
import { h, iconButton, toast, showMenu, debounce } from './ui.js';
import { loadGuestDraft, saveGuestDraft } from './guest.js';
import { THEMES, currentTheme, isDark, applyTheme, setTheme, onSystemThemeChange, themeMenuItems } from './theme.js';
import { getPrefs, setPref } from './storage.js';
import { askPdfOptions, pdfOptions, pageCss, withContents } from './pdf.js';
import { count, countOnce } from './track.js';

const MOD = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
const mobileQuery = window.matchMedia('(max-width: 700px)');

/** Markdown passed in the link: /#text=<URL-encoded Markdown>. Read from the fragment, so it never reaches a server. */
function linkedText() {
  const m = /^#text=(.*)$/s.exec(location.hash);
  if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search); // a reload shouldn't open it again
  try {
    return decodeURIComponent(m[1].replace(/\+/g, '%20'));
  } catch {
    return null;
  }
}

// Signed in on this browser: supabase-js keeps the session under this key (see supabase.js).
function signedIn() {
  try {
    return Boolean(localStorage.getItem('hashlite:auth'));
  } catch {
    return false;
  }
}

/**
 * Mounts the editor in root (the page's static editor box). Settings come from root's data
 * attributes, so each tool page can tune it in its HTML:
 *   data-page     keeps this page's text separately (tool pages); none on the home page
 *   data-view     the first view: edit, split or preview
 *   data-action   a highlighted button for the page's main job: copy, docs, docx, pdf, html,
 *                 open or copymd
 *   data-viewer   the Markdown viewer page: an "open a file" box until there is a document,
 *                 then the document alone, with its file name in place of the formatting buttons
 * Returns { editor, setText }.
 */
export function mountHomeEditor(root) {
  const staticInput = root.querySelector('textarea');
  const sample = staticInput?.defaultValue ?? '';
  const page = root.dataset.page || undefined;
  const viewer = 'viewer' in root.dataset;
  const viewPref = page ? `view:${page}` : 'homeView';
  const draft = loadGuestDraft(page);

  applyTheme();

  // ---- Layout ----
  const editorPane = h('div', { class: 'he-pane he-editor' });
  const content = h('article', { class: 'markdown-body' });
  // The same box is in the viewer page's HTML (build/gen-pages.mjs), so it is there before this runs.
  const dropBox = viewer && h('div', { class: 'he-drop' },
    h('h2', {}, 'Open or drop an .md file'),
    h('button', { type: 'button', class: 'he-drop-btn', onClick: () => run(openFile) }, 'Open .md file'),
    h('p', {}, 'Or paste Markdown from the clipboard. The file is read in your browser and is not uploaded.'));
  const previewPane = h('div', { class: 'he-pane he-preview', tabindex: '-1', 'aria-label': 'Preview' }, dropBox, content);
  const panes = h('div', { class: 'he-panes' }, editorPane, previewPane);

  const tb = (icon, label, cmd) => iconButton(icon, label, () => editor.run(cmd));
  const tools = h('div', { class: 'he-tools', role: 'toolbar', 'aria-label': 'Formatting' },
    tb('heading', 'Heading (cycle H1–H3)', commands.cycleHeading),
    tb('bold', `Bold (${MOD}+B)`, commands.bold),
    tb('italic', `Italic (${MOD}+I)`, commands.italic),
    h('span', { class: 'sep' }),
    tb('ul', `Bulleted list (${MOD}+Shift+8)`, commands.ul),
    tb('ol', `Numbered list (${MOD}+Shift+7)`, commands.ol),
    tb('task', `Task list (${MOD}+Shift+9)`, commands.task),
    tb('quote', 'Quote', commands.quote),
    h('span', { class: 'sep' }),
    tb('link', `Link (${MOD}+K)`, commands.link),
    tb('codeBlock', `Code block (${MOD}+Shift+K)`, commands.codeBlock),
    tb('table', 'Table', commands.table),
    tb('math', 'Math', commands.math));

  const viewButtons = {
    edit: iconButton('edit', `Editor only (${MOD}+/ cycles)`, () => setView('edit')),
    split: iconButton('split', 'Side by side', () => setView('split'), { class: 'icon-btn he-wide-only' }),
    preview: iconButton('eye', 'Preview only', () => setView('preview')),
  };
  const moreBtn = iconButton('more', 'More actions', (e) => showMenu(e.currentTarget, menuItems()));
  const saveBtn = h('button', {
    type: 'button', class: 'he-save', title: 'Save to your Hashlite account: folders, history and every device',
    onClick: () => saveToAccount(),
  }, signedIn() ? 'Save to my documents' : 'Save');
  const actions = {
    copy: ['Copy for Word / Docs', () => run(copyFormatted)],
    docs: ['Copy for Google Docs', () => run(copyFormatted)],
    docx: ['Download .docx', () => run(downloadDocx)],
    pdf: ['Save as PDF', () => run(() => printDoc({ ask: true }))],
    html: ['Copy HTML', () => run(copyHtmlSource)],
    open: ['Open .md file', () => run(openFile)],
    copymd: ['Copy Markdown', () => run(async () => {
      await navigator.clipboard.writeText(text());
      count('export', 'copy-md');
      toast('Markdown copied.');
    })],
  };
  const action = actions[root.dataset.action];
  const actionBtn = action && h('button', { type: 'button', class: 'he-action', onClick: action[1] }, action[0]);
  const docName = viewer && h('span', { class: 'he-doc-name' });
  let fileName = ''; // of the file that was opened, until the text is replaced by something else
  const bar = h('div', { class: 'he-bar' },
    tools, docName,
    h('div', { class: 'segmented', role: 'group', 'aria-label': 'View' }, viewButtons.edit, viewButtons.split, viewButtons.preview),
    moreBtn, actionBtn, saveBtn);

  const words = h('span');
  const stored = h('span', { class: 'he-stored' }, 'Saved in this browser');
  const status = h('div', { class: 'he-status' }, words, h('span', { class: 'he-spacer' }), stored);

  // ---- Editor and preview ----
  const preview = createPreview({ scroller: previewPane, content }, {
    isDark,
    onToggleTask: (line) => editor.toggleTaskAtLine(line),
    onScroll: () => syncFrom('preview'),
  });

  const store = debounce(() => {
    stored.textContent = saveGuestDraft(editor.getValue(), { page }) ? 'Saved in this browser' : 'Not saved: this browser blocks storage';
  }, 400);

  function refreshNow() {
    const text = editor.getValue();
    preview.update(text);
    const s = documentStats(text);
    words.textContent = `${s.words.toLocaleString()} words${s.minutes ? ` · ${s.minutes} min read` : ''}`;
    if (viewer) {
      const empty = !text.trim();
      root.classList.toggle('he-empty', empty);
      docName.textContent = empty ? '' : fileName || titleFromMarkdown(text);
    }
  }
  const refresh = debounce(refreshNow, 120);

  const editor = createEditor(editorPane, {
    onChange: () => {
      countOnce('tool', 'edit');
      stored.textContent = 'Saving…';
      store();
      refresh();
    },
    onSave: () => {
      store.cancel();
      saveGuestDraft(editor.getValue(), { page });
      stored.textContent = 'Saved in this browser';
      toast('Saved in this browser.', { action: { label: 'Save to account', onClick: saveToAccount } });
    },
    onCycleView: () => {
      const order = mobileQuery.matches ? ['edit', 'preview'] : ['edit', 'split', 'preview'];
      setView(order[(order.indexOf(shownView()) + 1) % order.length]);
    },
    onScroll: () => syncFrom('editor'),
  });
  editor.load(draft?.content ?? sample);

  root.replaceChildren(bar, panes, status);
  root.classList.add('ready');
  // Pasting is the main way in (an AI answer, a README): counted once per visit, never the text.
  root.addEventListener('paste', () => countOnce('tool', 'paste'), { capture: true });

  // Keep the text when leaving within the pause after typing.
  addEventListener('pagehide', () => {
    saveGuestDraft(editor.getValue(), { page, pending: !page && Boolean(loadGuestDraft()?.pending) });
  });

  function saveToAccount() {
    saveGuestDraft(editor.getValue(), { pending: true }); // the app picks it up from the main key
    count('tool', 'save');
    location.href = '/app';
  }

  // ---- Views ----
  const shownView = () => {
    const view = getPrefs()[viewPref] ?? root.dataset.view ?? 'split';
    return mobileQuery.matches && view === 'split' ? 'edit' : view;
  };
  function setView(view) {
    if (view) setPref(viewPref, view);
    const shown = shownView();
    panes.dataset.view = shown;
    bar.dataset.view = shown;
    for (const [k, b] of Object.entries(viewButtons)) {
      b.classList.toggle('active', k === shown);
      b.setAttribute('aria-pressed', String(k === shown));
    }
    preview.setVisible(shown !== 'edit');
  }
  mobileQuery.addEventListener('change', () => setView());
  setView();

  // ---- Scroll sync (split view) ----
  let scrollSource = null;
  let scrollTimer = 0;
  let scrollFrame = 0;
  function syncFrom(source) {
    if (shownView() !== 'split') return;
    if (scrollSource && scrollSource !== source) return;
    scrollSource = source;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => (scrollSource = null), 150);
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(() => {
      if (source === 'editor') preview.scrollToLine(editor.topLine());
      else editor.scrollToLine(preview.topLine());
    });
  }

  // ---- Actions ----
  const text = () => editor.getValue();
  const title = () => titleFromMarkdown(text());

  /** Replaces the text; Undo (or Ctrl+Z) brings the old text back. `name` is the file it came from, if any. */
  function replaceText(next, message, name = '') {
    fileName = name;
    if (next === text()) return refreshNow();
    editor.replace(next); // doesn't fire onChange
    saveGuestDraft(next, { page });
    refreshNow();
    editor.focus();
    if (viewer) previewPane.scrollTop = 0;
    const undoIt = () => {
      fileName = '';
      editor.run(undo);
    };
    toast(message, { timeout: 8000, action: { label: 'Undo', onClick: undoIt } });
  }
  const openedFile = (file) => replaceText(file.content, `Opened “${file.title}”.`, file.name);

  async function standalone(options) {
    return preview.renderStandalone(text(), options);
  }

  async function run(action) {
    try {
      await action();
    } catch (err) {
      toast(err.message, { type: 'error' });
    }
  }

  async function openFile() {
    const [file] = await pickMarkdownFiles();
    if (file) openedFile(file);
  }

  async function copyFormatted() {
    await copyRichText(await standalone(), text());
    toast('Copied. Paste it into Word, Google Docs or an email.');
  }

  // One at a time: a second click while the file is being made would download it twice.
  let makingDocx = false;
  async function downloadDocx() {
    if (makingDocx) return;
    makingDocx = true;
    const busy = toast('Making the Word file…', { timeout: 60000 });
    try {
      const message = await exportDocx(title(), standalone);
      toast(message, { timeout: message.length > 30 ? 9000 : 3500 });
    } finally {
      busy();
      makingDocx = false;
    }
  }

  async function copyHtmlSource() {
    await navigator.clipboard.writeText(await standalone());
    count('export', 'html-source');
    toast('HTML copied.');
  }

  // Dropping a Markdown file anywhere on the editor box opens it (the editor pane itself
  // inserts dropped text, as editors do). On the viewer page, anywhere on the page does.
  const dropZone = viewer ? window : root;
  const dropArea = viewer ? document.documentElement : root;
  dropZone.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types.includes('Files')) return;
    e.preventDefault();
    root.classList.add('he-dragging');
  });
  dropZone.addEventListener('dragleave', (e) => {
    if (!dropArea.contains(e.relatedTarget)) root.classList.remove('he-dragging');
  });
  dropZone.addEventListener('drop', async (e) => {
    root.classList.remove('he-dragging');
    if (!e.dataTransfer?.files.length || e.target.closest?.('.cm-editor')) return;
    e.preventDefault();
    const [file] = await readMarkdownFiles([...e.dataTransfer.files]);
    if (file) count('open', 'drop');
    if (file) openedFile(file);
    else toast('Only Markdown or text files can be opened here.', { type: 'error' });
  });

  // On the viewer page, with the editor out of sight, pasting opens the pasted Markdown.
  if (viewer) {
    addEventListener('paste', (e) => {
      if (shownView() !== 'preview' || e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const pasted = e.clipboardData?.getData('text/plain') ?? '';
      if (!pasted.trim()) return;
      e.preventDefault();
      count('open', 'paste');
      replaceText(pasted, 'Opened the pasted Markdown.');
    });
  }

  function menuItems() {
    return [
      { label: 'Open Markdown file…', icon: 'upload', onClick: () => run(openFile) },
      { label: 'New document', icon: 'plus', onClick: () => replaceText('', 'Started a new document.') },
      'separator',
      { label: 'Download Markdown (.md)', icon: 'download', onClick: () => exportMarkdown(title(), text()) },
      { label: 'Download HTML (.html)', icon: 'download', onClick: () => run(async () => exportHtml(title(), await standalone())) },
      { label: 'Download Word (.docx)', icon: 'download', onClick: () => run(downloadDocx) },
      { label: 'Print / Save as PDF', icon: 'printer', onClick: () => run(() => printDoc({ ask: true })) },
      { label: 'Copy as formatted text', icon: 'copy', onClick: () => run(copyFormatted) },
      { label: 'Copy HTML source', icon: 'code', onClick: () => run(copyHtmlSource) },
      'separator',
      { label: 'Theme…', icon: THEMES.find((t) => t.id === currentTheme()).icon, onClick: () => showMenu(moreBtn, themeMenuItems(pickTheme)) },
      { label: 'Line numbers', checked: Boolean(getPrefs().lineNumbers), onClick: () => editor.setLineNumbers(setPref('lineNumbers', !getPrefs().lineNumbers).lineNumbers) },
      { label: 'Credit Hashlite in HTML downloads', checked: exportCredit(), onClick: () => setPref('exportCredit', !exportCredit()) },
    ];
  }

  function pickTheme(id) {
    setTheme(id);
    preview.rerender();
  }
  onSystemThemeChange(() => {
    applyTheme();
    preview.rerender();
  });

  // The button and the menu ask for the page options first; Ctrl/⌘+P uses the last ones.
  async function printDoc({ ask = false } = {}) {
    const options = ask ? await askPdfOptions() : pdfOptions();
    if (!options) return;
    const body = await standalone();
    printStandalone(buildStandaloneHtml(title(), options.contents ? withContents(body) : body, { pageCss: pageCss(options) }));
  }
  // Ctrl/⌘+P prints the document, not the page around it.
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      run(() => printDoc());
    }
  });

  // A link with #text=… opens that Markdown, also when the page is already open.
  function openLinked() {
    const linked = linkedText();
    if (linked === null) return;
    countOnce('open', 'link'); // how the connector for AI assistants hands over a document
    if (text() === sample || !text().trim()) {
      editor.load(linked);
      saveGuestDraft(linked, { page });
      refreshNow();
    } else {
      replaceText(linked, 'Opened the linked document.');
    }
  }
  addEventListener('hashchange', openLinked);
  openLinked();

  editor.setLineNumbers(getPrefs().lineNumbers);
  refreshNow();
  return {
    editor,
    /** Replaces the text (undoable), e.g. from the table tools. */
    setText: (next, message) => (message ? replaceText(next, message) : (editor.replace(next), saveGuestDraft(next, { page }), refreshNow())),
  };
}
