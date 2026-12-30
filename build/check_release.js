/* Проверка релизной сборки: данные, музыка, порядок скриптов, отсутствие внешних ссылок,
   версия v3.7, новые модули (паттерны, рейтинг Nostr, одноразовые коды, dev-версия), сайт для GitHub Pages */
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
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1].split('?')[0]);
console.log('скрипты:', scripts.join(' > '));
for (const need of ['js/icons.js', 'js/patterns.js', 'js/devmode.js', 'js/core.js', 'js/medals_data.js', 'js/walls_data.js',
  'js/ach.js', 'js/vendor/nostr-tools.js', 'js/online.js', 'js/pages.js', 'js/main.js']) {
  if (!scripts.includes(need)) { console.log('НЕТ СКРИПТА:', need); ok = false; }
}
const before = (a, b, msg) => {
  const ia = scripts.indexOf(a), ib = scripts.indexOf(b);
  if (ia < 0 || ib < 0 || ia > ib) { console.log('ПОРЯДОК СКРИПТОВ: ' + msg); ok = false; }
};
before('js/patterns.js', 'js/devmode.js', 'devmode.js должен идти ПОСЛЕ patterns.js');
before('js/devmode.js', 'js/core.js', 'devmode.js должен идти ДО core.js');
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
if (!/granted\s*:\s*null/.test(coreSrc)) { console.log('ДОСТУП: в core.js нет поля admin.granted в начальном состоянии'); ok = false; }

