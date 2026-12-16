const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
function band(rar, lo, hi) {
  const l = g.items.filter(i => i.r === rar && (i.p || 0) >= lo && (i.p || 0) <= hi && (itemCases.get(i.id) || []).length);
  l.sort((a, b) => (b.p || 0) - (a.p || 0));
  console.log('### ' + rar + ' ' + lo + '-' + hi + '  (' + l.length + ')');
  l.slice(0, 25).forEach(i => console.log(' ', i.id.padEnd(22), String(i.p).padStart(8), i.n));
}
band('milspec', 1200, 4000);
band('restricted', 8000, 16000);
band('classified', 25000, 60000);
band('covert', 120000, 300000);
band('extraordinary', 400000, 1300000);
