/* Собирает финальные данные игры: кейсы, скины, реальные цены, цвета, кейс-пулы */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'game-data.json'), 'utf8'));
const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));

const WEARS = [
  { code: 'FN', en: 'Factory New', ru: 'Прямо с завода', short: 'FN', mult: 1.00, color: '#22c55e' },
  { code: 'MW', en: 'Minimal Wear', ru: 'Немного поношенное', short: 'MW', mult: 0.72, color: '#84cc16' },
  { code: 'FT', en: 'Field-Tested', ru: 'После полевых', short: 'FT', mult: 0.48, color: '#eab308' },
  { code: 'WW', en: 'Well-Worn', ru: 'Поношенное', short: 'WW', mult: 0.34, color: '#f97316' },
  { code: 'BS', en: 'Battle-Scarred', ru: 'Закалённое в боях', short: 'BS', mult: 0.23, color: '#ef4444' },
];

const RARITY = {
  consumer:      { ru: 'Ширпотреб',     color: '#b0c3d9', ord: 0 },
  industrial:    { ru: 'Промышленное',  color: '#5e98d9', ord: 1 },
  milspec:       { ru: 'Армейское',     color: '#4b69ff', ord: 2 },
  restricted:    { ru: 'Запрещённое',   color: '#8847ff', ord: 3 },
  classified:    { ru: 'Засекреченное', color: '#d32ce6', ord: 4 },
  covert:        { ru: 'Тайное',        color: '#eb4b4b', ord: 5 },
  extraordinary: { ru: 'Особо редкий',  color: '#ffd700', ord: 6 },
};

// Ищем цену конкретного износа; возвращаем реальную цену FN и реальную цену FT (для ориентира)
function lookup(name, cat) {
  const base = (cat === 'knife' || cat === 'gloves') ? '★ ' + name : name;
  const byWear = {};
  for (const w of WEARS) {
    const k = base + ' (' + w.en + ')';
    if (prices.has(k)) byWear[w.code] = prices.get(k);
  }
  if (!Object.keys(byWear).length && prices.has(base)) byWear.FN = prices.get(base);
  return byWear;
}

// базовая цена (FN) для предмета
function fnPrice(byWear, rarity) {
  const codes = Object.keys(byWear);
  if (!codes.length) {
    const F = { consumer: 15, industrial: 30, milspec: 70, restricted: 260, classified: 1100, covert: 5200, extraordinary: 25000 };
    return { p: F[rarity] || 100, real: false };
  }
  // если есть FN — берём её
  if (byWear.FN) return { p: byWear.FN, real: true };
  // иначе пересчитываем от ближайшего износа к FN
  const order = ['MW', 'FT', 'WW', 'BS'];
  for (const c of order) {
    if (byWear[c]) {
      const w = WEARS.find(x => x.code === c);
      return { p: Math.round(byWear[c] / w.mult), real: true };
    }
  }
  return { p: 100, real: false };
}

let real = 0, est = 0;
const items = [];

for (const it of d.items) {
  const byWear = lookup(it.name, it.category);
  const r = fnPrice(byWear, it.rarity);
  if (r.real) real++; else est++;
  // сохраняем реальные цены износов, если есть (точнее, чем пересчёт)
  const wprice = {};
  if (byWear.FN) wprice.FN = Math.round(byWear.FN);
  items.push({
    id: it.id,
    n: it.name,
    w: it.weapon,
    s: it.skinName,
    c: it.category,
    r: it.rarity,
    p: Math.max(5, Math.round(r.p)),
    img: it.id + '.png',
  });
}

const priceById = new Map(items.map(i => [i.id, i.p]));
const itemById = new Map(items.map(i => [i.id, i]));

// цена кейса: реальная с рынка, иначе от EV с затуханием
function casePrice(c) {
  const market = prices.get(c.n);
  if (market && market > 5) return Math.round(market);
  let ev = 0;
  c.pool.forEach(g => {
    g.items.forEach(x => { ev += g.weight * x.w * priceById.get(x.id); });
  });
  return Math.max(35, Math.round(Math.pow(ev, 0.7) * 4));
}

const cases = d.cases.map(c => {
  const price = casePrice(c);
  return {
    id: c.id,
    n: c.n,
    nru: c.nameRu,
    img: c.image,
    date: c.date,
    price,
    keyPrice: Math.max(10, Math.round(price * 0.55)),
    pool: c.pool.map(g => ({
      r: g.rarity,
      w: g.weight,
      items: g.items.map(x => x.id),
    })),
  };
});

const out = {
  version: 2,
  generated: new Date().toISOString(),
  wear: WEARS,
  rarity: RARITY,
  items,
  cases,
};

fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(out));
console.log('предметов:', items.length, 'реальная цена:', real, 'оценка:', est);
console.log('кейсов:', cases.length);
console.log('размер:', (fs.statSync(path.join(ROOT, 'data', 'game.json')).size / 1024).toFixed(0), 'КБ');
const pr = items.map(i => i.p).sort((a, b) => a - b);
console.log('цены: min', pr[0], 'median', pr[Math.floor(pr.length / 2)], 'max', pr[pr.length - 1]);
console.log('кейсы: min', Math.min(...cases.map(c => c.price)), 'max', Math.max(...cases.map(c => c.price)));
console.log('кейсы:', cases.slice().sort((a, b) => b.price - a.price).slice(0, 5).map(c => c.nru + '=' + c.price).join(', '));
console.log('дешёвые:', cases.slice().sort((a, b) => a.price - b.price).slice(0, 5).map(c => c.nru + '=' + c.price).join(', '));
console.log('MP7 Skulls:', itemById.get(items.find(i => i.n === 'MP7 | Skulls').id));
console.log('AK Redline:', items.find(i => i.n === 'AK-47 | Redline'));
