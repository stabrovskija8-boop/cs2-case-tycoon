/* Разведка: сколько ширпотреба/промышленных скинов есть в API и с реальными ценами */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const UA = { 'User-Agent': 'Mozilla/5.0' };

(async () => {
  const skins = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json',
    { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));
  const low = skins.filter(x => ['rarity_common_weapon', 'rarity_uncommon_weapon'].includes(x.rarity && x.rarity.id));
  const wears = ['Factory New', 'Minimal Wear', 'Field-Tested', 'Well-Worn', 'Battle-Scarred'];

  let withPrice = 0;
  const rows = [];
  for (const s of low) {
    const base = s.name.replace(/^★\s*/, '');
    let hit = null;
    for (const w of wears) {
      const k = base + ' (' + w + ')';
      if (prices.has(k)) { hit = { w, p: prices.get(k) }; break; }
    }
    if (hit) withPrice++;
    rows.push({ n: s.name, id: s.id, rar: s.rarity.id, hit });
  }
  console.log('всего низких:', low.length, '| с ценой:', withPrice);
  const fin = [...new Set(low.map(x => {
    const p = x.name.replace(/^★\s*/, '').split('|');
    return p.length > 1 ? p.slice(1).join('|').trim() : '';
  }))].filter(Boolean);
  const names = fs.readFileSync(path.join(ROOT, 'www', 'js', 'names.js'), 'utf8');
  const missing = fin.filter(f => !names.includes("'" + f + "'"));
  console.log('уникальных окрасов:', fin.length, '| нет перевода:', missing.length);
  fs.writeFileSync(path.join(__dirname, 'tmp_low_finishes.json'), JSON.stringify({ missing, rows: rows.filter(r => r.hit).slice(0, 5) }, null, 1));
  console.log('пример:', JSON.stringify(rows.filter(r => r.hit).slice(0, 5)));
  console.log('без цены пример:', JSON.stringify(rows.filter(r => !r.hit).slice(0, 3)));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
