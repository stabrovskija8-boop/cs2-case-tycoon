/* =========================================================
   Добавляет ВСЁ: 763 недостающих скина + все контейнеры CS2
   (souvenir-пакеты, стикер-капсулы, автографы, граффити,
   значки, музыкальные боксы, капсулы нашивок).
   Картинки качаются и жмутся в webp 320x240.
   ========================================================= */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const DATA = path.join(ROOT, 'www', 'data');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

const WEARS = [
  { code: 'FN', en: 'Factory New', mult: 1.00 },
  { code: 'MW', en: 'Minimal Wear', mult: 0.72 },
  { code: 'FT', en: 'Field-Tested', mult: 0.48 },
  { code: 'WW', en: 'Well-Worn', mult: 0.34 },
  { code: 'BS', en: 'Battle-Scarred', mult: 0.23 },
];
const FALLBACK = { consumer: 12, industrial: 28, milspec: 65, restricted: 240, classified: 1000, covert: 4800, extraordinary: 22000 };

const RARITY_MAP = {
  rarity_common_weapon: 'consumer',
  rarity_uncommon_weapon: 'industrial',
  rarity_rare_weapon: 'milspec',
  rarity_mythical_weapon: 'restricted',
  rarity_legendary_weapon: 'classified',
  rarity_ancient_weapon: 'covert',
  rarity_ancient: 'extraordinary',
  rarity_common: 'consumer',
  rarity_uncommon: 'industrial',
  rarity_rare: 'milspec',
  rarity_mythical: 'restricted',
  rarity_legendary: 'classified',
};

function sanitize(s) { return s.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_'); }

let prices = new Map();
try { prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8'))); }
catch (e) { console.log('нет mkt.json — цены по редкости'); }

function priceOf(fullName, cat) {
  const base = (cat === 'knife' || cat === 'gloves') ? '★ ' + fullName : fullName;
  for (const w of WEARS) {
    const v = prices.get(base + ' (' + w.en + ')');
    if (v) return Math.round(v / w.mult * (w.code === 'FN' ? 1 : w.mult));
  }
  const v = prices.get(base);
  return v || 0;
}

async function dlImg(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 800) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 400) throw new Error('small');
      await sharp(buf).resize({ width: 320, height: 240, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 }).toFile(file);
      return true;
    } catch (e) { await new Promise(r => setTimeout(r, 400 * (a + 1))); }
  }
  return false;
}

async function pool(items, n) {
  const queue = items.slice();
  let ok = 0, fail = 0, done = 0;
  async function worker() {
    while (queue.length) {
      const j = queue.shift();
      const r = await j();
      if (r) ok++; else fail++;
      done++;
      if (done % 100 === 0) console.log('   ', done, '/', items.length);
    }
  }
  await Promise.all(Array.from({ length: n }, worker));
  return { ok, fail };
}

