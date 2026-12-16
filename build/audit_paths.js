/* Регистрочувствительный аудит картинок: WebView2 отдаёт файлы через
   виртуальный хост и может не найти файл, если регистр в данных не совпадает. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WWW = path.join(ROOT, 'www');
const IMG = path.join(WWW, 'assets', 'img');
const DATA = path.join(WWW, 'data');

const rd = f => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));

const refs = []; // { where, img }
const push = (where, img) => { if (img) refs.push({ where, img }); };

const game = rd('game.json');
game.items.forEach(i => push('game.items', i.img));
game.cases.forEach(c => push('game.cases', c.img));
rd('agents.json').forEach(a => push('agents', a.img));
rd('music.json').forEach(m => push('music', m.img));
rd('stickers.json').forEach(s => push('stickers', s.img));
const misc = rd('misc.json');
for (const k of Object.keys(misc)) misc[k].forEach(x => push('misc.' + k, x.img));
const cont = rd('containers.json');
cont.items.forEach(c => push('containers', c.img));
rd('capsules.json').forEach(c => push('capsules', c.img));

/* реальные имена файлов */
const files = new Set();
for (const dir of ['', 'medals', 'walls']) {
  const p = path.join(IMG, dir);
  if (fs.existsSync(p)) for (const f of fs.readdirSync(p)) files.add(dir ? dir + '/' + f : f);
}

const missing = [];
const caseBad = [];
for (const r of refs) {
  if (!files.has(r.img)) {
    const lower = r.img.toLowerCase();
    const hit = [...files].find(f => f.toLowerCase() === lower);
    if (hit) caseBad.push({ ...r, real: hit });
    else missing.push(r);
  }
}

/* также проверяем сами картинки контейнеров и медалей из JS-данных */
const jsFiles = ['medals_data.js', 'walls_data.js'];
const jsCaseBad = [];
for (const f of jsFiles) {
  const p = path.join(WWW, 'js', f);
  if (!fs.existsSync(p)) continue;
  const txt = fs.readFileSync(p, 'utf8');
  const re = /"img"\s*:\s*"\/(assets\/img\/[^"]+)"/g;
  let m;
  while ((m = re.exec(txt))) {
    const rel = m[1].replace(/^\/assets\/img\//, '');
    if (!files.has(rel)) {
      const hit = [...files].find(x => x.toLowerCase() === rel.toLowerCase());
      if (hit) jsCaseBad.push({ where: f, img: rel, real: hit });
    }
  }
}

console.log('всего ссылок:', refs.length, '| файлов в assets/img:', files.size);
console.log('нет файла совсем:', missing.length);
missing.slice(0, 15).forEach(x => console.log('  MISSING', x.where, x.img));
console.log('регистр не совпадает:', caseBad.length);
caseBad.slice(0, 15).forEach(x => console.log('  CASE', x.where, x.img, '->', x.real));
console.log('медали/обои с другим регистром:', jsCaseBad.length);
jsCaseBad.slice(0, 10).forEach(x => console.log('  JSCASE', x.where, x.img, '->', x.real));

/* какие расширения вообще лежат */
const ext = {};
for (const f of files) {
  const e = (f.match(/\.[a-z0-9]+$/i) || ['нет'])[0].toLowerCase();
  ext[e] = (ext[e] || 0) + 1;
}
console.log('расширения:', JSON.stringify(ext));
