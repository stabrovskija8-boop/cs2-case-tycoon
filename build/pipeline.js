/* Полная сборка данных: категории, реальные цены, баланс, флоаты, фазы */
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

const FALLBACK = { consumer: 15, industrial: 30, milspec: 70, restricted: 260, classified: 1100, covert: 5200, extraordinary: 25000 };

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

function fnPrice(byWear, rarity) {
  const codes = Object.keys(byWear);
  if (!codes.length) return { p: FALLBACK[rarity] || 100, real: false };
  if (byWear.FN) return { p: byWear.FN, real: true };
  for (const c of ['MW', 'FT', 'WW', 'BS']) {
    if (byWear[c]) return { p: Math.round(byWear[c] / WEARS.find(x => x.code === c).mult), real: true };
  }
  return { p: 100, real: false };
}

(async () => {
  const skins = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json').then(r => r.json());
  const byId = new Map(skins.map(s => [s.id, s]));

  let real = 0, est = 0, knives = 0, gloves = 0;
  const items = d.items.map(it => {
    const s = byId.get(it.id);
    let cat = 'weapon';
    if (s) {
      const cid = s.category.id;
      if (cid.includes('melee')) cat = 'knife';
      else if (cid.includes('gloves')) cat = 'gloves';
      else if (cid.includes('equipment')) cat = 'equipment';
    }
    if (/^(Bayonet|Flip Knife|Gut Knife|Karambit|M9 Bayonet|Huntsman Knife|Falchion Knife|Bowie Knife|Butterfly Knife|Shadow Daggers|Paracord Knife|Survival Knife|Ursus Knife|Navaja Knife|Nomad Knife|Stiletto Knife|Talon Knife|Skeleton Knife|Kukri Knife|Classic Knife)$/.test(it.weapon)) cat = 'knife';
    if (/gloves|wraps/i.test(it.weapon)) cat = 'gloves';
    if (cat === 'knife') knives++;
    if (cat === 'gloves') gloves++;

    const byWear = lookup(it.name, cat);
    const r = fnPrice(byWear, it.rarity);
    if (r.real) real++; else est++;

    // ножи и перчатки всегда «Особо редкие» — они лежат только в редком пуле
    const rarity = (cat === 'knife' || cat === 'gloves') ? 'extraordinary' : it.rarity;

    const out = {
      id: it.id, n: it.name, w: it.weapon, s: it.skinName, c: cat, r: rarity,
      p: Math.max(5, Math.round(r.p)), img: it.id + '.webp',
    };
    if (s) {
      if (typeof s.min_float === 'number') out.fmin = s.min_float;
      if (typeof s.max_float === 'number') out.fmax = s.max_float;
      if (s.stattrak) out.st = 1;
    }
    return out;
  });

  const priceById = new Map(items.map(i => [i.id, i.p]));

  const cases = d.cases.map(c => {
    onh: {
      // цену считаем позже
    }
    return {
      id: c.id, n: c.n, nru: c.nameRu, img: c.image.replace(/\.png$/, '.webp'), date: c.date,
      price: 0, keyPrice: 0,
      pool: c.pool.map(g => ({ r: g.rarity, w: g.weight, items: g.items.map(x => x.id) })),
    };
  });

  // фазы (Doppler и т.п.)
  const phasesById = new Map();
  d.cases.forEach(c => {
    c.pool.forEach(g => { g.items.forEach(x => { if (x.phases) phasesById.set(x.id, x.phases.filter(Boolean)); }); });
  });

  // баланс кейсов
  const rows = cases.map(c => {
    const all = [];
    c.pool.forEach(g => g.items.forEach(id => all.push({ id, r: g.r })));
    const pricesArr = all.map(x => ({ ...x, p: priceById.get(x.id) })).sort((a, b) => b.p - a.p);
    const top = pricesArr.slice(0, Math.max(1, Math.floor(pricesArr.length * 0.35)));
    const avgTop = top.reduce((s, x) => s + x.p, 0) / top.length;
    let ev = 0;
    c.pool.forEach(g => g.items.forEach(id => { ev += g.w * (1 / g.items.length) * priceById.get(id); }));
    return { c, avgTop, ev, max: pricesArr[0].p };
  });
  rows.forEach(r => { r.score = Math.log10(r.avgTop + 10) * 0.6 + Math.log10(r.ev + 10) * 0.4; });
  const sorted = rows.slice().sort((a, b) => a.score - b.score);
  const MIN = 45, MAX = 1100;
  sorted.forEach((r, i) => {
    const t = sorted.length > 1 ? i / (sorted.length - 1) : 0.5;
    const price = Math.round(MIN * Math.pow(MAX / MIN, t) / 5) * 5;
    r.c.price = price;
    r.c.keyPrice = Math.max(10, Math.round(price * 0.45 / 5) * 5);
  });

  const out = { version: 3, generated: new Date().toISOString(), wear: WEARS, rarity: RARITY, items, cases };
  fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(out));
  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'game.json'), JSON.stringify(out));

  console.log('предметов:', items.length, '| реальных цен:', real, '| оценок:', est);
  console.log('ножи:', knives, 'перчатки:', gloves);
  const pr = items.map(i => i.p).sort((a, b) => a - b);
  console.log('цены: min', pr[0], 'медиана', pr[Math.floor(pr.length / 2)], 'max', pr[pr.length - 1]);
  console.log('кейсов:', cases.length, '| цена от', Math.min(...cases.map(c => c.price)), 'до', Math.max(...cases.map(c => c.price)));
  console.log('размер:', (fs.statSync(path.join(ROOT, 'data', 'game.json')).size / 1024).toFixed(0), 'КБ');
})();
