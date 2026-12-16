const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const byId = new Map(g.items.map(i => [i.id, i]));
const itemCases = new Map();
for (const c of g.cases) {
  for (const p of c.pool) for (const id of p.items) {
    if (!itemCases.has(id)) itemCases.set(id, []);
    itemCases.get(id).push(c.id);
  }
}

function show(rar, lo, hi) {
  const list = g.items.filter(i => i.r === rar && (i.p || 0) >= lo && (i.p || 0) <= hi
    && (itemCases.get(i.id) || []).length > 0);
  list.sort((a, b) => (b.p || 0) - (a.p || 0));
  const seen = new Set();
  const out = [];
  for (const i of list) {
    const cs = itemCases.get(i.id);
    if (cs.some(c => seen.has(c))) continue;
    seen.add(cs[0]);
    out.push(i);
  }
  console.log('== ' + rar + ' ' + lo + '-' + hi + ' uniq-by-case: ' + out.length);
  out.slice(0, 22).forEach(i => console.log(String(i.p).padStart(8), i.id.padEnd(22), i.n, ' <- ' + itemCases.get(i.id).join(',')));
}
show('restricted', 2500, 9000);
show('classified', 12000, 45000);
