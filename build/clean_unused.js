/* Удаляет картинки без ссылок. Дубликаты (chmkeychain/grfgraffiti/ptcpatch/pincollectible)
   и папку img/img с PNG-версиями — safe: те же предметы уже есть под рабочими именами. */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const list = JSON.parse(fs.readFileSync(path.join(__dirname, 'unused_images.json'), 'utf8'));

let removed = 0, bytes = 0;
for (const rel of list) {
  const p = path.join(IMG, rel);
  try {
    bytes += fs.statSync(p).size;
    fs.unlinkSync(p);
    removed++;
  } catch (e) { console.log('не удалось:', rel, e.message); }
}
/* чистим опустевшую папку img/img */
const dupDir = path.join(IMG, 'img');
try {
  if (fs.existsSync(dupDir) && fs.readdirSync(dupDir).length === 0) fs.rmdirSync(dupDir);
  else if (fs.existsSync(dupDir) && fs.readdirSync(dupDir).length === 0) fs.rmSync(dupDir);
} catch (e) {}

console.log('удалено файлов:', removed);
console.log('освобождено:', (bytes / 1048576).toFixed(1), 'МБ');

/* сколько осталось */
let left = 0, size = 0;
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else { left++; size += fs.statSync(f).size; }
  }
})(IMG);
console.log('осталось картинок:', left, '·', (size / 1048576).toFixed(1), 'МБ');
