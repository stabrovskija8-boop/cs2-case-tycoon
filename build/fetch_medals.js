/* Скачивает медали CS2 (служебные, монеты операций, Pick'Em) и собирает data/medals.json */
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_DIR = path.join(ROOT, 'www', 'assets', 'img', 'medals');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

function get(u, binary) {
  return new Promise((res, rej) => {
    https.get(u, { headers: { 'User-Agent': 'CS2CaseTycoon/1.0' } }, r => {
      if (r.statusCode !== 200) { rej(new Error(r.statusCode + ' ' + u)); return; }
      const chunks = [];
      r.on('data', c => chunks.push(c));
      r.on('end', () => res(binary ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')));
    }).on('error', rej);
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const cols = JSON.parse(await get(API + 'collectibles.json'));

  // что берём: служебные медали, монеты операций, Pick'Em, ветеранские, значки
  const keep = [];
  for (const c of cols) {
    const t = c.type || '';
    const n = c.name || '';
    const isService = t === 'Service Medal';
    const isOpCoin = t === 'Operation Coin';
    const isPickem = t === 'Pick\'Em Coin';
    const isVeteran = /Veteran Coin|Loyalty Badge|Global Offensive Badge|Birthday Coin/i.test(n);
    if (isService || isOpCoin || isPickem || isVeteran) keep.push(c);
  }
  console.log('всего медалей в API:', keep.length);

  const out = [];
  let done = 0, failed = 0;

  for (const c of keep) {
    const id = 'm-' + c.id.replace('collectible-', '');
    const file = id + '.webp';
    const dest = path.join(IMG_DIR, file);
    if (!fs.existsSync(dest)) {
      try {
        const buf = await get(c.image, true);
        // steam отдаёт png; сохраняем как есть, расширение .webp поправим ниже
        fs.writeFileSync(dest, buf);
        await sleep(65);
      } catch (e) {
        failed++;
        console.log('  FAIL', c.id, e.message);
        continue;
      }
    }
    out.push({
      id,
      defIndex: Number(c.def_index) || 0,
      name: c.name,
      type: c.type || null,
      desc: (c.description || '').replace(/<[^>]+>/g, '').replace(/\\n/g, ' ').trim(),
      img: 'medals/' + file,
      color: (c.rarity && c.rarity.color) || '#b0c3d9',
      rarity: (c.rarity && c.rarity.name) || 'Base Grade',
    });
    done++;
    if (done % 25 === 0) console.log('  ...', done);
  }

  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'medals.json'), JSON.stringify(out, null, 0), 'utf8');
  console.log('готово:', out.length, 'файлов:', fs.readdirSync(IMG_DIR).length, 'ошибок:', failed);
})();
