/* Чинит наклейки с нулевой ценой: ставит медиану по капсуле (того же типа),
   чтобы они не ломали апгрейд (шанс 92% при цели 0 ₽).
   node build/fix_zero_stickers.js */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FILE = path.join(ROOT, 'www', 'data', 'capsules.json');

const raw = fs.readFileSync(FILE, 'utf8');
const caps = JSON.parse(raw);
const arr = Array.isArray(caps) ? caps : (caps.capsules || Object.values(caps));

const median = a => {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

let fixed = 0, stillZero = 0;
const log = [];

for (const c of arr) {
  const items = c.items || [];
  const good = items.filter(i => i.p > 0);
  if (!good.length) continue;

  // медиана по капсуле в целом и по «командным» наклейкам Paris/Copenhagen/Rio
  const allMed = median(good.map(i => i.p));

  for (const i of items) {
    if (i.p >= 5) continue;
    // ищем похожие: та же капсула, тип Team, имя содержит тот же турнир
    const yearMatch = (i.n.match(/(19|20)\d{2}/) || [])[0];
    const sameYear = items.filter(x => x !== i && x.p > 0 && yearMatch && String(x.n).includes(yearMatch));
    const sameKind = items.filter(x => x !== i && x.p > 0 && x.tru && i.tru && x.tru === i.tru);

    let price = 0;
    if (sameYear.length) price = median(sameYear.map(x => x.p));
    else if (sameKind.length) price = median(sameKind.map(x => x.p));
    else price = allMed;

    // не даём упасть ниже 5 ₽ и выше 40 000 ₽
    price = Math.max(5, Math.min(40000, Math.round(price)));
    if (!price) { stillZero++; continue; }

    log.push({ id: i.id, n: i.n, was: i.p, now: price, cap: c.n });
    i.p = price;
    fixed++;
  }
}

fs.writeFileSync(FILE, JSON.stringify(caps), 'utf8');

// копия в корневую data/
const MIRROR = path.join(ROOT, 'data', 'capsules.json');
if (fs.existsSync(MIRROR)) fs.writeFileSync(MIRROR, JSON.stringify(caps), 'utf8');

console.log('исправлено:', fixed, 'осталось нулевых:', stillZero);
log.forEach(x => console.log(`  ${x.id} ${x.n.slice(0, 46)} → ${x.now} ₽ (было ${x.was})`));
