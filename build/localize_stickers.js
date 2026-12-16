/* Локализация названий наклеек везде, где сейчас просто срезается префикс "Sticker | " */
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, '..', 'www', 'js', 'pages.js');

let t = fs.readFileSync(FILE, 'utf8');
const before = t;

const pairs = [
  ["s.n.replace(/^Sticker \\| /, '')", 'stkNameRu(s)'],
  ["best.n.replace(/^Sticker \\| /, '')", 'stkNameRu(best)'],
  ["st.n.replace(/^Sticker \\| /, '')", 'stkNameRu(st)'],
];

let n = 0;
for (const [from, to] of pairs) {
  const parts = t.split(from);
  n += parts.length - 1;
  t = parts.join(to);
}

// карточки в модалке капсулы: эффект по-русски
t = t.replace(
  '<div class="stk-meta">${s.eff || s.tru || \'\'}</div>',
  '<div class="stk-meta">${stkEffRu(s.eff) || STK_KIND_RU[s.tru] || \'\'}</div>'
);
t = t.replace(
  '<div class="stk-meta">${s.eff || \'\'}</div>',
  '<div class="stk-meta">${stkEffRu(s.eff)}</div>'
);

if (t === before) {
  console.log('изменений нет');
} else {
  fs.writeFileSync(FILE, t);
  console.log('заменено вхождений:', n);
}
