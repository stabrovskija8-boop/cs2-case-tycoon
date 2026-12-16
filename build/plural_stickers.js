/* Склонение слова «наклейка» в счётчиках */
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'www', 'js', 'pages.js');

let t = fs.readFileSync(FILE, 'utf8');
let n = 0;

const edits = [
  [
    "<span>${list.length ? list.length + ' наклеек · ' + fmtMoney(appliedValue(t.k)) : 'Наклеек нет'}</span>",
    "<span>${list.length ? list.length + ' ' + stickersWord(list.length) + ' · ' + fmtMoney(appliedValue(t.k)) : 'Наклеек нет'}</span>",
  ],
  [
    '<div class="pill">${total} наклеек</div>',
    '<div class="pill">${total} ${stickersWord(total)}</div>',
  ],
  [
    "<div class=\"cap-sub\">${c.items.length} наклеек${c.date ? ' · ' + c.date.slice(0, 4) : ''}</div>",
    "<div class=\"cap-sub\">${c.items.length} ${stickersWord(c.items.length)}${c.date ? ' · ' + c.date.slice(0, 4) : ''}</div>",
  ],
  [
    '<div class="pill">${new Set(G.capsules.flatMap(c => c.items.map(i => i.id))).size} наклеек внутри</div>',
    '<div class="pill">${new Set(G.capsules.flatMap(c => c.items.map(i => i.id))).size} ${stickersWord(new Set(G.capsules.flatMap(c => c.items.map(i => i.id))).size)} внутри</div>',
  ],
  [
    '<p>Вскрыто ${n} · наклеек ${n}</p>',
    '<p>Вскрыто ${n} · ${stickersWord(n)}:</p>',
  ],
];

for (const [from, to] of edits) {
  if (!t.includes(from)) {
    console.log('НЕ НАЙДЕНО:', from.slice(0, 70));
    continue;
  }
  t = t.replace(from, to);
  n++;
}

fs.writeFileSync(FILE, t);
console.log('заменено:', n);
