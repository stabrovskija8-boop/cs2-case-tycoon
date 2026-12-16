const fs = require('fs');
const path = require('path');

const keys = require('./keys_api.json');
const game = require('../www/data/game.json');

const dir = path.join(__dirname, '..', 'www', 'assets', 'img', 'keys');
fs.mkdirSync(dir, { recursive: true });

/* crate.id -> key.id по официальному API */
const crateKey = new Map();
for (const k of keys) for (const c of k.crates) crateKey.set(c.id, k);

const myIds = new Set(game.cases.map(c => c.id));
const needKeys = new Map();
for (const [crateId, k] of crateKey) {
  if (myIds.has(crateId)) needKeys.set(k.id, k);
}

(async () => {
  const meta = {};
  for (const [id, k] of needKeys) {
    try {
      const r = await fetch(k.image);
      if (!r.ok) { console.log('FAIL', id, r.status); continue; }
      const b = Buffer.from(await r.arrayBuffer());
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      fs.writeFileSync(path.join(dir, id + '.png'), b);
      meta[id] = { name: k.name, w, h, bytes: b.length };
      console.log(id, w + 'x' + h, (b.length / 1024).toFixed(1) + ' КБ', k.name);
    } catch (e) { console.log('ERR', id, String(e).slice(0, 60)); }
  }
  fs.writeFileSync(path.join(__dirname, 'keys_meta.json'), JSON.stringify(meta, null, 1));
  console.log('total', Object.keys(meta).length);
})();
