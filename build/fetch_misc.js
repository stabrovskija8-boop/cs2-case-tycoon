/* Скачивает граффити, нашивки, брелоки и значки с реальными ценами и картинками */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_OUT = path.join(ROOT, 'www', 'assets', 'img');
const TMP = path.join(ROOT, 'build', 'tmp_misc');
const MKT = path.join(process.env.TEMP, 'mkt.json');

const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

fs.mkdirSync(IMG_OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const prices = new Map(JSON.parse(fs.readFileSync(MKT, 'utf8')));
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));

const RARITY = {
  rarity_common: { ru: 'Обычное', ord: 0 },
  rarity_uncommon: { ru: 'Необычное', ord: 1 },
  rarity_rare: { ru: 'Редкое', ord: 2 },
  rarity_mythical: { ru: 'Примечательное', ord: 3 },
  rarity_legendary: { ru: 'Экзотическое', ord: 4 },
  rarity_ancient: { ru: 'Исключительное', ord: 5 },
};

const KIND_RU = {
  graffiti: 'Граффити', patch: 'Нашивка', charm: 'Брелок', pin: 'Значок',
};

async function dl(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 400) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 200) throw new Error('small');
      fs.writeFileSync(file, b);
      return true;
    } catch (e) {
      if (a === 2) return false;
      await new Promise(r => setTimeout(r, 400 * (a + 1)));
    }
  }
  return false;
}

async function webp(url, out, size) {
  if (fs.existsSync(out) && fs.statSync(out).size > 300) return true;
  const png = path.join(TMP, path.basename(out).replace(/\.webp$/, '.png'));
  if (!(await dl(url, png))) return false;
  try {
    await sharp(png).resize({ width: size, height: size, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86, effort: 4 }).toFile(out);
    try { fs.unlinkSync(png); } catch (e) {}
    return true;
  } catch (e) {
    console.log('  sharp err', path.basename(out), e.message);
    return false;
  }
}

const stripHtml = s => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, ' ')
  .replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim();

function idOf(x, prefix) {
  const raw = String(x.id).replace(/^[a-z]+-/, '').replace(/[^a-zA-Z0-9_-]/g, '_');
  return prefix + '-' + raw;
}

/* русские описания для новых категорий */
const DESC_RU = {
  graffiti: () => 'Закрытое граффити: после вскрытия даёт 50 зарядов для нанесения рисунка на мир. Чисто косметика — на стрельбу не влияет.',
  patch: () => 'Нашивка для агента: клеится на любого агента из инвентаря. Снять можно, но обратно в инвентарь она не вернётся.',
  charm: () => 'Брелок для оружия: цепляется на любой скин и снимается специальным отсоединителем — брелок вернётся в инвентарь.',
  pin: () => 'Коллекционный значок CS2 — украшение профиля, в матчах не используется.',
};

async function collect(file, prefix, kind, opts) {
  const arr = await fetch(API + '/' + file, { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const out = [];
  let n = 0;
  for (const x of arr) {
    if (opts.filter && !opts.filter(x)) continue;
    const mh = x.market_hash_name;
    if (!mh || !prices.has(mh) || !x.image) continue;
    const id = idOf(x, prefix);
    const img = id + '.webp';
    n++;
    if (!(await webp(x.image, path.join(IMG_OUT, img), opts.size))) continue;
    const rr = RARITY[(x.rarity && x.rarity.id) || ''] || RARITY.rarity_common;
    const nm = opts.rename ? opts.rename(x.name) : x.name;
    out.push({
      id, n: nm, img, p: Math.max(5, Math.round(prices.get(mh))),
      kind, col: (x.rarity && x.rarity.color) || '#b0c3d9',
      rar: rr.ru, ord: rr.ord,
      s: DESC_RU[kind] ? DESC_RU[kind](x) : stripHtml(x.description).slice(0, 180),
    });
    if (n % 25 === 0) console.log('  ', kind, n);
  }
  out.sort((a, b) => b.p - a.p);
  console.log(kind + ':', out.length);
  return out;
}

(async () => {
  const graffiti = await collect('graffiti.json', 'grf', 'graffiti', {
    size: 128,
    rename: n => n.replace(/^Sealed Graffiti \|\s*/, 'Закрытое граффити | '),
  });
  const patches = await collect('patches.json', 'ptc', 'patch', {
    size: 128,
    rename: n => n.replace(/^Patch \|\s*/, 'Нашивка | '),
  });
  const charms = await collect('keychains.json', 'chm', 'charm', {
    size: 128,
    rename: n => n.replace(/^Charm \|\s*/, 'Брелок | '),
  });
  const pins = await collect('collectibles.json', 'pin', 'pin', {
    size: 128,
    filter: x => /pin/i.test(x.type || '') || /Pin|Coin|Badge/i.test(x.name || ''),
    rename: n => n,
  });

  const data = { graffiti, patches, charms, pins };
  const json = JSON.stringify(data);
  fs.writeFileSync(path.join(ROOT, 'data', 'misc.json'), json);
  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'misc.json'), json);
  console.log('итого:', Object.entries(data).map(([k, v]) => k + '=' + v.length).join(', '),
    '| размер:', (json.length / 1024).toFixed(0), 'КБ');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
