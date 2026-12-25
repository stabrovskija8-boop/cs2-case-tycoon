/* Проверка релизной сборки: данные, музыка, порядок скриптов, отсутствие внешних ссылок,
   версия v3.7, новые модули (паттерны, рейтинг Nostr), сайт для GitHub Pages */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const REL = path.join(ROOT, 'CS2 Case Tycoon');
const WWW = path.join(REL, 'www');
const VERSION = 'v3.7';

let ok = true;

// 1. данные совпадают с исходными
for (const f of fs.readdirSync(path.join(ROOT, 'www', 'data'))) {
  const a = fs.readFileSync(path.join(ROOT, 'www', 'data', f));
  const b = fs.readFileSync(path.join(WWW, 'data', f));
  if (!a.equals(b)) { console.log('DIFF', f); ok = false; }
}
console.log('данные идентичны:', ok);

// 2. музыка
const mp3 = fs.readdirSync(path.join(WWW, 'assets', 'sounds', 'music')).filter(f => /\.mp3$/i.test(f));
console.log('mp3-треков:', mp3.length);

// 3. скрипты и порядок подключения
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
console.log('скрипты:', scripts.join(' > '));
for (const need of ['js/icons.js', 'js/patterns.js', 'js/core.js', 'js/medals_data.js', 'js/walls_data.js',
  'js/ach.js', 'js/vendor/nostr-tools.js', 'js/online.js', 'js/pages.js', 'js/main.js']) {
  if (!scripts.includes(need)) { console.log('НЕТ СКРИПТА:', need); ok = false; }
}
const before = (a, b, msg) => {
  const ia = scripts.indexOf(a), ib = scripts.indexOf(b);
  if (ia < 0 || ib < 0 || ia > ib) { console.log('ПОРЯДОК СКРИПТОВ: ' + msg); ok = false; }
};
before('js/patterns.js', 'js/core.js', 'patterns.js должен идти ДО core.js');
before('js/core.js', 'js/market.js', 'core.js должен идти ДО market.js');
before('js/medals_data.js', 'js/ach.js', 'medals_data.js должен идти ДО ach.js');
before('js/walls_data.js', 'js/ach.js', 'walls_data.js должен идти ДО ach.js');
before('js/vendor/nostr-tools.js', 'js/online.js', 'nostr-tools.js должен идти ДО online.js');
before('js/online.js', 'js/pages.js', 'online.js должен идти ДО pages.js');

// 4. версия
const verBlock = (html.match(/id="tb-version"[^>]*>([^<]*)</) || [])[1] || '';
console.log('версия в шапке:', verBlock);
if (!verBlock.includes(VERSION)) { console.log('ВЕРСИЯ: ожидается', VERSION); ok = false; }
const pagesSrc = fs.readFileSync(path.join(WWW, 'js', 'pages.js'), 'utf8');
if (!pagesSrc.includes('Сборка 3.7')) { console.log('ВЕРСИЯ: в pages.js нет «Сборка 3.7»'); ok = false; }
// ID игрока — номер из 6 цифр, не меняется
if (!pagesSrc.includes('000001')) { console.log('ID игрока: в pages.js нет подсказки формата 000001'); ok = false; }
if (/CS2-\[A-Z0-9\]|CS2-XXXX/.test(pagesSrc)) { console.log('ID игрока: в pages.js остался старый формат CS2-XXXX-XXXX'); ok = false; }
const coreSrc = fs.readFileSync(path.join(WWW, 'js', 'core.js'), 'utf8');
if (!/padStart\(6, '0'\)/.test(coreSrc)) { console.log('ID игрока: genPlayerId не форматирует номер в 6 цифр'); ok = false; }
if (!/\/\^\\d\{6\}\$\//.test(coreSrc)) { console.log('ID игрока: в core.js нет проверки формата из 6 цифр'); ok = false; }
if (!/DEFAULT_ADMIN_HASH/.test(coreSrc) || /DEFAULT_ADMIN_PASS/.test(coreSrc)) {
  console.log('ПАРОЛЬ: в core.js должен быть только хэш DEFAULT_ADMIN_HASH, без пароля в открытом виде'); ok = false;
}

// 4b. пароль админки нигде не должен упоминаться в игре, на сайте и в документации
const SECRET_NEEDLES = ['CS2T-2026', 'DEFAULT_ADMIN_PASS'];
function scanSecret(label, text) {
  for (const n of SECRET_NEEDLES) if (text.includes(n)) { console.log('ПАРОЛЬ НАЙДЕН В ОТКРЫТОМ ВИДЕ:', label, '→', n); ok = false; }
}
for (const dir of ['', 'css', 'js']) {
  const p = path.join(WWW, dir);
  for (const f of fs.readdirSync(p)) {
    if (!/\.(css|js|html)$/i.test(f)) continue;
    scanSecret('www/' + (dir ? dir + '/' : '') + f, fs.readFileSync(path.join(p, f), 'utf8'));
  }
}
for (const f of ['site/index.html', 'README.md']) {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) scanSecret(f, fs.readFileSync(p, 'utf8'));
}

