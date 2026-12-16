/* Склонения в счётчиках на главной и в каталоге */
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'www', 'js', 'pages.js');

let t = fs.readFileSync(FILE, 'utf8');
let n = 0;

const edits = [
  [
    '${G.caseList.length} кейсов · ${G.itemList.length} скинов',
    "${G.caseList.length} ${plural(G.caseList.length, 'кейс', 'кейса', 'кейсов')} · ${G.itemList.length} ${plural(G.itemList.length, 'скин', 'скина', 'скинов')}",
  ],
  [
    '${G.caseList.length} коллекций на выбор',
    "${G.caseList.length} ${plural(G.caseList.length, 'коллекция', 'коллекции', 'коллекций')} на выбор",
  ],
  [
    '${G.capsules.length} капсул с наклейками',
    '${G.capsules.length} ${capsulesWord(G.capsules.length)} с наклейками',
  ],
  [
    '<div class="pill">${list.length} скинов</div>',
    '<div class="pill">${list.length} ${plural(list.length, \'скин\', \'скина\', \'скинов\')}</div>',
  ],
  [
    '<div class="pill">${G.itemList.length} скинов</div>',
    '<div class="pill">${G.itemList.length} ${plural(G.itemList.length, \'скин\', \'скина\', \'скинов\')}</div>',
  ],
];

for (const [from, to] of edits) {
  const c = t.split(from).length - 1;
  if (!c) { console.log('не найдено:', from.slice(0, 50)); continue; }
  t = t.split(from).join(to);
  n += c;
}

fs.writeFileSync(FILE, t);
console.log('заменено:', n);
