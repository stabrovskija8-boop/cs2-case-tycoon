const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
const rar = process.argv[2], lo = +process.argv[3], hi = +process.argv[4];
const l = g.items.filter(i => i.r === rar && (i.p || 0) >= lo && (i.p || 0) <= hi && (itemCases.get(i.id) || []).length);
l.sort((a, b) => (b.p || 0) - (a.p || 0));
console.log(l.length + ' items');
l.forEach(i => console.log('  ' + i.id + '  ' + String(i.p).padStart(7) + '  ' + i.n));
