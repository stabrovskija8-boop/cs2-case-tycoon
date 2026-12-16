/* Добавляет M4A4 | Howl (контрабанда) в game.json + картинку */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'www', 'data', 'game.json');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const TMP = path.join(__dirname, 'tmp_extra');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins_not_grouped.json';
const UA = { 'User-Agent': 'Mozilla/5.0' };

fs.mkdirSync(TMP, { recursive: true });
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));

const ID = 'skin-howl';
const IMG_NAME = ID + '.webp';

async function dl(url, file) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}

(async () => {
  const game = JSON.parse(fs.readFileSync(GAME, 'utf8'));

  // редкость «Контрабанда»
  game.rarity = game.rarity || {};
  game.rarity.contraband = { ru: 'Контрабанда', color: '#e4ae39', ord: 7 };

  if (!game.items.some(i => i.id === ID)) {
    const all = await (await fetch(API, { headers: UA })).json();
    const base = all.find(x => x.name === 'M4A4 | Howl (Factory New)');
    if (!base) throw new Error('Howl не найден в API');

    if (!fs.existsSync(path.join(IMG, IMG_NAME))) {
      const png = path.join(TMP, ID + '.png');
      await dl(base.image, png);
      await sharp(png).resize({ height: 320, withoutEnlargement: true })
        .webp({ quality: 92 }).toFile(path.join(IMG, IMG_NAME));
    }

    game.items.push({
      id: ID,
      n: 'M4A4 | Howl',
      w: 'M4A4',
      s: 'Howl',
      c: 'weapon',
      r: 'contraband',
      p: 536999,
      img: IMG_NAME,
      fmin: 0,
      fmax: 0.4,
      st: 1,
    });
  }

  fs.writeFileSync(GAME, JSON.stringify(game));
  console.log('предметов:', game.items.length, '| контрабанда:', !!game.rarity.contraband);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
