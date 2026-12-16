const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
const RAR = ['consumer', 'industrial', 'milspec', 'restricted', 'classified', 'covert', 'extraordinary'];
const theme = process.argv[2];
const re = new RegExp(theme, 'i');
const l = g.items.filter(i => re.test(i.n));
const byRar = new Map();
for (const i of l) {
  if (!byRar.has(i.r)) byRar.set(i.r, []);
  byRar.get(i.r).push(i);
}
for (const r of RAR) {
  const arr = (byRar.get(r) || []).sort((a, b) => (b.p || 0) - (a.p || 0));
  if (!arr.length) continue;
  console.log('--- ' + r + ' (' + arr.length + ')');
  arr.slice(0, 8).forEach(i => console.log('  ' + i.id.padEnd(22) + String(i.p).padStart(8) + ' ' + (itemCases.get(i.id) || ['—']).join(',') + '  ' + i.n));
}
