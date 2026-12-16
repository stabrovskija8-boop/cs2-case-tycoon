const UA = { 'User-Agent': 'Mozilla/5.0' };
const BASE = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
(async () => {
  for (const name of ['graffiti.json', 'patches.json', 'collectibles.json', 'keychains.json', 'stickers.json']) {
    try {
      const r = await fetch(BASE + name, { headers: UA, signal: AbortSignal.timeout(45000) });
      if (!r.ok) { console.log(name, 'HTTP', r.status); continue; }
      const j = await r.json();
      const sample = j[0] || {};
      console.log(name, 'count', j.length, 'keys', Object.keys(sample).join(','));
      if (name === 'collectibles.json') console.log(JSON.stringify(j.slice(0, 2)));
      if (name === 'patches.json') console.log(JSON.stringify(j.slice(0, 1)));
      if (name === 'graffiti.json') console.log(JSON.stringify(j.slice(0, 1)));
    } catch (e) { console.log(name, 'ERR', e.message); }
  }
})();
