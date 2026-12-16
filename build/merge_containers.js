/* =========================================================
   Единый каталог контейнеров CS2:
   сувенирные наборы, стикер-капсулы, капсулы автографов,
   граффити-боксы, наборы нашивок, значки, музыкальные боксы.
   Id приводим к нашим (cap-N / crate-N), картинки — в webp.
   ========================================================= */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'www', 'data');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

const game = JSON.parse(fs.readFileSync(path.join(DATA, 'game.json'), 'utf8'));
const stickers = JSON.parse(fs.readFileSync(path.join(DATA, 'stickers.json'), 'utf8'));
const misc = JSON.parse(fs.readFileSync(path.join(DATA, 'misc.json'), 'utf8'));
const music = JSON.parse(fs.readFileSync(path.join(DATA, 'music.json'), 'utf8'));
const oldCaps = JSON.parse(fs.readFileSync(path.join(DATA, 'capsules.json'), 'utf8'));

const RARITY_MAP = {
  rarity_common_weapon: 'consumer', rarity_uncommon_weapon: 'industrial',
  rarity_rare_weapon: 'milspec', rarity_mythical_weapon: 'restricted',
  rarity_legendary_weapon: 'classified', rarity_ancient_weapon: 'covert',
  rarity_ancient: 'extraordinary',
  rarity_common: 'consumer', rarity_uncommon: 'industrial', rarity_rare: 'milspec',
  rarity_mythical: 'restricted', rarity_legendary: 'classified',
};
/* стандартная лестница Valve */
const LADDER = {
  consumer: 0.7992, industrial: 0.1598, milspec: 0.032, restricted: 0.0064,
  classified: 0.0026, covert: 0.00064, extraordinary: 0.00026,
};

const ourSkin = new Map(game.items.map(s => [s.id, s]));
const ourSticker = new Set(stickers.map(s => s.id));
/* наклейки, которые есть только внутри капсул (автографы) */
for (const c of oldCaps) for (const it of (c.items || [])) ourSticker.add(it.id);
const ourGraffiti = new Set(misc.graffiti.map(s => s.id));
const ourPatch = new Set(misc.patches.map(s => s.id));
const ourPin = new Set(misc.pins.map(s => s.id));
const ourMusic = new Set(music.map(s => s.id));

const PRICE = new Map();
const NAME = new Map();
for (const it of game.items) { PRICE.set(it.id, it.p); NAME.set(it.id, it.w + (it.s ? ' | ' + it.s : '')); }
for (const s of stickers) { PRICE.set(s.id, s.p); NAME.set(s.id, s.n); }
for (const c of oldCaps) for (const it of (c.items || [])) if (!PRICE.has(it.id)) { PRICE.set(it.id, it.p); NAME.set(it.id, it.n); }
for (const k of ['graffiti', 'patches', 'charms', 'pins']) {
  for (const s of misc[k]) { PRICE.set(s.id, s.p); NAME.set(s.id, s.n); }
}
for (const s of music) { PRICE.set(s.id, s.p); NAME.set(s.id, s.n); }

function toOurs(apiId) {
  const id = String(apiId);
  if (id.startsWith('music_kit-')) {
    const k = id.replace(/^music_kit-/, 'music-');
    return ourMusic.has(k) ? k : null;
  }
  const bare = id.replace(/^[a-z_]+-/, '');
  if (id.startsWith('sticker-')) return ourSticker.has('stk-' + bare) ? 'stk-' + bare : null;
  if (id.startsWith('graffiti-')) { const k = 'grf-' + bare; return ourGraffiti.has(k) ? k : null; }
  if (id.startsWith('patch-')) { const k = 'ptc-' + bare; return ourPatch.has(k) ? k : null; }
  if (id.startsWith('collectible-')) { const k = 'pin-' + bare; return ourPin.has(k) ? k : null; }
  if (id.startsWith('skin-')) return ourSkin.has(id) ? id : null;
  return null;
}

