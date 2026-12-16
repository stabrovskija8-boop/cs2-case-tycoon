/* Проверка релизной сборки: данные, музыка, порядок скриптов, отсутствие внешних ссылок */
const fs = require('fs');
const path = require('path');

const REL = path.join(__dirname, '..', 'CS2 Case Tycoon');
const WWW = path.join(REL, 'www');

let ok = true;

// 1. данные совпадают с исходными
for (const f of fs.readdirSync(path.join(__dirname, '..', 'www', 'data'))) {
  const a = fs.readFileSync(path.join(__dirname, '..', 'www', 'data', f));
  const b = fs.readFileSync(path.join(WWW, 'data', f));
  if (!a.equals(b)) { console.log('DIFF', f); ok = false; }
}
console.log('данные идентичны:', ok);

// 2. музыка
const mp3 = fs.readdirSync(path.join(WWW, 'assets', 'sounds', 'music')).filter(f => /\.mp3$/i.test(f));
console.log('mp3-треков:', mp3.length);

// 3. скрипты
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
console.log('скрипты:', scripts.join(' > '));
for (const need of ['js/core.js', 'js/medals_data.js', 'js/walls_data.js', 'js/ach.js', 'js/pages.js', 'js/main.js']) {
  if (!scripts.includes(need)) { console.log('НЕТ СКРИПТА:', need); ok = false; }
}
if (scripts.indexOf('js/medals_data.js') > scripts.indexOf('js/ach.js')
  || scripts.indexOf('js/walls_data.js') > scripts.indexOf('js/ach.js')) {
  console.log('ПОРЯДОК СКРИПТОВ: данные медалей/фонов должны идти ДО ach.js'); ok = false;
}

// 4. внешние ресурсы
let ext = [];
for (const dir of ['', 'css', 'js']) {
  const p = path.join(WWW, dir);
  for (const f of fs.readdirSync(p)) {
    if (!/\.(css|js|html)$/i.test(f)) continue;
    const s = fs.readFileSync(path.join(p, f), 'utf8');
    const m = s.match(/https?:\/\/[^\s'"()]+/g) || [];
    m.forEach(u => { if (!/w3\.org|incompetech|github/i.test(u)) ext.push(f + ' → ' + u); });
  }
}
console.log('внешние ссылки:', ext.length ? ext : 'нет');

// 5. наличие ключевых файлов
for (const f of ['CS2 Case Tycoon.exe', 'www/index.html', 'www/js/ach.js', 'www/js/main.js',
  'www/js/medals_data.js', 'www/js/walls_data.js', 'www/data/medals.json', 'www/data/walls.json', 'icon.ico', 'ЧИТАЙ_МЕНЯ.txt']) {
  if (!fs.existsSync(path.join(REL, f))) { console.log('НЕТ ФАЙЛА:', f); ok = false; }
}

// 6. ассеты медалей и фонов
const medalDir = path.join(WWW, 'assets', 'img', 'medals');
const wallDir = path.join(WWW, 'assets', 'img', 'walls');
const medalN = fs.existsSync(medalDir) ? fs.readdirSync(medalDir).filter(f => /\.webp$/i.test(f)).length : 0;
const wallN = fs.existsSync(wallDir) ? fs.readdirSync(wallDir).filter(f => /\.webp$/i.test(f)).length : 0;
console.log('картинок медалей:', medalN, '| фонов:', wallN);
if (medalN < 150 || wallN < 16) { console.log('МАЛО АССЕТОВ'); ok = false; }
const medalsJson = JSON.parse(fs.readFileSync(path.join(WWW, 'data', 'medals.json'), 'utf8'));
const wallsJson = JSON.parse(fs.readFileSync(path.join(WWW, 'data', 'walls.json'), 'utf8'));
if (medalsJson.length !== medalN) { console.log('МЕДАЛИ: json', medalsJson.length, '≠ файлов', medalN); ok = false; }
if (wallsJson.length !== wallN) { console.log('ФОНЫ: json', wallsJson.length, '≠ файлов', wallN); ok = false; }

// 7. звания и ключи
const rankDir = path.join(WWW, 'assets', 'img', 'ranks');
const rankN = fs.existsSync(rankDir) ? fs.readdirSync(rankDir).filter(f => /\.png$/i.test(f)).length : 0;
console.log('иконок званий:', rankN);
if (rankN < 18) { console.log('МАЛО ЗВАНИЙ'); ok = false; }

const keyDir = path.join(WWW, 'assets', 'img', 'keys');
const keyN = fs.existsSync(keyDir) ? fs.readdirSync(keyDir).filter(f => /\.png$/i.test(f)).length : 0;
console.log('картинок ключей:', keyN);
const gameJson = JSON.parse(fs.readFileSync(path.join(WWW, 'data', 'game.json'), 'utf8'));
const withKey = gameJson.cases.filter(c => c.keyPrice > 0);
const noKey = gameJson.cases.filter(c => !(c.keyPrice > 0));
const brokenKey = withKey.filter(c => !c.keyId || !c.keyImg || !c.keyName);
console.log('кейсов с ключом:', withKey.length, '| без ключа:', noKey.map(c => c.nru).join(', '));
if (brokenKey.length) { console.log('КЕЙСЫ БЕЗ ОПИСАНИЯ КЛЮЧА:', brokenKey.map(c => c.nru).join(', ')); ok = false; }
for (const c of withKey) {
  const p = path.join(WWW, 'assets', 'img', c.keyImg);
  if (!fs.existsSync(p)) { console.log('НЕТ КАРТИНКИ КЛЮЧА:', c.nru, c.keyImg); ok = false; }
}
console.log('всё на месте:', ok);
