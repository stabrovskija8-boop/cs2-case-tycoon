/* =========================================================
   Собирает ВСЕ контейнеры CS2, которые реально существуют:
   сувенирные наборы, стикер-капсулы, капсулы автографов,
   граффити-боксы, наборы нашивок, значки и музыкальные боксы.
   Использует уже скачанные локальные коллекции, чтобы
   картинки не пришлось тянуть второй раз.
   ========================================================= */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'www', 'data');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

const game = JSON.parse(fs.readFileSync(path.join(DATA, 'game.json'), 'utf8'));
const stickers = JSON.parse(fs.readFileSync(path.join(DATA, 'stickers.json'), 'utf8'));
const misc = JSON.parse(fs.readFileSync(path.join(DATA, 'misc.json'), 'utf8'));
const agents = JSON.parse(fs.readFileSync(path.join(DATA, 'agents.json'), 'utf8'));
const music = JSON.parse(fs.readFileSync(path.join(DATA, 'music.json'), 'utf8'));

const RARITY_MAP = {
  rarity_common_weapon: 'consumer', rarity_uncommon_weapon: 'industrial',
  rarity_rare_weapon: 'milspec', rarity_mythical_weapon: 'restricted',
  rarity_legendary_weapon: 'classified', rarity_ancient_weapon: 'covert',
  rarity_ancient: 'extraordinary',
  rarity_common: 'consumer', rarity_uncommon: 'industrial', rarity_rare: 'milspec',
  rarity_mythical: 'restricted', rarity_legendary: 'classified',
};

/* id из API -> наш id */
const ourSticker = new Set(stickers.map(s => s.id));
const ourGraffiti = new Set(misc.graffiti.map(s => s.id));
const ourPatch = new Set(misc.patches.map(s => s.id));
const ourPin = new Set(misc.pins.map(s => s.id));
const ourMusic = new Set(music.map(s => s.id));
const ourSkin = new Set(game.items.map(s => s.id));

function toOurs(apiId) {
  const id = String(apiId);
  const bare = id.replace(/^[a-z_]+-/, '');
  if (id.startsWith('sticker-')) return ourSticker.has('stk-' + bare) ? 'stk-' + bare : null;
  if (id.startsWith('graffiti-')) {
    const k = 'grf-' + bare;
    return ourGraffiti.has(k) ? k : null;
  }
  if (id.startsWith('patch-')) { const k = 'ptc-' + bare; return ourPatch.has(k) ? k : null; }
  if (id.startsWith('collectible-')) { const k = 'pin-' + bare; return ourPin.has(k) ? k : null; }
  if (id.startsWith('music_kit-')) {
    const k = id.replace(/^music_kit-/, 'mus-');
    if (ourMusic.has(k)) return k;
    const k2 = 'mus-' + bare;
    return ourMusic.has(k2) ? k2 : null;
  }
  if (id.startsWith('skin-')) return ourSkin.has(id) ? id : null;
  return null;
}

(async () => {
  const crates = await (await fetch(API + 'crates.json', { headers: UA })).json();

  const KIND = {
    'Souvenir': { kind: 'souvenir', group: 'skin', label: 'Сувенирный набор' },
    'Souvenir Highlight': { kind: 'souvenir', group: 'skin', label: 'Сувенирный набор' },
    'Sticker Capsule': { kind: 'sticker', group: 'sticker', label: 'Стикер-капсула' },
    'Autograph Capsule': { kind: 'sticker', group: 'sticker', label: 'Капсула автографов' },
    'Graffiti': { kind: 'graffiti', group: 'graffiti', label: 'Граффити-бокс' },
    'Patch Capsule': { kind: 'patch', group: 'patch', label: 'Набор нашивок' },
    'Pins': { kind: 'pin', group: 'pin', label: 'Набор значков' },
    'Music Kit Box': { kind: 'music', group: 'music', label: 'Музыкальный бокс' },
  };

  const out = [];
  const stats = {};
  for (const c of crates) {
    const meta = KIND[c.type];
    if (!meta) continue;
    const pool = new Map(); // наш id -> редкость
    for (const s of (c.contains || [])) {
      const mine = toOurs(s.id);
      if (!mine) continue;
      const rar = RARITY_MAP[(s.rarity && s.rarity.id) || ''] || 'milspec';
      if (!pool.has(mine)) pool.set(mine, rar);
    }
    if (pool.size < 2) continue;
    const groups = {};
    for (const [id, r] of pool) (groups[r] = groups[r] || []).push(id);

    const id = c.id.replace(/[^a-zA-Z0-9_-]/g, '_');
    out.push({
      id,
      n: c.name,
      kind: meta.kind,
      group: meta.group,
      type: c.type,
      label: meta.label,
      date: c.first_sale_date || '',
      img: id + '.webp',
      pool: Object.entries(groups).map(([r, items]) => ({ r, items })),
      count: pool.size,
    });
    stats[meta.kind] = (stats[meta.kind] || 0) + 1;
  }

  console.log('контейнеров:', out.length, JSON.stringify(stats));
  // примеры
  for (const k of Object.keys(stats)) {
    const e = out.find(x => x.kind === k);
    console.log(' ', k, '|', e.n, '| предметов:', e.count, '| групп:', e.pool.length);
  }

  const cont = {
    version: 2,
    generated: new Date().toISOString(),
    items: out,
  };
  fs.writeFileSync(path.join(DATA, 'containers.json'), JSON.stringify(cont), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data', 'containers.json'), JSON.stringify(cont), 'utf8');
  console.log('размер:', (fs.statSync(path.join(DATA, 'containers.json')).size / 1024).toFixed(0), 'КБ');
})();
