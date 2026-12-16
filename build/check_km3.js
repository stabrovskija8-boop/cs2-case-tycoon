const fs = require('fs');
const path = require('path');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
(async () => {
  const arr = await fetch('https://incompetech.com/music/royalty-free/pieces.json',
    { headers: UA, signal: AbortSignal.timeout(45000) }).then(r => r.json());
  console.log('всего треков:', arr.length);
  const feels = {};
  arr.forEach(x => String(x.feel || '').split(',').forEach(f => {
    f = f.trim(); if (f) feels[f] = (feels[f] || 0) + 1;
  }));
  const top = Object.entries(feels).sort((a, b) => b[1] - a[1]).slice(0, 40);
  console.log('популярные feel:', top.map(([k, v]) => k + ':' + v).join(' | '));
  fs.writeFileSync(path.join(__dirname, 'tmp_pieces.json'), JSON.stringify(arr));
  console.log('пример целиком:', JSON.stringify(arr[0], null, 1));
})();
