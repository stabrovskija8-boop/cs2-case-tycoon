const fs = require('fs');
const path = require('path');
const UA = { 'User-Agent': 'Mozilla/5.0' };
(async () => {
  const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));
  const c = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json',
    { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const sov = c.filter(x => x.type === 'Souvenir');
  let withPrice = [];
  for (const x of sov) {
    const p = prices.get(x.name);
    const low = (x.contains || []).filter(s => ['rarity_common_weapon', 'rarity_uncommon_weapon'].includes(s.rarity && s.rarity.id));
    if (p && low.length) withPrice.push({ name: x.name, p: Math.round(p), n: (x.contains || []).length, low: low.length });
  }
  withPrice.sort((a, b) => a.p - b.p);
  console.log('souvenir с ценой и низкими:', withPrice.length, 'из', sov.length);
  console.log(withPrice.slice(0, 15).map(x => `${x.name} — ${x.p}₽ (${x.low}/${x.n})`).join('\n'));
  // сколько всего уникальных низких скинов в souvenir-пакетах
  const ids = new Set();
  withPrice.forEach(w => {
    const x = sov.find(s => s.name === w.name);
    (x.contains || []).forEach(s => ids.add(s.id));
  });
  console.log('уникальных скинов:', ids.size);
})();
