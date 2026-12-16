/* Как связаны contains у капсул с нашими sticker/misc/agent/music id */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

(async () => {
  const crates = await (await fetch(API + 'crates.json')).json();
  const stickers = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'stickers.json'), 'utf8'));
  const misc = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'misc.json'), 'utf8'));
  console.log('IDs у нас: sticker[0]=', stickers[0].id, '| graffiti[0]=', misc.graffiti[0].id, '| patch[0]=', misc.patches[0].id, '| pin[0]=', misc.pins[0].id);

  for (const t of ['Sticker Capsule', 'Autograph Capsule', 'Graffiti', 'Patch Capsule', 'Pins', 'Music Kit Box']) {
    const list = crates.filter(c => c.type === t);
    if (!list.length) { console.log(t, '— нет'); continue; }
    const c = list[0];
    console.log('\n===', t, '| штук:', list.length, '| пример:', c.name);
    console.log('  contains[0]:', JSON.stringify(c.contains && c.contains[0]).slice(0, 420));
  }
})();
