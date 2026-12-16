const g = require('C:/Users/user/Desktop/кейсы/www/data/game.json');
const q = process.argv.slice(2);
for (const term of q) {
  const re = new RegExp(term, 'i');
  const hits = g.items.filter(i => re.test(i.n)).sort((a, b) => (b.p || 0) - (a.p || 0));
  console.log('== ' + term + ' == ' + hits.length);
  hits.slice(0, 14).forEach(i => console.log(String(i.p).padStart(8), i.r.padEnd(13), i.n));
}
