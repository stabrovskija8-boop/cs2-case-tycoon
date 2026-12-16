const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
const terms = process.argv.slice(2);
for (const t of terms) {
  const re = new RegExp(t, 'i');
  const l = g.items.filter(i => re.test(i.n) && (itemCases.get(i.id) || []).length);
  l.sort((a, b) => (b.p || 0) - (a.p || 0));
  console.log('== ' + t + ' (' + l.length + ')');
  l.slice(0, 10).forEach(i => console.log(' ', i.id.padEnd(22), String(i.p).padStart(8), (i.r || '').padEnd(13), i.n));
}
