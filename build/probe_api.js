const https = require('https');
function get(u) {
  return new Promise((res, rej) => {
    https.get(u, r => {
      if (r.statusCode !== 200) { rej(new Error(r.statusCode)); return; }
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => res(d));
    }).on('error', rej);
  });
}
(async () => {
  const base = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';
  const cols = JSON.parse(await get(base + 'collectibles.json'));
  const pick = cols.filter(c => /service medal|veteran|coin|badge|rank/i.test(c.name));
  console.log('=== medals/ranks ===', pick.length);
  for (const c of pick) {
    console.log(c.id, '|', c.name, '|', c.type || '-', '|', (c.description || '').replace(/\n/g, ' ').slice(0, 60));
  }
  console.log('\n=== уникальные type ===');
  console.log([...new Set(cols.map(c => c.type || 'null'))].join(', '));
})();
