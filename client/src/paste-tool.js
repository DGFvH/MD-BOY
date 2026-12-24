// The panel on /paste-to-markdown: paste formatted text (or HTML source) and the Markdown
// goes into the editor below, with its preview. The conversion is in paste-md.js.
import { h } from './ui.js';
import { clipboardToMarkdown } from './paste-md.js';
import { count } from './track.js';
import { documentStats } from './preview.js';

export function mountPasteTool(panel, api) {
  const status = h('p', { class: 'tt-status', role: 'status' });
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  // How to paste here: a key press, or on a touch screen the menu that a long press opens.
  const how = matchMedia('(pointer: coarse)').matches ? 'tap and hold here, then choose Paste' : `click here and press ${mac ? '⌘V' : 'Ctrl+V'}`;
  const box = panel.querySelector('.pt-box') ?? h('div', { class: 'pt-box' });
  Object.assign(box, { contentEditable: 'true', tabIndex: 0, spellcheck: false });
  box.setAttribute('role', 'textbox');
  box.setAttribute('aria-label', 'Paste formatted text here');
  box.dataset.placeholder = `${how[0].toUpperCase()}${how.slice(1)}${how.startsWith('click') ? ' to paste' : ''}`;
  box.replaceChildren();

  function convert(clip) {
    const { markdown, kind, from, dropped } = clipboardToMarkdown(clip);
    if (!markdown) {
      status.textContent = 'There was no text to convert. Copy some text first, then paste it here.';
      return;
    }
    api.setText(markdown, 'Converted to Markdown.');
    count('tool', `paste-${kind}`);
    const n = documentStats(markdown).words; // the same count as in the bar under the editor
    const size = `${n.toLocaleString()} ${n === 1 ? 'word' : 'words'}`;
    const left = dropped
      ? ` ${dropped === 1 ? 'One picture is' : `${dropped} pictures are`} stored inside the document, not on the web, and ${dropped === 1 ? 'was' : 'were'} left out.`
      : '';
    status.textContent = kind === 'text'
      ? `That was plain text (${size}), so it is in the editor as it was.`
      : `Converted to Markdown from ${from}: ${size}.${left}`;
  }

  // Only a paste or a drop puts text in the box, and it goes to the editor, not into the box.
  box.addEventListener('beforeinput', (e) => e.preventDefault());
  const take = (e, data) => {
    if (!data) return;
    e.preventDefault();
    convert({ html: data.getData('text/html'), text: data.getData('text/plain') });
  };
  box.addEventListener('paste', (e) => take(e, e.clipboardData));
  box.addEventListener('drop', (e) => take(e, e.dataTransfer));
  // A paste anywhere else on the page (not in the editor or a field) is meant for the box too.
  document.addEventListener('paste', (e) => {
    const el = e.target instanceof Element ? e.target : null;
    if (el?.closest('.pt-box, .cm-editor, input, textarea, select, [contenteditable="true"], dialog')) return;
    take(e, e.clipboardData);
  });

  // One click instead of a key press, where the browser lets a page read the clipboard.
  const button = navigator.clipboard?.read && h('button', {
    type: 'button',
    class: 'tt-btn',
    onClick: async () => {
      try {
        const [item] = await navigator.clipboard.read();
        const read = async (type) => (item?.types.includes(type) ? (await item.getType(type)).text() : '');
        convert({ html: await read('text/html'), text: await read('text/plain') });
      } catch {
        status.textContent = `Your browser did not allow reading the clipboard. Instead, ${how.replace('here', 'in the box')}.`;
      }
    },
  }, 'Paste from clipboard');

  panel.replaceChildren(
    h('p', { class: 'tt-label', id: 'pt-label' }, 'Paste formatted text from Google Docs, Word, an email or a web page. HTML source works too.'),
    box,
    h('div', { class: 'tt-row' }, button, status));
  panel.classList.add('ready');
}
