/* Финальная сборка data/game.json используя оптимизированные .webp */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'game.json'), 'utf8'));
d.items.forEach(i => { i.img = i.img.replace(/\.png$/, '.webp'); });
d.cases.forEach(c => { c.img = c.img.replace(/\.png$/, '.webp'); });
fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(d));
console.log('ok', d.items.length, d.cases.length);
