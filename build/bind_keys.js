const fs = require('fs');
const path = require('path');

const keys = require('./keys_api.json');
const meta = require('./keys_meta.json');
const gamePath = path.join(__dirname, '..', 'www', 'data', 'game.json');
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));

const crateKey = new Map();
for (const k of keys) for (const c of k.crates) crateKey.set(c.id, k.id);

/* русские названия ключей — по кейсу, к которому он подходит */
const KEY_RU = {
  'key-1203': 'Ключ CS:GO',
  'key-1204': 'Ключ eSports',
  'key-1214': 'Ключ «Зимнее наступление»',
  'key-1303': 'Ключ операции «Феникс»',
  'key-1305': 'Ключ «Охотник»',
  'key-1309': 'Ключ операции «Прорыв»',
  'key-1322': 'Ключ операции «Авангард»',
  'key-1323': 'Ключ «Хрома»',
  'key-1325': 'Ключ «Хрома 2»',
  'key-1330': 'Ключ «Фальшион»',
  'key-1333': 'Ключ «Тень»',
  'key-1334': 'Ключ «Револьвер»',
  'key-1347': 'Ключ «Хрома 3»',
  'key-1350': 'Ключ «Гамма»',
  'key-1351': 'Ключ «Гамма 2»',
  'key-1356': 'Ключ с перчатками',
  'key-1364': 'Ключ «Спектр»',
  'key-1365': 'Ключ операции «Гидра»',
  'key-1366': 'Ключ «Спектр 2»',
  'key-1373': 'Ключ «Клатч»',
  'key-1374': 'Ключ «Горизонт»',
  'key-1375': 'Ключ «Опасная зона»',
  'key-1383': 'Ключ «Призма»',
  'key-1384': 'Ключ «Разбитая сеть»',
  'key-1385': 'Ключ CS20',
  'key-1386': 'Ключ «Призма 2»',
  'key-1387': 'Ключ «Фрактура»',
  'key-1388': 'Ключ операции «Сломанный клык»',
  'key-1389': 'Ключ «Змеиный укус»',
  'key-1390': 'Ключ операции «Разрыв»',
  'key-1391': 'Ключ «Сны и кошмары»',
  'key-1392': 'Ключ «Отдача»',
  'key-1393': 'Ключ «Революция»',
  'key-1394': 'Ключ «Киловатт»',
  'key-7000': 'Ключ операции «Пожар»',
  'key-7002': 'Ключ «Галерея»',
  'key-7008': 'Ключ «Лихорадка»',
};

let assigned = 0;
const missing = [];
for (const c of game.cases) {
  const kid = crateKey.get(c.id);
  if (kid && meta[kid]) {
    c.keyId = kid;
    c.keyImg = 'keys/' + kid + '.png';
    c.keyName = KEY_RU[kid] || meta[kid].name;
    assigned++;
  } else {
    missing.push(c.id + ' ' + c.nru);
  }
}

/* бюджетный склад, кошелёк и GamersLands — свои ключи, картинки уже есть */
const custom = {
  'crate-budget': 'crate-budget-key.webp',
  'crate-9101': 'key-9101.webp',
  'crate-9102': 'key-9102.webp',
};
for (const c of game.cases) {
  if (custom[c.id]) {
    c.keyId = c.id + '-key';
    c.keyImg = custom[c.id];
    delete c.keyName;
  }
}

/* Бюджетный склад — БЕЗ ключа (пользователь: «за бюджетный ключ не надо») */
const budget = game.cases.find(c => c.id === 'crate-budget');
if (budget) {
  budget.keyPrice = 0;
  budget.keyId = '';
  budget.keyImg = '';
  delete budget.keyName;
}

game.version = 7;
fs.writeFileSync(gamePath, JSON.stringify(game, null, 0));
fs.writeFileSync(path.join(__dirname, '..', 'data', 'game.json'), JSON.stringify(game, null, 0));

console.log('assigned', assigned, 'of', game.cases.length);
console.log('missing:', missing);
console.log('budget keyPrice', budget && budget.keyPrice);
console.log('sample:', game.cases.slice(0, 3).map(c => c.id + ' -> ' + c.keyImg));
