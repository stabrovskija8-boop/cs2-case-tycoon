/* Оптимизация картинок: PNG -> WebP (одна папка thumbs) */
const fs = require('fs');
const path = require('path');
const sharp = require('C:/Users/user/AppData/Local/Temp/node_modules/sharp');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets', 'img');
const DST = path.join(ROOT, 'www', 'assets', 'img');
fs.mkdirSync(DST, { recursive: true });

async function main() {
  const files = fs.readdirSync(SRC).filter(f => f.endsWith('.png'));
  console.log('файлов:', files.length);
  let done = 0, saved = 0;
  const queue = files.slice();
  async function worker() {
    while (queue.length) {
      const f = queue.shift();
      const out = path.join(DST, f.replace(/\.png$/, '.webp'));
      try {
        const st = fs.statSync(path.join(SRC, f));
        if (!fs.existsSync(out)) {
          await sharp(path.join(SRC, f))
            .resize({ width: 320, height: 240, fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 82, effort: 4 })
            .toFile(out);
          saved += st.size - fs.statSync(out).size;
        }
        done++;
        if (done % 200 === 0) console.log('  ', done, '/', files.length);
      } catch (e) {
        console.log('ERR', f, e.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 12 }, worker));
  const sum = fs.readdirSync(DST).reduce((s, f) => s + fs.statSync(path.join(DST, f)).size, 0);
  console.log('готово, вес webp:', (sum / 1024 / 1024).toFixed(1), 'МБ');
}

main();
