const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
function band(rar, lo, hi, n) {
  const l = g.items.filter(i => i.r === rar && (i.p || 0) >= lo && (i.p || 0) <= hi && (itemCases.get(i.id) || []).length);
  l.sort((a, b) => (b.p || 0) - (a.p || 0));
  console.log('### ' + rar + ' ' + lo + '-' + hi + '  (' + l.length + ')');
  l.slice(0, n).forEach(i => console.log(' ', i.id.padEnd(22), String(i.p).padStart(8), i.n, ' <- ' + itemCases.get(i.id).join(',')));
}
band('covert', 20000, 130000, 30);
band('extraordinary', 100000, 400000, 30);
band('contraband', 0, 9999999, 10);