/* ---------- русские названия контейнеров ---------- */
const EVENT_RU = {
  'DreamHack 2013': 'DreamHack 2013', 'EMS One 2014': 'EMS One 2014',
  'EMS Katowice 2014': 'EMS Katowice 2014', 'ESL One Cologne 2014': 'ESL One Cologne 2014',
  'ESL One Katowice 2015': 'ESL One Katowice 2015', 'ESL One Cologne 2015': 'ESL One Cologne 2015',
  'DreamHack Cluj-Napoca 2015': 'DreamHack Cluj-Napoca 2015',
  'MLG Columbus 2016': 'MLG Columbus 2016', 'Cologne 2016': 'Cologne 2016',
  'Atlanta 2017': 'Atlanta 2017', 'Krakow 2017': 'Kraków 2017', 'Boston 2018': 'Boston 2018',
  'London 2018': 'London 2018', 'Katowice 2019': 'Katowice 2019', 'Berlin 2019': 'Berlin 2019',
  'Rio 2022': 'Rio 2022', 'Paris 2023': 'Paris 2023', 'Copenhagen 2024': 'Copenhagen 2024',
  'Shanghai 2024': 'Shanghai 2024', 'Austin 2025': 'Austin 2025',
  'St. Petersburg 2021': 'Санкт-Петербург 2021', 'Stockholm 2021': 'Стокгольм 2021',
  'Antwerp 2022': 'Антверпен 2022',
};
const MAP_RU = {
  Dust2: 'Dust II', Dust: 'Dust II', Mirage: 'Mirage', Inferno: 'Inferno', Nuke: 'Nuke',
  Overpass: 'Overpass', Train: 'Train', Cobblestone: 'Cobblestone', Cache: 'Cache',
  Anubis: 'Anubis', Ancient: 'Ancient', Vertigo: 'Vertigo', Tuscan: 'Tuscan',
};

function ruName(en, type) {
  let s = String(en).replace(/\s+/g, ' ').trim();

  /* сувенирные наборы */
  let m = s.match(/^(.*?) (Souvenir Package|Souvenir Highlight Package)$/);
  if (m) {
    let head = m[1];
    let ev = '', map = head;
    for (const k of Object.keys(EVENT_RU).sort((a, b) => b.length - a.length)) {
      if (head.startsWith(k)) { ev = EVENT_RU[k]; map = head.slice(k.length).trim(); break; }
    }
    if (ev) return `Сувенирный набор «${MAP_RU[map] || map}» · ${ev}`;
    return `Сувенирный набор «${MAP_RU[map] || map}»`;
  }

  /* капсулы автографов */
  m = s.match(/^Autograph Capsule \| (.*)$/);
  if (m) {
    let tail = m[1];
    const parts = tail.split(' | ');
    const who = parts[0];
    const ev = parts.slice(1).join(' · ');
    const evRu = EVENT_RU[ev] || ev;
    return `Капсула автографов «${who}»${evRu ? ' · ' + evRu : ''}`;
  }
  m = s.match(/^(.*?) Autograph Capsule$/);
  if (m) {
    const parts = m[1].split(' ');
    return `Капсула автографов · ${parts.join(' ')}`;
  }

  /* стикер-капсулы */
  m = s.match(/^(.*?) Sticker Capsule$/);
  if (m) {
    const head = m[1];
    if (/^Sticker Capsule ?\d*$/.test(head)) return 'Стикер-капсула' + (head.match(/\d+/) ? ' ' + head.match(/\d+/)[0] : '');
    let ev = '';
    let rest = head;
    for (const k of Object.keys(EVENT_RU).sort((a, b) => b.length - a.length)) {
      const i = head.indexOf(k);
      if (i >= 0) { ev = EVENT_RU[k]; rest = (head.slice(0, i) + ' ' + head.slice(i + k.length)).trim(); break; }
    }
    if (ev) return `Стикер-капсула «${rest}» · ${ev}`;
    return `Стикер-капсула «${rest}»`;
  }

  /* граффити */
  m = s.match(/^(.*?) Graffiti Box$/);
  if (m) return `Граффити-бокс «${m[1]}»`;

  /* нашивки */
  m = s.match(/^(.*?) Patch (Collection|Pack)$/);
  if (m) return `Набор нашивок «${m[1]}»`;

  /* значки */
  m = s.match(/^(.*?) Collectible Pins Capsule$/);
  if (m) return `Набор значков «${m[1]}»`;

  /* музыкальные боксы */
  m = s.match(/^(StatTrak™ )?(.*?) Music Kit Box$/);
  if (m) return `${m[1] || ''}Музыкальный бокс «${m[2]}»`;

  return s;
}

