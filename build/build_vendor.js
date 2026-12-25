/* Сборка браузерного бандла nostr-tools (IIFE, глобал NostrTools).
   Зависимости лежат в build/bgrm/node_modules (не коммитятся).
   Запуск: node build/build_vendor.js */
'use strict';
const path = require('path');
const fs = require('fs');
const root = path.join(__dirname, '..');
const bgrm = path.join(__dirname, 'bgrm');
const esbuild = require(path.join(bgrm, 'node_modules', 'esbuild'));

const out = path.join(root, 'www', 'js', 'vendor', 'nostr-tools.js');
fs.mkdirSync(path.dirname(out), { recursive: true });

esbuild.buildSync({
  stdin: {
    contents: `export { generateSecretKey, getPublicKey, finalizeEvent, SimplePool, verifyEvent } from 'nostr-tools';`,
    resolveDir: bgrm,
    loader: 'js',
  },
  bundle: true,
  format: 'iife',
  globalName: 'NostrTools',
  platform: 'browser',
  target: ['es2020'],
  minify: true,
  legalComments: 'none',
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: out,
});
const sz = fs.statSync(out).size;
console.log('vendor bundle:', path.relative(root, out), (sz / 1024).toFixed(1) + ' KB');
