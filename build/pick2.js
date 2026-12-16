const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const itemCases = new Map();
for (const c of g.cases) for (const p of c.pool) for (const id of p.items) {
  if (!itemCases.has(id)) itemCases.set(id, []);
  if (!itemCases.get(id).includes(c.id)) itemCases.get(id).push(c.id);
}
function top(rar, lo, hi, n) {
  const l = g.items.filter(i => i.r === rar && (i.p || 0) >= lo && (i.p || 0) <= hi);
  l.sort((a, b) => (b.p || 0) - (a.p || 0));
  const seenC = new Set(), out = [];
  for (const i of l) {
    const cs = itemCases.get(i.id) || [];
    if (!cs.length) continue;
    if (cs.some(c => seenC.has(c))) continue;
    seenC.add(cs[0]);
    out.push(i);
    if (out.length >= n) break;
  }
  return out;
}
for (const [rar, lo, hi] of [['restricted', 6000, 20000], ['classified', 40000, 130000], ['covert', 150000, 600000], ['extraordinary', 300000, 2500000]]) {
  console.log('### ' + rar);
  for (const i of top(rar, lo, hi, 12)) {
    console.log(i.id.padEnd(22), String(i.p).padStart(8), i.n, ' <- ' + (itemCases.get(i.id) || []).join(','));
  }
}
