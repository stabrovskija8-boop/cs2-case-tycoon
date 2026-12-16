/* Сколько граффити/нашивок/брелоков/значков реально торгуется */
const fs = require('fs');
const path = require('path');
const UA = { 'User-Agent': 'Mozilla/5.0' };
const BASE = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
(async () => {
  const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));
  for (const name of ['graffiti', 'patches', 'keychains', 'collectibles']) {
    const j = await fetch(BASE + name + '.json', { headers: UA, signal: AbortSignal.timeout(60000) }).then(r => r.json());
    let priced = 0;
    const ex = [];
    for (const x of j) {
      const k = x.market_hash_name;
      if (k && prices.has(k)) { priced++; if (ex.length < 3) ex.push([k, Math.round(prices.get(k))]); }
    }
    console.log(name, 'всего', j.length, '| с ценой', priced, '| пример', JSON.stringify(ex));
  }
})();
