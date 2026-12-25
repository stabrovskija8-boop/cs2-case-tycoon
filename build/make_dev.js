/* Сборка версии разработчика.
   1. Берёт секретный ключ администратора из build/dev_secret.json
      (файл в .gitignore; если его нет — создаёт новый и сохраняет).
   2. Сверяет, что публичный ключ совпадает с ADMIN_PUB в www/js/online.js.
   3. Копирует готовую релизную папку "CS2 Case Tycoon/" в "CS2 Case Tycoon Dev/"
      и подменяет только www/js/devmode.js на ключ разработчика.
   4. Собирает архив build/release/CS2-Case-Tycoon-v3.7-dev-win64.zip
      (только для личного использования — НЕ выкладывать в релизы!).

   Запуск: node build/make_dev.js [--no-zip]
   Сначала должна быть собрана обычная версия: node build/package.js */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const REL = path.join(ROOT, 'CS2 Case Tycoon');
const DEV = path.join(ROOT, 'CS2 Case Tycoon Dev');
const SECRET = path.join(__dirname, 'dev_secret.json');
const VERSION = 'v3.7';
const ZIP_OUT = path.join(__dirname, 'release', `CS2-Case-Tycoon-${VERSION}-dev-win64.zip`);
const NO_ZIP = process.argv.includes('--no-zip');

function fail(msg) { console.log('ОШИБКА: ' + msg); process.exit(1); }

if (!fs.existsSync(REL)) fail('нет папки "CS2 Case Tycoon" — сначала запусти node build/package.js');

// 1. ключ администратора
let sec = null;
if (fs.existsSync(SECRET)) {
  try { sec = JSON.parse(fs.readFileSync(SECRET, 'utf8')); } catch (e) { fail('build/dev_secret.json повреждён: ' + e.message); }
} else {
  let nt;
  try { nt = require(path.join(__dirname, 'bgrm', 'node_modules', 'nostr-tools')); }
  catch (e) { fail('нет build/bgrm/node_modules/nostr-tools — не могу создать ключ'); }
  const sk = nt.generateSecretKey();
  sec = { sk: Buffer.from(sk).toString('hex'), pub: nt.getPublicKey(sk), created: new Date().toISOString() };
  fs.writeFileSync(SECRET, JSON.stringify(sec, null, 2) + '\n', 'utf8');
  console.log('создан новый ключ администратора: build/dev_secret.json');
}
const skHex = String(sec && sec.sk || '').trim().toLowerCase();
if (!/^[0-9a-f]{64}$/.test(skHex)) fail('в build/dev_secret.json нет корректного sk (64 hex-символа)');

// 2. сверяем публичный ключ с тем, что зашит в игру
const onlineSrc = fs.readFileSync(path.join(ROOT, 'www', 'js', 'online.js'), 'utf8');
const m = onlineSrc.match(/const ADMIN_PUB = '([0-9a-f]{64})'/);
if (!m) fail('в www/js/online.js не найден ADMIN_PUB');
let derivPub = '';
try {
  const nt = require(path.join(__dirname, 'bgrm', 'node_modules', 'nostr-tools'));
  derivPub = nt.getPublicKey(Uint8Array.from(Buffer.from(skHex, 'hex')));
} catch (e) { fail('не удалось вычислить публичный ключ: ' + e.message); }
if (derivPub !== m[1]) {
  fail('ключ в build/dev_secret.json не совпадает с ADMIN_PUB в игре\n  из секрета: ' + derivPub + '\n  в игре:     ' + m[1]);
}

// 3. предохранитель: в публичной сборке не должно быть секрета
const pubDevMode = path.join(REL, 'www', 'js', 'devmode.js');
if (!fs.existsSync(pubDevMode)) fail('в "CS2 Case Tycoon/www/js/devmode.js" нет заглушки — пересобери node build/package.js');
const pubStub = fs.readFileSync(pubDevMode, 'utf8');
if (pubStub.includes(skHex) || !/GAME_DEV\s*=\s*null/.test(pubStub)) {
  fail('публичная сборка "CS2 Case Tycoon/www/js/devmode.js" повреждена (там не заглушка) — пересобери node build/package.js');
}

// 4. копируем релизную папку и подменяем devmode.js
if (fs.existsSync(DEV)) fs.rmSync(DEV, { recursive: true, force: true });
fs.cpSync(REL, DEV, { recursive: true });
const devFile = path.join(DEV, 'www', 'js', 'devmode.js');
fs.writeFileSync(devFile, `/* Версия разработчика: ключ подписи администратора.\n   ТОЛЬКО ДЛЯ ЛИЧНОГО ИСПОЛЬЗОВАНИЯ — не выкладывать и не передавать.\n   Этот файл подменяет собой публичную заглушку www/js/devmode.js. */\nwindow.GAME_DEV = { build: 'dev', sk: '${skHex}' };\n`, 'utf8');

