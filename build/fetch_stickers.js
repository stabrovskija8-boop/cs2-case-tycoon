/* Скачивает наклейки CS2 (популярные, с реальными ценами) + картинки в WebP */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_OUT = path.join(ROOT, 'www', 'assets', 'img');
const TMP = path.join(ROOT, 'build', 'tmp_stickers');
const MKT = path.join(process.env.LOCALAPPDATA, 'Temp', 'mkt.json');
const OUT = path.join(ROOT, 'data', 'stickers.json');

fs.mkdirSync(IMG_OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(path.dirname(OUT), { recursive: true });

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const LIMIT = 320; // сколько наклеек оставляем в игре

// нормализуем имя как в market.csgo.com
function mktName(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}

async function dl(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 500) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 300) throw new Error('small');
      fs.writeFileSync(file, b);
      return true;
    } catch (e) {
      if (a === 2) return false;
      await new Promise(r => setTimeout(r, 600 * (a + 1)));
    }
  }
  return false;
}

function stripHtml(s) {
  return String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

(async () => {
  console.log('Цены:', MKT);
  const prices = new Map(JSON.parse(fs.readFileSync(MKT, 'utf8')));
  console.log('цен в базе:', prices.size);

  console.log('Скачиваю stickers.json...');
  const r = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/stickers.json', {
    headers: UA, signal: AbortSignal.timeout(90000),
  });
  const all = await r.json();
  console.log('всего наклеек в API:', all.length);

  // только те, у кого есть реальная цена на рынке
  const withPrice = [];
  for (const s of all) {
    if (!s.image) continue;
    if (/^Sticker Capsule/.test(s.name)) continue;
    const nm = mktName(s.name);
    let p = prices.get(nm);
    if (p == null) {
      // попробуем вариант с "Sticker | "
      p = prices.get(nm.replace(/^Sticker \| /, 'Sticker | '));
    }
    if (p == null || p < 3) continue;
    withPrice.push({ s, p, nm });
  }
  console.log('с ценой:', withPrice.length);

  // сортируем: сначала самые «играбельные» — не слишком дорогие, но заметные
  // берём логарифмически по цене, чтобы были и дешёвые, и легендарные
  withPrice.sort((a, b) => a.p - b.p);

  const picked = [];
  const seenNames = new Set();
  // равномерно по логарифму цены
  const step = withPrice.length / LIMIT;
  for (let i = 0; i < LIMIT; i++) {
    const idx = Math.min(withPrice.length - 1, Math.floor(i * step));
    const c = withPrice[idx];
    if (seenNames.has(c.nm)) continue;
    seenNames.add(c.nm);
    picked.push(c);
  }
  // добираем самые дорогие (легендарные) в конец
  const top = withPrice.slice(-40).reverse();
  for (const c of top) {
    if (picked.length >= LIMIT + 40) break;
    if (seenNames.has(c.nm)) continue;
    seenNames.add(c.nm);
    picked.push(c);
  }
  console.log('отобрано:', picked.length);

  // категории наклеек
  const TYPE_RU = {
    'Paper': 'Бумажная', 'Glitter': 'Блёстки', 'Holo': 'Голографическая',
    'Foil': 'Фольга', 'Gold': 'Золотая', 'Lenticular': 'Лентикулярная',
    'Event': 'Событие', 'Other': 'Другая',
  };

  const out = [];
  let n = 0;
  for (const { s, p } of picked) {
    n++;
    const id = 'stk-' + String(s.id).replace(/^sticker-/, '');
    const imgName = id + '.webp';
    const pngTmp = path.join(TMP, id + '.png');
    const webpOut = path.join(IMG_OUT, imgName);

    if (!fs.existsSync(webpOut)) {
      const ok = await dl(s.image, pngTmp);
      if (!ok) { console.log('skip img', s.name); continue; }
      try {
        const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));
        await sharp(pngTmp).resize({ height: 128, withoutEnlargement: true }).webp({ quality: 88 }).toFile(webpOut);
        fs.unlinkSync(pngTmp);
      } catch (e) {
        console.log('sharp err', s.name, e.message);
        continue;
      }
    }
    if (n % 40 === 0) console.log('  обработано', n);

    const rarityColor = (s.rarity && s.rarity.color) || '#b0c3d9';
    const typeRu = TYPE_RU[s.type] || (s.type || 'Наклейка');
    const tournament = s.tournament && s.tournament.name ? s.tournament.name : '';

    out.push({
      id,
      n: s.name,
      s: stripHtml(s.description).slice(0, 200),
      img: imgName,
      p: Math.max(3, Math.round(p)),
      t: s.type || 'Other',
      tru: typeRu,
      col: rarityColor,
      tour: tournament,
      eff: s.effect || '',
    });
  }

  out.sort((a, b) => b.p - a.p);
  fs.writeFileSync(OUT, JSON.stringify(out, null, 0));
  console.log('ГОТОВО:', out.length, 'наклеек ->', OUT);
  const min = out[out.length - 1].p, max = out[0].p;
  console.log('цены:', min, '...', max);
})();
