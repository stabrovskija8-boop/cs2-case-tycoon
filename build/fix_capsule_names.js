/* Различает капсулы Cologne 2026: официальные имена + уточнение по содержимому */
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'www', 'data', 'capsules.json');

const caps = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const FIX = {
  // официальное имя «Cologne 2026 Sticker Capsule» у трёх капсул — уточняем по содержимому
  'cap-5316': ['Cologne 2026 Sticker Capsule', 'Кёльн 2026 — капсула с наклейками'],
  'cap-5329': ['Cologne 2026 Sticker Capsule (Champions)', 'Кёльн 2026 — капсула чемпионов'],
  'cap-4040': ['Cologne 2026 Sticker Capsule (Foil, Ranked)', 'Кёльн 2026 — капсула Foil Ranked'],
  'cap-5317': ['Cologne 2026 Team Sticker Capsule', 'Кёльн 2026 — командная капсула'],
};

let n = 0;
for (const c of caps) {
  const f = FIX[c.id];
  if (!f) continue;
  c.n = f[0];
  c.nru = f[1];
  n++;
}
fs.writeFileSync(FILE, JSON.stringify(caps));

const byName = new Map();
caps.forEach(c => {
  if (!byName.has(c.n)) byName.set(c.n, []);
  byName.get(c.n).push(c);
});
const dups = [...byName.entries()].filter(([, v]) => v.length > 1);
console.log('переименовано:', n, '| дублей названий:', dups.length);
dups.forEach(([name, v]) => console.log(' DUP', name, v.map(x => x.id)));
