/* Добавляет min_float/max_float и фазы (Doppler) к предметам */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'game.json'), 'utf8'));

(async () => {
  const [crates, skins] = await Promise.all([
    fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json').then(r => r.json()),
    fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json').then(r => r.json()),
  ]);
  const skinById = new Map(skins.map(s => [s.id, s]));
  const phases = new Map(); // id -> [phase names]
  crates.filter(c => c.type === 'Case').forEach(c => {
    [...(c.contains || []), ...(c.contains_rare || [])].forEach(s => {
      if (s.phase) {
        const arr = phases.get(s.id) || [];
        arr.push(s.phase.name);
        phases.set(s.id, arr);
      }
    });
  });

  let withFloat = 0;
  for (const it of game.items) {
    const s = skinById.get(it.id);
    if (s) {
      if (typeof s.min_float === 'number') it.fmin = s.min_float;
      if (typeof s.max_float === 'number') it.fmax = s.max_float;
      if (it.fmin != null && it.fmax != null) withFloat++;
      if (s.stattrak) it.st = 1;
    }
    const ph = phases.get(it.id);
    if (ph && ph.length > 1) it.phases = [...new Set(ph)];
  }
  game.items.forEach(it => { if (it.st === 0) delete it.st; });
  fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), JSON.stringify(game));
  console.log('с флоатом:', withFloat, 'из', game.items.length);
  console.log('с фазами:', game.items.filter(i => i.phases).length);
  console.log('пример:', JSON.stringify(game.items.find(i => i.phases)));
})();
