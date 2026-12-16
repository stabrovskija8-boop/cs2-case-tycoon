const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
const RAR = ['milspec', 'restricted', 'classified', 'covert', 'extraordinary'];
const re = new RegExp(process.argv[2], 'i');
const bands = process.argv[3] ? process.argv[3].split(',').map(Number) : [];
const l = g.items.filter(i => re.test(i.n));
for (let b = 0; b + 1 < bands.length; b += 2) {
  const lo = bands[b], hi = bands[b + 1];
  console.log('### ' + lo + '..' + hi);
  for (const r of RAR) {
    const arr = l.filter(i => i.r === r && (i.p || 0) >= lo && (i.p || 0) <= hi).sort((a, b2) => (b2.p || 0) - (a.p || 0));
    if (!arr.length) continue;
    console.log('  [' + r + '] ' + arr.length);
    arr.slice(0, 6).forEach(i => console.log('    ' + i.id + '  ' + String(i.p).padStart(7) + '  ' + i.n));
  }
}
