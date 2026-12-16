/* Локализация подписей музыкальных наборов и статуса цен */
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'www', 'js', 'pages.js');

let t = fs.readFileSync(FILE, 'utf8');
let n = 0;

const edits = [
  ["${m.st ? 'StatTrak™ Music Kit' : 'Music Kit'}", "${m.st ? 'StatTrak™ · музыка' : 'Музыкальный набор'}"],
  ["row('Источник цен', 'Реальный рынок CS2', '<b style=\"color:var(--green)\">live</b>')",
   "row('Источник цен', 'Реальный рынок CS2', '<b style=\"color:var(--green)\">онлайн</b>')"],
];

for (const [from, to] of edits) {
  const c = t.split(from).length - 1;
  if (!c) { console.log('НЕ НАЙДЕНО:', from.slice(0, 60)); continue; }
  t = t.split(from).join(to);
  n += c;
}

fs.writeFileSync(FILE, t);
console.log('заменено:', n);
