// The home page and the tool pages: the editor, the panel above it where the page has one
// (the table tools, the paste converter), and the account link in the header.
import { mountHomeEditor } from './home-editor.js';

const root = document.getElementById('try');
const api = root ? mountHomeEditor(root) : null;

const tool = document.querySelector('.table-tool');
if (api && tool?.dataset.mode === 'paste') import('./paste-tool.js').then(({ mountPasteTool }) => mountPasteTool(tool, api));
else if (api && tool) import('./table-tool.js').then(({ mountTableTool }) => mountTableTool(tool, api));

// Signed in on this browser (the session supabase-js keeps): the header links to the documents.
try {
  const nav = document.getElementById('nav-account');
  if (nav && localStorage.getItem('hashlite:auth')) nav.textContent = 'My documents';
} catch {
  // Storage blocked: keep "Sign in".
}
