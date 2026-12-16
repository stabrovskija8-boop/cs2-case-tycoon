/* Выравнивает цены кейсов: рейтинговая лестница по ценности содержимого */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'game.json'), 'utf8'));
const items = new Map(d.items.map(i => [i.id, i]));

const rows = d.cases.map(c => {
  const all = [];
  c.pool.forEach(g => g.items.forEach(id => all.push({ id, r: g.r, w: g.w })));
  const prices = all.map(x => ({ ...x, p: items.get(x.id).p }));
  prices.sort((a, b) => b.p - a.p);
  const top = prices.slice(0, Math.max(1, Math.floor(prices.length * 0.35)));
  const avgTop = top.reduce((s, x) => s + x.p, 0) / top.length;
  // EV взвешенный по реальным шансам
  let ev = 0;
  c.pool.forEach(g => g.items.forEach(id => { ev += g.w * (1 / g.items.length) * items.get(id).p; }));
  return { c, avgTop, ev, max: prices[0].p, n: all.length };
});

// рейтинг по среднему логу (топ + EV), чтобы дорогие кейсы стоили дороже
rows.forEach(r => { r.score = Math.log10(r.avgTop + 10) * 0.6 + Math.log10(r.ev + 10) * 0.4; });
const sorted = rows.slice().sort((a, b) => a.score - b.score);
const MIN = 45, MAX = 1100;
sorted.forEach((r, i) => {
  const t = sorted.length > 1 ? i / (sorted.length - 1) : 0.5;
  const price = Math.round(MIN * Math.pow(MAX / MIN, t) / 5) * 5;
  r.c.price = price;
  r.c.keyPrice = Math.max(10, Math.round(price * 0.45 / 5) * 5);
});

fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(d));
console.log('цены кейсов:');
sorted.forEach(r => console.log('  ', r.c.nru.padEnd(38), String(r.c.price).padStart(5), 'ключ', r.c.keyPrice, ' EV', Math.round(r.ev), ' топ', Math.round(r.avgTop), ' макс', r.max));
