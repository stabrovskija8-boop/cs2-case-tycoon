/* Собирает agents.json, music.json, capsules.json + скачивает картинки в WebP */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_OUT = path.join(ROOT, 'www', 'assets', 'img');
const TMP = path.join(ROOT, 'build', 'tmp_extra');
const MKT = path.join(process.env.TEMP, 'mkt.json');
const CRATES = path.join(process.env.TEMP, 'crates.json');

const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

fs.mkdirSync(IMG_OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const prices = new Map(JSON.parse(fs.readFileSync(MKT, 'utf8')));
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));

const RU_RARITY = {
  rarity_rare_character:       { ru: 'Отличившийся',  color: '#4b69ff', ord: 2 },
  rarity_ancient_character:    { ru: 'Мастер',        color: '#eb4b4b', ord: 4 },
  rarity_mythical_character:   { ru: 'Исключительный', color: '#8847ff', ord: 3 },
  rarity_legendary_character:  { ru: 'Превосходный',  color: '#d32ce6', ord: 5 },
};

async function dl(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 500) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 300) throw new Error('small');
      fs.writeFileSync(file, b);
      return true;
    } catch (e) {
      if (a === 2) return false;
      await new Promise(r => setTimeout(r, 500 * (a + 1)));
    }
  }
  return false;
}

/* PNG -> WebP; прозрачный фон, чтобы агенты и капсулы красиво лежали на тёмном */
async function toWebp(url, out, height) {
  if (fs.existsSync(out) && fs.statSync(out).size > 500) return true;
  const png = path.join(TMP, path.basename(out).replace(/\.webp$/, '.png'));
  if (!(await dl(url, png))) return false;
  try {
    await sharp(png).resize({ height, withoutEnlargement: true }).webp({ quality: 88 }).toFile(out);
    fs.unlinkSync(png);
    return true;
  } catch (e) {
    console.log('  sharp err', path.basename(out), e.message);
    return false;
  }
}

/* цена по market_hash_name, с несколькими запасными вариантами */
function findPrice(name, stat = false) {
  const variants = [name];
  if (stat && !/^StatTrak/.test(name)) variants.unshift('StatTrak™ ' + name);
  for (const v of variants) {
    if (prices.has(v)) return Math.round(prices.get(v));
  }
  return null;
}

function stripHtml(s) {
  return String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();
}