/* 4.1. защита от кэша WebView2: у публичной и dev-сборки один origin
   https://game.local, поэтому devmode.js подключается с отдельным адресом
   (иначе браузер может отдать закэшированную публичную заглушку GAME_DEV = null). */
const devIndex = path.join(DEV, 'www', 'index.html');
let devIndexSrc = fs.readFileSync(devIndex, 'utf8');
if (!devIndexSrc.includes('js/devmode.js')) fail('в "CS2 Case Tycoon Dev/www/index.html" не найден js/devmode.js');
devIndexSrc = devIndexSrc.replace(/(<script\s+src=")js\/devmode\.js(")/, '$1js/devmode.js?build=dev$2');
fs.writeFileSync(devIndex, devIndexSrc, 'utf8');

let files = 0, bytes = 0;
(function walk(p) {
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const f = path.join(p, e.name);
    if (e.isDirectory()) walk(f); else { files++; bytes += fs.statSync(f).size; }
  }
})(DEV);
console.log('Dev-сборка готова:', DEV);
console.log('  файлов:', files, '· размер:', (bytes / 1024 / 1024).toFixed(1), 'МБ');
console.log('  ADMIN_PUB:', m[1]);
console.log('  ключ записан в www/js/devmode.js (в публичной сборке его нет)');

// 5. личный архив (не публикуется)
if (!NO_ZIP) {
  fs.mkdirSync(path.dirname(ZIP_OUT), { recursive: true });
  zipDir(DEV, ZIP_OUT, 'CS2 Case Tycoon Dev');
  console.log('  архив для личного использования:', ZIP_OUT, (fs.statSync(ZIP_OUT).size / 1024 / 1024).toFixed(1), 'МБ');
}

/* минимальный zip (deflate) с UTF-8 именами — как в build/make_zip.js */
function zipDir(SRC, OUT, BASE) {
  const list = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.isFile()) list.push(p);
    }
  })(SRC);
  const out = fs.openSync(OUT, 'w');
  const central = [];
  let offset = 0;
  const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() / 2)) & 0xffff;
  const dosDate = (d) => (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;
  function crc32(buf) {
    let c, crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = (crc ^ buf[i]) & 0xff;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
      crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  for (const file of list) {
    const name = BASE + '/' + path.relative(SRC, file).split(path.sep).join('/');
    const nameBuf = Buffer.from(name, 'utf8');
    const data = fs.readFileSync(file);
    const crc = crc32(data);
    const comp = zlib.deflateRawSync(data, { level: 6 });
    const useDeflate = comp.length < data.length;
    const body = useDeflate ? comp : data;
    const method = useDeflate ? 8 : 0;
    const st = fs.statSync(file);
    const t = dosTime(st.mtime), d = dosDate(st.mtime);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(t, 10);
    local.writeUInt16LE(d, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    fs.writeSync(out, local);
    fs.writeSync(out, nameBuf);
    fs.writeSync(out, body);
    central.push({ nameBuf, crc, csize: body.length, usize: data.length, method, t, d, offset });
    offset += 30 + nameBuf.length + body.length;
  }
  const cdStart = offset;
  for (const e of central) {
    const h = Buffer.alloc(46);
    h.writeUInt32LE(0x02014b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(20, 6);
    h.writeUInt16LE(0x0800, 8);
    h.writeUInt16LE(e.method, 10);
    h.writeUInt16LE(e.t, 12);
    h.writeUInt16LE(e.d, 14);
    h.writeUInt32LE(e.crc, 16);
    h.writeUInt32LE(e.csize, 20);
    h.writeUInt32LE(e.usize, 24);
    h.writeUInt16LE(e.nameBuf.length, 28);
    h.writeUInt16LE(0, 30);
    h.writeUInt16LE(0, 32);
    h.writeUInt16LE(0, 34);
    h.writeUInt16LE(0, 36);
    h.writeUInt32LE(0, 38);
    h.writeUInt32LE(e.offset, 42);
    fs.writeSync(out, h);
    fs.writeSync(out, e.nameBuf);
    offset += 46 + e.nameBuf.length;
  }
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(central.length, 8);
  eocd.writeUInt16LE(central.length, 10);
  eocd.writeUInt32LE(offset - cdStart, 12);
  eocd.writeUInt32LE(cdStart, 16);
  fs.writeSync(out, eocd);
  fs.closeSync(out);
}
