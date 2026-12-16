/* Заменяет символ ▾ в .nav-caret на SVG-стрелку во всех группах меню */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'www', 'index.html');
let s = fs.readFileSync(file, 'utf8');

const oldTag = '<b class="nav-caret">\u25BE</b>';
const newTag = '<b class="nav-caret"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></b>';
const n = s.split(oldTag).length - 1;
s = s.split(oldTag).join(newTag);
fs.writeFileSync(file, s, 'utf8');
console.log('заменено кареток:', n);
