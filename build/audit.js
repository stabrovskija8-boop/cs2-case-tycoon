/* Аудит: кейсы API vs игра, наличие картинок, ключи, драгонлор */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
const IMG = path.join(ROOT, 'www', 'assets', 'img');

const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'game.json'), 'utf8'));
const have = new Set(game.cases.map(c => c.id));

(async () => {
  const crates = await (await fetch(API + 'crates.json')).json();
  const cases = crates.filter(c => c.type === 'Case');
  console.log('API Case:', cases.length, '| в игре:', game.cases.length);
  const miss = cases.filter(c => !have.has(c.id));
  console.log('Case нет в игре:', miss.length);
  miss.forEach(c => console.log('  ', c.id, '|', c.name, '|', c.first_sale_date || ''));

  // сколько всего скинов в API
  const skins = await (await fetch(API + 'skins.json')).json();
  console.log('\nskins.json:', skins.length);
  const dl = skins.filter(s => /Dragon Lore/i.test(s.name));
  console.log('Dragon Lore в API:', dl.length, dl.slice(0, 3).map(s => s.name + ' ' + s.id).join(' | '));

  // картинки: чего не хватает
  let missImg = 0, total = 0;
  const sample = [];
  const check = (file, list, field = 'img') => {
    let m = 0;
    for (const it of list) {
      if (!it[field]) continue;
      total++;
      if (!fs.existsSync(path.join(IMG, it[field]))) { m++; if (sample.length < 15) sample.push(file + ': ' + it[field]); }
    }
    missImg += m;
    console.log(file, 'нет картинок:', m, 'из', list.length);
  };
  check('game.items', game.items);
  check('game.cases', game.cases);
  for (const f of ['stickers', 'agents', 'music', 'misc']) {
    try {
      const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', f + '.json'), 'utf8'));
      check(f, Array.isArray(j) ? j : (j.items || []));
    } catch (e) { console.log(f, 'skip'); }
  }
  console.log('ВСЕГО нет картинок:', missImg, 'из', total);
  sample.forEach(s => console.log('  ', s));

  // ключи
  console.log('\nключи в данных:', game.cases.map(c => c.keyPrice).filter(x => x != null).length, 'из', game.cases.length);
})();
