/* Разведка: что есть в CS2-API против того, что уже в игре */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'game.json'), 'utf8'));
const have = new Set(game.cases.map(c => c.id));
const names = new Set(game.cases.map(c => c.nru));

const dl = game.items.find(i => /Dragon Lore/i.test(i.n));
console.log('Dragon Lore в игре:', dl ? JSON.stringify(dl) : 'НЕТ');

(async () => {
  for (const f of ['crates.json', 'collectibles.json', 'agents.json', 'stickers.json', 'music_kits.json', 'keychains.json', 'patches.json', 'graffiti.json']) {
    try {
      const r = await fetch(API + f);
      if (!r.ok) { console.log(f, 'HTTP', r.status); continue; }
      const j = await r.json();
      console.log('\n===', f, ':', j.length);
      // типы
      const types = {};
      for (const x of j) types[x.type || '-'] = (types[x.type || '-'] || 0) + 1;
      console.log('типы:', JSON.stringify(types));
      if (f === 'crates.json') {
        const missing = j.filter(c => !have.has(c.id));
        console.log('кейсов в API:', j.length, '| нет в игре:', missing.length);
        missing.slice(0, 40).forEach(c => console.log('  MISSING', c.id, c.name, c.type));
        const extra = game.cases.filter(c => !j.find(x => x.id === c.id));
        console.log('в игре, но нет в API:', extra.map(c => c.id + ' ' + c.nru).join(', ') || 'нет');
      }
    } catch (e) { console.log(f, 'ERR', e.message); }
  }
})();
