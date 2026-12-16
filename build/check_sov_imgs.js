const fs = require('fs');
const path = require('path');
const UA = { 'User-Agent': 'Mozilla/5.0' };
const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
(async () => {
  const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));
  const crates = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json', { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const sov = crates.filter(x => x.type === 'Souvenir');
  const ids = new Set();
  sov.forEach(x => (x.contains || []).forEach(s => ids.add(s.id)));
  const have = [...ids].filter(id => fs.existsSync(path.join(IMG, String(id).replace(/[^a-zA-Z0-9_-]/g, '_') + '.webp')));
  console.log('уникальных id в souvenir:', ids.size, '| есть картинка:', have.length);
  // случаи когда картинки нет
  const miss = [...ids].filter(id => !have.includes(id));
  console.log('нет картинки (первые 5):', miss.slice(0, 5));
  // сколько пакетов с ценой
  const withP = sov.filter(x => prices.has(x.name));
  console.log('пакетов с ценой:', withP.length, 'из', sov.length);
  const lowByPkg = withP.map(x => ({ name: x.name, n: (x.contains || []).filter(s => ['rarity_common_weapon', 'rarity_uncommon_weapon'].includes(s.rarity && s.rarity.id)).length })).filter(x => x.n > 0);
  console.log('пакетов с низкими скинами:', lowByPkg.length);
  console.log('пример id из API:', (sov[0].contains || [])[0].id);
})();