// 4a. модель доступа: публичная сборка — «простая версия» (только одноразовый код),
//     dev-версия (window.GAME_DEV) собирается build/make_dev.js и не публикуется
const devmodeSrc = fs.readFileSync(path.join(WWW, 'js', 'devmode.js'), 'utf8');
if (!/window\.GAME_DEV\s*=\s*null\s*;/.test(devmodeSrc)) {
  console.log('DEV-РЕЖИМ: в публичной сборке www/js/devmode.js должен быть заглушкой window.GAME_DEV = null'); ok = false;
}
if (/\bsk\s*:/.test(devmodeSrc) || /build\s*:\s*['"]dev['"]/.test(devmodeSrc) || /[0-9a-f]{64}/.test(devmodeSrc)) {
  console.log('DEV-РЕЖИМ: в публичной сборке www/js/devmode.js найден ключ разработчика!'); ok = false;
}
const onlineSrc = fs.readFileSync(path.join(WWW, 'js', 'online.js'), 'utf8');
if (!/const ADMIN_PUB\s*=\s*'[0-9a-f]{64}'/.test(onlineSrc)) { console.log('КОДЫ: в online.js нет ADMIN_PUB (64 hex)'); ok = false; }
if (!/const KIND_GRANT\s*=\s*30079/.test(onlineSrc)) { console.log('КОДЫ: в online.js нет KIND_GRANT = 30079'); ok = false; }
if (!/cs2tycoon-admin-v1:/.test(onlineSrc) || !/cs2tycoon-redeem-v1:/.test(onlineSrc)) { console.log('КОДЫ: в online.js нет тегов d для грантов/подтверждений'); ok = false; }
if (!/function fetchMyGrant\s*\(/.test(onlineSrc) || !/function redeemCode\s*\(/.test(onlineSrc)) { console.log('КОДЫ: в online.js нет fetchMyGrant/redeemCode'); ok = false; }
if (/['"]#p['"]\s*:\s*\[myId\]/.test(onlineSrc)) { console.log('КОДЫ: fetchMyGrant снова фильтрует по #p — релеи не индексируют тег p с числовым ID'); ok = false; }
const grantsFetch = onlineSrc.match(/async function fetchMyGrant\s*\([\s\S]*?\n  \}/);
if (!grantsFetch || !/authors:\s*\[ADMIN_PUB\]/.test(grantsFetch[0]) || !/\.filter\(\s*g\s*=>\s*g\.to === myId\s*\)/.test(grantsFetch[0])) {
  console.log('КОДЫ: fetchMyGrant должен запрашивать authors:[ADMIN_PUB] и фильтровать g.to === myId на клиенте'); ok = false;
}
if (!/const INV_MAX\s*=\s*400/.test(onlineSrc)) { console.log('РЕЙТИНГ: в online.js нет ограничения инвентаря в снапшоте (INV_MAX = 400)'); ok = false; }
if (!/GAME_DEV/.test(pagesSrc) || !/fetchMyGrant/.test(pagesSrc)) { console.log('DEV-ПАНЕЛЬ: в pages.js нет проверки GAME_DEV или авто-активации кода (fetchMyGrant)'); ok = false; }
if (!/dev-codes-card/.test(pagesSrc) || !/dev-players-card/.test(pagesSrc) || !/data-dev-grant/.test(pagesSrc)) {
  console.log('DEV-ПАНЕЛЬ: в pages.js нет карточек кодов/игроков или кнопки «Выдать доступ»'); ok = false;
}
if (!/data-dev-inv/.test(pagesSrc)) { console.log('DEV-ПАНЕЛЬ: в pages.js нет просмотра инвентаря игрока'); ok = false; }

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
for (const f of ['site/index.html', 'site/style.css', 'README.md']) {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) scanSecret(f, fs.readFileSync(p, 'utf8'));
}

// 4c. секретный ключ администратора (build/dev_secret.json) не должен попасть
//     в публичную сборку, сайт, документацию или архив релиза
let adminSk = '';
try {
  const sec = JSON.parse(fs.readFileSync(path.join(__dirname, 'dev_secret.json'), 'utf8'));
  adminSk = String(sec && sec.sk || '').trim().toLowerCase();
} catch (e) {}
if (/^[0-9a-f]{64}$/.test(adminSk)) {
  const scanSk = (label, text) => {
    if (text.toLowerCase().includes(adminSk)) { console.log('СЕКРЕТНЫЙ КЛЮЧ РАЗРАБОТЧИКА НАЙДЕН В ПУБЛИЧНОМ ФАЙЛЕ:', label); ok = false; }
  };
  const scanTree = (root, rel, exts) => {
    if (!fs.existsSync(root)) return;
    (function walk(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { walk(p); continue; }
        if (exts && !exts.test(e.name)) continue;
        scanSk(rel + path.relative(root, p).split(path.sep).join('/'), fs.readFileSync(p, 'utf8'));
      }
    })(root);
  };
  scanTree(WWW, 'www/', /\.(css|js|html|txt|json)$/i);
  scanTree(path.join(ROOT, 'site'), 'site/', /\.(css|js|html|txt|json)$/i);
  scanTree(REL, 'CS2 Case Tycoon/', /\.(css|js|html|txt|json)$/i);
  for (const f of ['README.md']) {
    const p = path.join(ROOT, f);
    if (fs.existsSync(p)) scanSk(f, fs.readFileSync(p, 'utf8'));
  }
  if (fs.existsSync(path.join(REL, 'dev_secret.json')) || fs.existsSync(path.join(REL, 'build', 'dev_secret.json'))) {
    console.log('СЕКРЕТНЫЙ КЛЮЧ: в публичной папке релиза лежит dev_secret.json'); ok = false;
  }
  console.log('секретный ключ разработчика: в публичных файлах не найден' + (ok ? '' : ' (см. выше)'));
} else {
  console.log('секретный ключ разработчика: build/dev_secret.json не найден (проверка ключа пропущена)');
}

// 5. внешние ресурсы (vendor-бандл nostr-tools содержит URL внутри кода — пропускаем)
let ext = [];
for (const dir of ['', 'css', 'js']) {
  const p = path.join(WWW, dir);
  for (const f of fs.readdirSync(p)) {
    if (!/\.(css|js|html)$/i.test(f)) continue;
    const s = fs.readFileSync(path.join(p, f), 'utf8');
    const m = s.match(/https?:\/\/[^\s'"()]+/g) || [];
    m.forEach(u => { if (!/w3\.org|incompetech|github|steamcommunity\.com/i.test(u)) ext.push(f + ' → ' + u); });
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
if (!/wss:\/\/nos\.lol/.test(onlineSrc) || !/cs2tycoon-lb-v\d+/.test(onlineSrc) || !/30078/.test(onlineSrc)) {
  console.log('ONLINE: не найдены релеи/тег d/kind 30078'); ok = false;
}

// 6. наличие ключевых файлов
for (const f of ['CS2 Case Tycoon.exe', 'www/index.html', 'www/js/ach.js', 'www/js/main.js',
  'www/js/patterns.js', 'www/js/devmode.js', 'www/js/online.js', 'www/js/vendor/nostr-tools.js',
  'www/js/medals_data.js', 'www/js/walls_data.js', 'www/data/medals.json', 'www/data/walls.json',
  'icon.ico', 'ЧИТАЙ_МЕНЯ.txt']) {
  if (!fs.existsSync(path.join(REL, f))) { console.log('НЕТ ФАЙЛА:', f); ok = false; }
}
const readmeTxt = fs.existsSync(path.join(REL, 'ЧИТАЙ_МЕНЯ.txt')) ? fs.readFileSync(path.join(REL, 'ЧИТАЙ_МЕНЯ.txt'), 'utf8') : '';
for (const needle of ['ПАТТЕРНЫ', '000001', 'РЕЙТИНГ', 'v3.7']) {
  if (!readmeTxt.includes(needle)) { console.log('ЧИТАЙ_МЕНЯ.txt: нет упоминания', needle); ok = false; }
}
for (const needle of ['ОДНОРАЗОВ', 'разработчик', 'инвентар']) {
  if (!readmeTxt.toLowerCase().includes(needle.toLowerCase())) { console.log('ЧИТАЙ_МЕНЯ.txt: нет упоминания', needle); ok = false; }
}
if (/под паролем|Пароль админки/i.test(readmeTxt)) { console.log('ЧИТАЙ_МЕНЯ.txt: остался устаревший текст про пароль админки в публичной сборке'); ok = false; }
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
  // разделы нового лендинга
  for (const id of ['hero', 'how', 'features', 'patterns', 'market', 'rating', 'access', 'shots', 'changelog', 'download', 'play', 'faq']) {
    if (!siteHtml.includes(`id="${id}"`)) { console.log('САЙТ: нет секции #' + id); ok = false; }
  }
  for (const needle of ['demo', 'lightbox', 'gallery', 'id="burger"', 'id="mnav"', 'mockCode', 'Простая версия', 'Версия разработчика', 'одноразов']) {
    if (!siteHtml.includes(needle)) { console.log('САЙТ: нет блока/слова', needle); ok = false; }
  }
  if (!/@media \(max-width:760px\)/.test(fs.readFileSync(path.join(SITE, 'style.css'), 'utf8'))) { console.log('САЙТ: в style.css нет мобильного медиа-запроса'); ok = false; }
  // скриншоты игры для сайта
  const shotDir = path.join(SITE, 'assets', 'shots');
  const shotFiles = fs.existsSync(shotDir) ? fs.readdirSync(shotDir).filter(f => /\.webp$/i.test(f)) : [];
  const needShots = ['home.webp', 'cases.webp', 'inventory.webp', 'market.webp', 'upgrade.webp', 'rating.webp', 'ach.webp', 'profile.webp'];
  for (const s of needShots) if (!shotFiles.includes(s)) { console.log('САЙТ: нет скриншота assets/shots/' + s); ok = false; }
  console.log('скриншотов сайта:', shotFiles.length);
  const playIndex = path.join(SITE, 'play', 'index.html');
  if (fs.existsSync(playIndex)) {
    const a = fs.readFileSync(path.join(ROOT, 'www', 'index.html'));
    const b = fs.readFileSync(playIndex);
    if (!a.equals(b)) { console.log('САЙТ: site/play/index.html не совпадает с www/index.html — пересобери build_site.js'); ok = false; }
    console.log('site/play собран: да');
  } else {
    console.log('site/play не собран (запусти node build/build_site.js)');
  }
  // ссылки сайта на ассеты (play/ и assets/) должны существовать
  if (fs.existsSync(playIndex)) {
    const refs = [...siteHtml.matchAll(/(?:src|href)="((?:play|assets)\/[^"]+)"/g)].map(m => m[1]).filter(u => !u.endsWith('/'));
    for (const r of refs) {
      const p = path.join(SITE, r.split('/').map(decodeURIComponent).join(path.sep));
      if (!fs.existsSync(p)) { console.log('САЙТ: нет файла', r); ok = false; }
    }
    console.log('ссылок сайта на ассеты проверено:', refs.length);
  }
  // на сайте не должно быть реальных кодов из релеев и упоминаний пароля/секрета
  for (const code of ['NH53-33SN', 'X843-8B3Z', 'TEST-7700']) {
    if (siteHtml.includes(code)) { console.log('САЙТ: на сайте реальный код из релеев', code); ok = false; }
  }
  scanSecret('site/index.html', siteHtml);
}

console.log('всё на месте:', ok);
process.exit(ok ? 0 : 1);
