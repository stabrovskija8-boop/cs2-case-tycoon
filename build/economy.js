/* =========================================================
   Выравнивает экономику кейсов.
   Раньше цена ставилась по рейтингу «топ + EV», из-за чего
   дешёвый кейс с ширпотребом стоил дороже нормальных, а разброс
   окупаемости был от 1.0 до 11 раз.
   Теперь: цена = ожидаемая ценность дропа / фиксированный множитель.
   То есть у всех кейсов одинаковая окупаемость, а цена растёт
   вместе с ценностью содержимого.
   ========================================================= */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'www', 'data', 'game.json');
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const items = new Map(d.items.map(i => [i.id, i]));

/* средняя окупаемость: из 100 ₽, вложенных в кейс+ключ, возвращается ~117 ₽.
   Игра должна развиваться, но не печатать деньги бесконечно. */
const PAYOUT = 1.17;
const KEY_SHARE = 0.45;

const rows = d.cases.map(c => {
  let ev = 0;
  for (const g of c.pool) {
    const vals = g.items.map(id => items.get(id)).filter(Boolean).map(i => i.p);
    if (!vals.length) continue;
    ev += g.w * (vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return { c, ev };
});

/* цена кейса: (цена + ключ) * PAYOUT = EV  →  цена = EV / (PAYOUT * (1 + KEY_SHARE)) */
for (const r of rows) {
  const price = Math.max(25, Math.round((r.ev / (PAYOUT * (1 + KEY_SHARE))) / 5) * 5);
  r.c.price = price;
  r.c.keyPrice = Math.max(10, Math.round(price * KEY_SHARE / 5) * 5);
}

/* «Бюджетный склад» должен остаться самым дешёвым — это его смысл */
const budget = d.cases.find(c => c.id === 'crate-budget');
if (budget) {
  const minOther = Math.min(...d.cases.filter(c => c !== budget).map(c => c.price));
  if (budget.price >= minOther) budget.price = Math.max(20, minOther - 10);
  budget.keyPrice = Math.max(10, Math.round(budget.price * KEY_SHARE / 5) * 5);
}

d.version = 5;
const out = JSON.stringify(d);
fs.writeFileSync(file, out);
fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), out);

rows.sort((a, b) => a.c.price - b.c.price);
console.log('кейс'.padEnd(42), 'цена'.padStart(6), 'ключ'.padStart(6), 'EV'.padStart(9), 'окуп');
for (const r of rows) {
  const cost = r.c.price + r.c.keyPrice;
  console.log(r.c.nru.padEnd(42), String(r.c.price).padStart(6), String(r.c.keyPrice).padStart(6),
    String(Math.round(r.ev)).padStart(9), (r.ev / cost).toFixed(2));
}
console.log('\nразмер game.json:', (fs.statSync(file).size / 1024).toFixed(0), 'КБ');
