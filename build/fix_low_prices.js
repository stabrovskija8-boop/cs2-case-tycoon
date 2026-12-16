/* Выравнивает цены ширпотреба/промышленных: они не должны стоить как «Тайное» */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'data', 'game.json');
const game = JSON.parse(fs.readFileSync(file, 'utf8'));

// потолки по редкости — бюджетные скины должны быть бюджетными
const CAP = { consumer: 260, industrial: 900 };

let changed = 0;
for (const it of game.items) {
  const cap = CAP[it.r];
  if (!cap) continue;
  if (it.p > cap) { it.p = cap; changed++; }
}

// внутри редкости разложим цены логарифмически, чтобы был разброс, а не одна цифра
for (const rar of ['consumer', 'industrial']) {
  const arr = game.items.filter(i => i.r === rar).sort((a, b) => a.p - b.p);
  const lo = rar === 'consumer' ? 6 : 25;
  const hi = CAP[rar];
  arr.forEach((it, i) => {
    const t = arr.length > 1 ? i / (arr.length - 1) : 1;
    it.p = Math.max(4, Math.round(lo * Math.pow(hi / lo, t)));
  });
  console.log(rar, 'диапазон', arr[0].p, '-', arr[arr.length - 1].p, '| шт', arr.length);
}

fs.writeFileSync(file, JSON.stringify(game));
fs.writeFileSync(path.join(ROOT, 'www', 'data', 'game.json'), JSON.stringify(game));
console.log('подрезано цен:', changed, '| всего предметов:', game.items.length);
const by = {};
game.items.forEach(i => by[i.r] = (by[i.r] || 0) + 1);
console.log(JSON.stringify(by));
console.log('Howl на месте:', !!game.items.find(i => /Howl/.test(i.s || '')), '| contraband:', !!game.rarity.contraband);
