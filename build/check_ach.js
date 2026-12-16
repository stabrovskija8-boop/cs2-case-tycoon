const fs = require('fs');
const s = fs.readFileSync(__dirname + '/../www/js/ach.js', 'utf8');

// категории
const cats = [...s.matchAll(/\['([a-z]+)', '[^']+', '[^']+'\]/g)].map(m => m[1]);
console.log('категории в ACH_CATS:', cats.join(', '));

// определения
const defs = [...s.matchAll(/\{ id: '([^']+)', cat: '([a-z]+)'/g)];
const counts = {};
for (const d of defs) counts[d[2]] = (counts[d[2]] || 0) + 1;
console.log('по категориям:', counts);
console.log('всего defs:', defs.length);

const unknown = Object.keys(counts).filter(c => !cats.includes(c));
console.log('категории без вкладки:', unknown.length ? unknown : 'нет');

const empty = cats.filter(c => !counts[c]);
console.log('вкладки без достижений:', empty.length ? empty : 'нет');
