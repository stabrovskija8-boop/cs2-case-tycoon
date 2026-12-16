/* пережимает скачанные медали в webp 128px и правит medals.json */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'www', 'assets', 'img', 'medals');
const JSONP = path.join(ROOT, 'www', 'data', 'medals.json');

(async () => {
  const files = fs.readdirSync(DIR).filter(f => /\.(png|webp)$/i.test(f));
  let before = 0, after = 0;
  for (const f of files) {
    const p = path.join(DIR, f);
    const src = fs.readFileSync(p);
    before += src.length;
    const out = await sharp(src)
      .resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 88, alphaQuality: 92, effort: 6 })
      .toBuffer();
    after += out.length;
    const nf = path.join(DIR, f.replace(/\.png$/i, '.webp'));
    fs.writeFileSync(nf, out);
    if (nf !== p) fs.unlinkSync(p);
  }
  // правим ссылки в json
  const data = JSON.parse(fs.readFileSync(JSONP, 'utf8'));
  for (const m of data) m.img = m.img.replace(/\.png$/i, '.webp');
  fs.writeFileSync(JSONP, JSON.stringify(data), 'utf8');
  console.log('файлов:', files.length);
  console.log('было МБ:', (before / 1048576).toFixed(1), '→ стало:', (after / 1048576).toFixed(1));
})();
