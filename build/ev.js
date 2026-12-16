const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const byId = new Map(g.items.map(i => [i.id, i]));

function ev(c) {
  let e = 0, wsum = 0;
  for (const p of c.pool) {
    const prices = p.items.map(id => (byId.get(id) || {}).p || 0);
    const avg = prices.reduce((a, b) => a + b, 0) / (prices.length || 1);
    e += p.w * avg;
    wsum += p.w;
  }
  return e / (wsum || 1);
}

const rows = g.cases.map(c => {
  const e = ev(c);
  return { id: c.id, n: c.nru, price: c.price, key: c.keyPrice, ev: Math.round(e), buy: c.price + c.keyPrice, ratio: (c.price + c.keyPrice) / e };
});
rows.sort((a, b) => a.ratio - b.ratio);
rows.forEach(r => console.log(r.id.padEnd(14), 'price', String(r.price).padStart(5), 'key', String(r.key).padStart(4), 'ev', String(r.ev).padStart(7), 'ratio', r.ratio.toFixed(2), r.n));
