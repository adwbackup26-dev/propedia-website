// The public InstantFlow demo at /instantflowdemo. It uses the real screens from src/flow, but with made-up people:
// the database file is swapped for demo/store.jsx, so nothing here can reach the real leads.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const here = f => fileURLToPath(new URL(`./demo/${f}`, import.meta.url));
const SWAP = { 'store.jsx': here('store.jsx'), 'Settings.jsx': here('Settings.jsx'), 'Connect.jsx': here('Connect.jsx') };
// His own details in the shared screens become the made-up agent's
const WORDS = [
  [/Email sent to \$\{l\.name\}\./g, 'Marked as sent to ${l.name}. This is a demo, so no email went out.'],
  [/Anirudha Warhadpande/g, 'Maya Carter'], [/Anirudha/g, 'Maya'], [/adwpande@gmail\.com/g, 'maya@example.com'], [/ani@propedia\.ca/g, 'maya@yourwebsite.ca'],
  [/HomeLife Miracle Realty Ltd\., Brokerage/g, 'Sample Realty Inc., Brokerage'], [/1339 Matheson Blvd E, Mississauga, ON L4W 1R1/g, '100 Example Street, Mississauga, ON'],
  [/647-803-5288/g, '416-555-0100'], [/propedia\.ca/g, 'yourwebsite.ca'], [/picked on Propedia/g, 'picked on your website'], [/'Propedia'/g, "'Your website'"], [/Iteration Inc/g, 'Paperwork'],
];
export default defineConfig({
  plugins: [{
    name: 'demo', enforce: 'pre',
    resolveId(id, from) { const f = id.split('/').pop(); return SWAP[f] && /\/src\/flow\/|\/demo\//.test(from || '') ? SWAP[f] : null; },
    transform(code, id) { return /\/(src\/flow|lib)\/[^/]+\.jsx?$/.test(id) ? { code: WORDS.reduce((t, [a, b]) => t.replace(a, b), code), map: null } : null; },
    generateBundle(_, files) {
      // Stops the build if anything private slips in
      for (const f of Object.values(files)) {
        const bad = String(f.code || f.source || '').match(/adwpande|warhadpande|anirudha|firebaseapp|instantflow-3f8fe|instantflow\/mcp|647-803/i);
        if (bad) this.error(`The demo contains private text: ${bad[0]} in ${f.fileName}`);
      }
    },
  }, react()],
  publicDir: false,
  build: { outDir: 'dist', emptyOutDir: false, sourcemap: false, rollupOptions: { input: 'instantflowdemo.html' } },
});
