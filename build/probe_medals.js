const fs = require('fs');
const d = JSON.parse(fs.readFileSync(__dirname + '/../www/data/medals.json', 'utf8'));
const by = {};
for (const m of d) by[m.type || 'other'] = (by[m.type || 'other'] || 0) + 1;
console.log('всего', d.length);
console.log(by);

console.log('\n=== Service Medal ===');
d.filter(m => m.type === 'Service Medal').forEach(m => console.log(m.id, m.name, 'def=' + m.defIndex, m.color));

console.log('\n=== ветеранские/значки ===');
d.filter(m => /Veteran|Badge|Birthday/i.test(m.name)).forEach(m => console.log(m.id, m.name, m.color));