(async () => {
  console.log('качаю каталоги...');
  const [skins, crates] = await Promise.all([
    fetch(API + 'skins.json', { headers: UA }).then(r => r.json()),
    fetch(API + 'crates.json', { headers: UA }).then(r => r.json()),
  ]);
  const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'game.json'), 'utf8'));
  const skinById = new Map(skins.map(s => [s.id, s]));
  const haveItem = new Set(game.items.map(i => i.id));

  /* ---------- 1. недостающие скины ---------- */
  const newItems = [];
  const dlQueue = [];
  for (const s of skins) {
    const id = sanitize(s.id);
    if (haveItem.has(id)) continue;
    const name = s.name.replace(/^★\s*/, '');
    const weapon = name.includes('|') ? name.split('|')[0].trim() : name;
    const skinName = name.includes('|') ? name.split('|').slice(1).join('|').trim() : '';
    const catId = s.category ? s.category.id : '';
    let cat = 'weapon';
    if (catId.includes('melee')) cat = 'knife';
    else if (catId.includes('gloves') || /gloves|wraps/i.test(weapon)) cat = 'gloves';
    else if (catId.includes('equipment')) cat = 'equipment';
    if (/^(Zeus x27|Knife)$/.test(weapon)) continue;

    const rarity = (cat === 'knife' || cat === 'gloves') ? 'extraordinary'
      : (RARITY_MAP[s.rarity && s.rarity.id] || 'milspec');
    let p = priceOf(name, cat);
    if (!p) p = FALLBACK[rarity] || 100;
    const it = {
      id, n: name, w: weapon, s: skinName, c: cat, r: rarity,
      p: Math.max(5, Math.round(p)), img: id + '.webp',
    };
    if (typeof s.min_float === 'number') it.fmin = s.min_float;
    if (typeof s.max_float === 'number') it.fmax = s.max_float;
    if (s.stattrak) it.st = 1;
    newItems.push(it);
    dlQueue.push(() => dlImg(s.image, path.join(IMG, id + '.webp')));
  }
  console.log('\nновых скинов:', newItems.length);

  /* ---------- 2. контейнеры ---------- */
  const TYPES = {
    'Case': 'case',
    'Souvenir': 'souvenir',
    'Sticker Capsule': 'sticker',
    'Autograph Capsule': 'autograph',
    'Graffiti': 'graffiti',
    'Pins': 'pin',
    'Music Kit Box': 'musicbox',
    'Patch Capsule': 'patch',
    'Souvenir Highlight': 'highlight',
  };
  const containers = [];
  for (const c of crates) {
    const kind = TYPES[c.type];
    if (!kind) continue;
    if (kind === 'case') continue; // кейсы уже в game.json
    const src = [...(c.contains || [])];
    if (src.length < 2) continue;
    const groups = {};
    for (const s of src) {
      const rar = RARITY_MAP[(s.rarity && s.rarity.id) || ''] || 'milspec';
      (groups[rar] = groups[rar] || []).push(sanitize(s.id));
    }
    const id = sanitize(c.id);
    containers.push({
      id,
      n: c.name,
      kind,
      type: c.type,
      date: c.first_sale_date || '',
      img: id + '.webp',
      pool: Object.entries(groups).map(([r, ids]) => ({ r, items: ids })),
    });
    dlQueue.push(() => dlImg(c.image, path.join(IMG, id + '.webp')));
  }
  console.log('контейнеров (кроме кейсов):', containers.length);

  /* ---------- 3. качаем картинки ---------- */
  console.log('\nкачаю картинки:', dlQueue.length);
  const res = await pool(dlQueue, 12);
  console.log('картинки: ок', res.ok, '| провал', res.fail);

  /* ---------- 4. цены контейнеров ---------- */
  const priceById = new Map([...game.items, ...newItems].map(i => [i.id, i.p]));
  const named = new Map([...game.items, ...newItems].map(i => [i.id, i.n]));
  for (const k of containers) {
    let ev = 0, cnt = 0;
    for (const g of k.pool) {
      const ids = g.items.filter(id => priceById.has(id));
      if (!ids.length) continue;
      cnt += ids.length;
      const sum = ids.reduce((s, id) => s + priceById.get(id), 0) / ids.length;
      // Внутри группы — равномерно, группы — по «ступеням»
      ev += sum / k.pool.length;
    }
    k.ev = Math.round(ev);
    k.count = cnt;
    k.price = Math.max(8, Math.round(Math.pow(ev, 0.72) * 3.2));
  }
  // пустые пулы чистим
  for (const k of containers) {
    k.pool = k.pool.map(g => ({ ...g, items: g.items.filter(id => priceById.has(id)) })).filter(g => g.items.length);
  }
  const okCont = containers.filter(k => k.pool.length && k.count >= 2);
  console.log('готовых контейнеров:', okCont.length);

  /* ---------- 5. сохраняем ---------- */
  game.items = [...game.items, ...newItems];
  game.version = 4;
  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'game.json'), JSON.stringify(game));
  fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(game));

  const cont = {
    version: 1,
    generated: new Date().toISOString(),
    kinds: {
      case: 'Кейс', souvenir: 'Сувенирный набор', sticker: 'Стикер-капсула',
      autograph: 'Капсула с автографами', graffiti: 'Граффити-набор',
      pin: 'Набор значков', musicbox: 'Коробка с музыкой', patch: 'Капсула нашивок',
      highlight: 'Сувенирный хайлайт',
    },
    items: okCont,
  };
  fs.writeFileSync(path.join(DATA, 'containers.json'), JSON.stringify(cont), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data', 'containers.json'), JSON.stringify(cont), 'utf8');

  console.log('\nИТОГО предметов:', game.items.length, '| контейнеров:', okCont.length);
  const kinds = {};
  for (const k of okCont) kinds[k.kind] = (kinds[k.kind] || 0) + 1;
  console.log('по видам:', JSON.stringify(kinds));
  console.log('размер game.json:', (fs.statSync(path.join(ROOT, 'www', 'data', 'game.json')).size / 1024).toFixed(0), 'КБ');
  console.log('размер containers.json:', (fs.statSync(path.join(DATA, 'containers.json')).size / 1024).toFixed(0), 'КБ');
})();