// 5. внешние ресурсы (vendor-бандл nostr-tools содержит URL внутри кода — пропускаем)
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
if (ext.length) { console.log('ВНЕШНИЕ ССЫЛКИ В ИГРЕ (офлайн-версия):', ext.length); ok = false; }

// 5b. бандл nostr-tools на месте и содержит SimplePool
const vendor = path.join(WWW, 'js', 'vendor', 'nostr-tools.js');
if (!fs.existsSync(vendor)) { console.log('НЕТ ФАЙЛА: js/vendor/nostr-tools.js'); ok = false; }
else {
  const vs = fs.readFileSync(vendor, 'utf8');
  if (!/SimplePool/.test(vs) || !/NostrTools/.test(vs)) { console.log('VENDOR: в бандле нет NostrTools/SimplePool'); ok = false; }
  console.log('nostr-tools.js:', (fs.statSync(vendor).size / 1024).toFixed(1), 'КБ');
}
for (const f of ['js/patterns.js', 'js/online.js']) {
  const s = fs.readFileSync(path.join(WWW, f), 'utf8');
  if (/https?:\/\//.test(s)) { console.log('ВНЕШНИЙ URL В', f); ok = false; }
}
const onlineSrc = fs.readFileSync(path.join(WWW, 'js', 'online.js'), 'utf8');
if (!/wss:\/\/nos\.lol/.test(onlineSrc) || !/cs2tycoon-lb-v1/.test(onlineSrc) || !/30078/.test(onlineSrc)) {
  console.log('ONLINE: не найдены релеи/тег d/kind 30078'); ok = false;
}

// 6. наличие ключевых файлов
for (const f of ['CS2 Case Tycoon.exe', 'www/index.html', 'www/js/ach.js', 'www/js/main.js',
  'www/js/patterns.js', 'www/js/online.js', 'www/js/vendor/nostr-tools.js',
  'www/js/medals_data.js', 'www/js/walls_data.js', 'www/data/medals.json', 'www/data/walls.json',
  'icon.ico', 'ЧИТАЙ_МЕНЯ.txt']) {
  if (!fs.existsSync(path.join(REL, f))) { console.log('НЕТ ФАЙЛА:', f); ok = false; }
}
const readmeTxt = fs.existsSync(path.join(REL, 'ЧИТАЙ_МЕНЯ.txt')) ? fs.readFileSync(path.join(REL, 'ЧИТАЙ_МЕНЯ.txt'), 'utf8') : '';
for (const needle of ['ПАТТЕРНЫ', '000001', 'РЕЙТИНГ', 'v3.7']) {
  if (!readmeTxt.includes(needle)) { console.log('ЧИТАЙ_МЕНЯ.txt: нет упоминания', needle); ok = false; }
}
scanSecret('CS2 Case Tycoon/ЧИТАЙ_МЕНЯ.txt', readmeTxt);

// 7. ассеты медалей и фонов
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

// 8. звания и ключи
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

// 9. сайт для GitHub Pages (site/index.html, site/style.css; site/play — после build/build_site.js)
const SITE = path.join(ROOT, 'site');
if (!fs.existsSync(path.join(SITE, 'index.html')) || !fs.existsSync(path.join(SITE, 'style.css'))) {
  console.log('САЙТ: нет site/index.html или site/style.css'); ok = false;
} else {
  const siteHtml = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  if (!siteHtml.includes(VERSION)) { console.log('САЙТ: нет версии', VERSION); ok = false; }
  if (!siteHtml.includes('play/')) { console.log('САЙТ: нет ссылки на play/'); ok = false; }
  const playIndex = path.join(SITE, 'play', 'index.html');
  if (fs.existsSync(playIndex)) {
    const a = fs.readFileSync(path.join(ROOT, 'www', 'index.html'));
    const b = fs.readFileSync(playIndex);
    if (!a.equals(b)) { console.log('САЙТ: site/play/index.html не совпадает с www/index.html — пересобери build_site.js'); ok = false; }
    console.log('site/play собран: да');
  } else {
    console.log('site/play не собран (запусти node build/build_site.js)');
  }
  // ссылки сайта на ассеты play/ должны существовать после сборки
  if (fs.existsSync(playIndex)) {
    const refs = [...siteHtml.matchAll(/(?:src|href)="(play\/[^"]+)"/g)].map(m => m[1]).filter(u => !u.endsWith('/'));
    for (const r of refs) {
      const p = path.join(SITE, r.split('/').map(decodeURIComponent).join(path.sep));
      if (!fs.existsSync(p)) { console.log('САЙТ: нет файла', r); ok = false; }
    }
    console.log('ссылок сайта на play/-ассеты проверено:', refs.length);
  }
}

console.log('всё на месте:', ok);
process.exit(ok ? 0 : 1);