const KIND = {
  'Souvenir': { kind: 'souvenir', label: 'Сувенирный набор', prefix: 'crate' },
  'Souvenir Highlight': { kind: 'souvenir', label: 'Сувенирный набор', prefix: 'crate' },
  'Sticker Capsule': { kind: 'sticker', label: 'Стикер-капсула', prefix: 'cap' },
  'Autograph Capsule': { kind: 'sticker', label: 'Капсула автографов', prefix: 'cap' },
  'Graffiti': { kind: 'graffiti', label: 'Граффити-бокс', prefix: 'crate' },
  'Patch Capsule': { kind: 'patch', label: 'Набор нашивок', prefix: 'crate' },
  'Pins': { kind: 'pin', label: 'Набор значков', prefix: 'crate' },
  'Music Kit Box': { kind: 'music', label: 'Музыкальный бокс', prefix: 'crate' },
};

function sanitize(s) { return String(s).replace(/[^a-zA-Z0-9_-]/g, '_'); }

async function dlImg(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 800) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 400) throw new Error('small');
      await sharp(buf).resize({ width: 320, height: 240, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 }).toFile(file);
      return true;
    } catch (e) { await new Promise(r => setTimeout(r, 400 * (a + 1))); }
  }
  console.log('  FAIL', url.slice(0, 90));
  return false;
}

/* цена набора = ожидаемая ценность дропа / 1.15.
   Так у всех наборов одинаковая окупаемость: дорогие коллекционные капсулы
   (Katowice 2014) стоят дорого, но и не печатают деньги. */
const CONTAINER_PAYOUT = 1.15;
function priceFromEv(ev) {
  return Math.max(10, Math.min(999999, Math.round((ev / CONTAINER_PAYOUT) / 5) * 5));
}