(async () => {
  /* ---------- АГЕНТЫ ---------- */
  console.log('Агенты...');
  const agentsRaw = await (await fetch(API + '/agents.json', { headers: UA })).json();
  const agents = [];
  let n = 0;
  for (const a of agentsRaw) {
    if (!a.image) continue;
    const mh = a.market_hash_name || a.name;
    const p = findPrice(mh);
    if (p == null) { continue; }                 // только те, что реально торгуются
    const rr = RU_RARITY[(a.rarity && a.rarity.id) || ''] || { ru: 'Агент', color: '#b0c3d9', ord: 1 };
    const id = 'agent-' + String(a.id).replace(/^agent-/, '');
    const img = id + '.webp';
    n++;
    if (!(await toWebp(a.image, path.join(IMG_OUT, img), 320))) continue;
    if (n % 10 === 0) console.log('  ', n);
    agents.push({
      id,
      n: a.name,
      img,
      p: p,
      team: (a.team && a.team.name) || '',
      teamRu: (a.team && a.team.id === 'terrorists') ? 'Террористы' : 'Спецназ',
      col: rr.color,
      rar: rr.ru,
      ord: rr.ord,
      coll: (a.collections && a.collections[0] && a.collections[0].name) || '',
      s: stripHtml(a.description).slice(0, 220),
    });
  }
  agents.sort((x, y) => y.p - x.p);
  fs.writeFileSync(path.join(ROOT, 'data', 'agents.json'), JSON.stringify(agents));
  console.log('агентов:', agents.length);

  /* ---------- МУЗЫКА (заглушка-картинка) ---------- */
  console.log('Музыка...');
  const musicRaw = await (await fetch(API + '/music_kits.json', { headers: UA })).json();
  const music = [];
  n = 0;
  for (const k of musicRaw) {
    if (!k.image) continue;
    const mh = k.market_hash_name || k.name;
    const p = findPrice(mh);
    if (p == null) continue;
    const id = 'music-' + String(k.id).replace(/^music_kit-/, '');
    const img = id + '.webp';
    n++;
    if (!(await toWebp(k.image, path.join(IMG_OUT, img), 200))) continue;
    if (n % 20 === 0) console.log('  ', n);
    const stat = /^StatTrak/.test(k.name);
    music.push({
      id,
      n: k.name,
      img,
      p,
      st: stat,
      s: stripHtml(k.description).slice(0, 180),
    });
  }
  music.sort((x, y) => y.p - x.p);
  fs.writeFileSync(path.join(ROOT, 'data', 'music.json'), JSON.stringify(music));
  console.log('музыки:', music.length);

  /* ---------- КАПСУЛЫ С НАКЛЕЙКАМИ ---------- */
  console.log('Капсулы...');
  const cratesRaw = JSON.parse(fs.readFileSync(CRATES, 'utf8'));
  const crates = Array.isArray(cratesRaw) ? cratesRaw : cratesRaw.crates;

  // все наклейки, что встречаются в капсулах и имеют цену
  const stkApi = await (await fetch(API + '/stickers.json', { headers: UA })).json();
  const stkById = new Map();
  stkApi.forEach(s => stkById.set(s.name, s));

  const capsules = [];
  let totalStk = 0;
  for (const c of crates) {
    if (c.type !== 'Sticker Capsule') continue;
    const list = (c.contains || []);
    if (!list.length) continue;

    const items = [];
    for (const s of list) {
      const api = stkById.get(s.name);
      const img0 = (api && api.image) || s.image;
      if (!img0) continue;
      const nm = 'Sticker | ' + s.name;
      const p = prices.has(nm) ? Math.round(prices.get(nm))
        : (prices.has(s.name) ? Math.round(prices.get(s.name)) : null);
      if (p == null) continue;
      const sid = 'stk-' + String(s.id).replace(/^sticker-/, '');
      items.push({
        id: sid,
        n: nm,
        img: sid + '.webp',
        urlimg: img0,
        p,
        eff: (api && api.effect) || '',
        col: (api && api.rarity && api.rarity.color) || (s.rarity && s.rarity.color) || '#b0c3d9',
        tour: (api && api.tournament && api.tournament.name) || '',
      });
    }
    if (!items.length) continue;

    const capPrice = prices.get(c.name);
    const avg = items.reduce((a, b) => a + b.p, 0) / items.length;
    if (!capPrice && avg < 8) continue;

    const id = 'cap-' + String(c.id).replace(/^crate-/, '');
    const img = id + '.webp';
    if (!(await toWebp(c.image, path.join(IMG_OUT, img), 190))) continue;

    // картинки наклеек внутри капсулы
    for (const it of items) {
      await toWebp(it.urlimg, path.join(IMG_OUT, it.img), 128);
      delete it.urlimg;
    }
    totalStk += items.length;
    capsules.push({
      id,
      n: c.name,
      img,
      p: Math.max(5, Math.round(capPrice || (avg * 0.55))),
      date: c.first_sale_date || '',
      items,
    });
    console.log('  ', c.name, '→', items.length, 'наклеек');
  }
  // самые дешёвые капсулы первыми, как в CS2
  capsules.sort((a, b) => a.p - b.p);
  fs.writeFileSync(path.join(ROOT, 'data', 'capsules.json'), JSON.stringify(capsules));
  console.log('капсул:', capsules.length, 'наклеек внутри:', totalStk);

  // итоговая сводка
  const allStkIds = new Set();
  capsules.forEach(c => c.items.forEach(i => allStkIds.add(i.id)));
  console.log('уникальных наклеек в капсулах:', allStkIds.size);
  const missing = [...allStkIds].filter(id => !fs.existsSync(path.join(IMG_OUT, id + '.webp')));
  console.log('без картинок:', missing.length);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
