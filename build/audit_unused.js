/* Ищет картинки в assets/img, на которые никто не ссылается
   (js / css / html / json), и считает занимаемое место. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WWW = path.join(ROOT, 'www');
const IMG = path.join(WWW, 'assets', 'img');

/* все файлы картинок (относительно assets/img) */
const files = [];
(function walk(dir, rel) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const r = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) walk(full, r);
    else files.push({ rel: r, size: fs.statSync(full).size });
  }
})(IMG, '');

/* весь текст проекта */
let hay = '';
for (const f of ['index.html']) {
  const p = path.join(WWW, f);
  if (fs.existsSync(p)) hay += fs.readFileSync(p, 'utf8');
}
for (const dir of ['js', 'css', 'data']) {
  const p = path.join(WWW, dir);
  if (!fs.existsSync(p)) continue;
  for (const f of fs.readdirSync(p)) {
    if (!/\.(js|css|json)$/.test(f)) continue;
    hay += '\n' + fs.readFileSync(path.join(p, f), 'utf8');
  }
}
/* нормализуем слеши и регистр для проверки */
const lower = hay.toLowerCase();

const unused = [];
for (const f of files) {
  const base = f.rel.split('/').pop();
  const variants = [
    f.rel.toLowerCase(),
    ('assets/img/' + f.rel).toLowerCase(),
    ('/assets/img/' + f.rel).toLowerCase(),
    base.toLowerCase(),
  ];
  const hit = variants.some(v => lower.includes(v));
  if (!hit) unused.push(f);
}

const sum = a => a.reduce((x, y) => x + y.size, 0);
const mb = n => (n / 1048576).toFixed(1) + ' МБ';

const byDir = {};
for (const u of unused) {
  const d = u.rel.includes('/') ? u.rel.split('/')[0] : '(корень)';
  byDir[d] = byDir[d] || { n: 0, s: 0 };
  byDir[d].n++;
  byDir[d].s += u.size;
}

console.log('всего картинок:', files.length, mb(sum(files)));
console.log('без ссылок:', unused.length, mb(sum(unused)));
console.log('--- по папкам ---');
for (const [d, v] of Object.entries(byDir).sort((a, b) => b[1].s - a[1].s)) {
  console.log(`  ${d.padEnd(14)} ${String(v.n).padStart(5)} шт ${mb(v.s).padStart(10)}`);
}
console.log('--- примеры ---');
unused.slice(0, 12).forEach(u => console.log('  ', u.rel, (u.size / 1024).toFixed(0) + ' КБ'));

/* сохраняем список, чтобы удалить */
fs.writeFileSync(path.join(__dirname, 'unused_images.json'), JSON.stringify(unused.map(u => u.rel), null, 0));