(async () => {
  const crates = await (await fetch(API + 'crates.json', { headers: UA })).json();
  const out = [];
  const stats = {};
  const dl = [];
  const usedIds = new Set();

  for (const c of crates) {
    const meta = KIND[c.type];
    if (!meta) continue;

    const groups = new Map();
    for (const s of (c.contains || [])) {
      const mine = toOurs(s.id);
      if (!mine) continue;
      const r = RARITY_MAP[(s.rarity && s.rarity.id) || ''] || 'milspec';
      if (!groups.has(r)) groups.set(r, new Set());
      groups.get(r).add(mine);
    }
    if (!groups.size) continue;
    let count = 0;
    for (const set of groups.values()) count += set.size;
    if (count < 2) continue;

    const present = [...groups.keys()].sort((a, b) => (LADDER[b] || 0) - (LADDER[a] || 0));
    /* Внутри набора редкость даёт лишь мягкий перевес: жёсткая лестница Valve
       для капсул из двух предметов давала 96% на самый дорогой и ломала EV. */
    const totalItems = [...groups.values()].reduce((s, set) => s + set.size, 0);
    const raw = present.map((r, i) => ({ r, w: groups.get(r).size * Math.pow(0.5, i) }));
    const rawSum = raw.reduce((s, x) => s + x.w, 0);
    const pool = raw.map(x => ({
      r: x.r, w: +(x.w / rawSum).toFixed(5), items: [...groups.get(x.r)],
    }));

    /* EV с подрезкой выбросов: одна наклейка за 2 млн не должна ломать капсулу */
    const allVals = pool.flatMap(g => g.items.map(id => PRICE.get(id) || 0)).filter(Boolean).sort((a, b) => a - b);
    const med = allVals.length ? allVals[(allVals.length / 2) | 0] : 0;
    const cap = med > 0 ? med * 14 : Infinity;
    let ev = 0;
    for (const g of pool) {
      const vals = g.items.map(id => Math.min(PRICE.get(id) || 0, cap)).filter(Boolean);
      if (!vals.length) continue;
      ev += g.w * (vals.reduce((a, b) => a + b, 0) / vals.length);
    }
    if (!ev) ev = 50;

    const suffix = String(c.id).replace(/^[a-z]+-/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
    const id = meta.prefix + '-' + suffix;
    if (usedIds.has(id)) continue;
    usedIds.add(id);

    out.push({
      id, n: ruName(c.name, c.type), en: c.name, kind: meta.kind, label: meta.label, type: c.type,
      date: c.first_sale_date || '', img: id + '.webp',
      p: priceFromEv(ev), ev: Math.round(ev), count, pool,
    });
    stats[meta.kind] = (stats[meta.kind] || 0) + 1;
    dl.push(() => dlImg(c.image, path.join(IMG, id + '.webp')));
  }

  /* капсулы, которых нет в API (или они собирались раньше) — добираем из старого файла */
  const haveNum = new Set(out.map(x => x.id));
  let legacy = 0;
  for (const c of oldCaps) {
    if (haveNum.has(c.id)) continue;
    const items = (c.items || []).filter(it => PRICE.has(it.id));
    if (items.length < 2) continue;
    /* равномерный пул по редкости наклейки */
    const groups = new Map();
    for (const it of items) {
      const r = it.p > 500000 ? 'covert' : it.p > 100000 ? 'classified' : it.p > 20000 ? 'restricted'
        : it.p > 4000 ? 'milspec' : it.p > 800 ? 'industrial' : 'consumer';
      if (!groups.has(r)) groups.set(r, new Set());
      groups.get(r).add(it.id);
    }
    const present = [...groups.keys()];
    const rawSum = present.reduce((s, r) => s + (LADDER[r] || 0.01), 0);
    const pool = present.map(r => ({ r, w: +((LADDER[r] || 0.01) / rawSum).toFixed(5), items: [...groups.get(r)] }));
    const ev = items.reduce((s, it) => s + it.p, 0) / items.length;
    out.push({
      id: c.id, n: c.n, en: c.n, kind: 'sticker', label: 'Стикер-капсула', type: 'Sticker Capsule',
      date: c.date || '', img: c.img, p: priceFromEv(ev), ev: Math.round(ev), count: items.length, pool,
    });
    haveNum.add(c.id);
    legacy++;
    stats.sticker = (stats.sticker || 0) + 1;
  }

  console.log('контейнеров:', out.length, JSON.stringify(stats), '| старых капсул добавлено:', legacy);
  for (const k of Object.keys(stats)) {
    const a = out.filter(x => x.kind === k).sort((x, y) => x.p - y.p);
    console.log(`  ${k}: ${a.length} шт · от «${a[0].n}» ${a[0].p} ₽ · до «${a[a.length - 1].n}» ${a[a.length - 1].p} ₽`);
  }

  const res = { ok: 0, fail: 0 };
  const queue = dl.slice();
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (queue.length) {
      const job = queue.shift();
      const r = await job();
      if (r) res.ok++; else res.fail++;
    }
  }));
  console.log('картинки:', res.ok, 'ок,', res.fail, 'провал');

  const cont = { version: 3, generated: new Date().toISOString(), items: out };
  fs.writeFileSync(path.join(DATA, 'containers.json'), JSON.stringify(cont), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data', 'containers.json'), JSON.stringify(cont), 'utf8');
  console.log('размер:', (fs.statSync(path.join(DATA, 'containers.json')).size / 1024).toFixed(0), 'КБ');
})();
