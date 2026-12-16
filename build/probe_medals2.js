const fs = require('fs');
const d = JSON.parse(fs.readFileSync(__dirname + '/../www/data/medals.json', 'utf8'));

console.log('=== Operation Coin ===');
d.filter(m => m.type === 'Operation Coin').forEach(m => console.log(m.id, '|', m.name));

console.log('\n=== PickEm ===');
d.filter(m => m.type === "Pick'Em Coin").forEach(m => console.log(m.id, '|', m.name));

console.log('\n=== Leaf ===');
d.filter(m => !m.type).forEach(m => console.log(m.id, '|', m.name, '|', m.desc.slice(0, 80)));
