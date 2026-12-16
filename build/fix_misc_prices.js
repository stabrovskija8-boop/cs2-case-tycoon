/* Приводит цены коллекционных предметов к разумным: граффити не должно стоить как «Тайное» */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'data', 'misc.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

// потолки по типу + «пол» для обычных, чтобы витрина не была из одних пятёрок
const CAP = { graffiti: 1200, patches: 4000, charms: 9000, pins: 4500 };

for (const kind of Object.keys(data)) {
  const arr = data[kind];
  if (!arr.length) continue;
  const cap = CAP[kind] || 5000;

  // сначала срезаем выбросы
  for (const it of arr) if (it.p > cap) it.p = cap;

  // затем растягиваем по логарифму внутри редкости, чтобы был виден порядок
  const groups = {};
  for (const it of arr) (groups[it.ord] = groups[it.ord] || []).push(it);
  for (const ord of Object.keys(groups)) {
    const g = groups[ord].sort((a, b) => a.p - b.p);
    const base = { 0: 8, 1: 20, 2: 55, 3: 140, 4: 350, 5: 700 }[ord] || 10;
    const top = Math.min(cap, base * 22);
    g.forEach((it, i) => {
      const t = g.length > 1 ? i / (g.length - 1) : 1;
      it.p = Math.max(4, Math.round(base * Math.pow(top / base, t)));
    });
  }

  const ps = arr.map(x => x.p).sort((a, b) => a - b);
  console.log(kind.padEnd(9), arr.length.toString().padStart(4), 'цена', ps[0], '—', ps[ps.length - 1],
    '| медиана', ps[Math.floor(ps.length / 2)]);
  const owns = {};
  arr.forEach(x => { owns[x.ord] = (owns[x.ord] || 0) + 1; });
  console.log('          по редкости:', JSON.stringify(owns));
}

const json = JSON.stringify(data);
fs.writeFileSync(file, json);
fs.writeFileSync(path.join(ROOT, 'www', 'data', 'misc.json'), json);
console.log('размер:', (json.length / 1024).toFixed(0), 'КБ');
