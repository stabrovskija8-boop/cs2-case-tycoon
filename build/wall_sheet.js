const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');
const DIR = path.join(__dirname, '..', 'www', 'assets', 'img', 'walls');

(async () => {
  const files = fs.readdirSync(DIR).filter(f => /\.webp$/.test(f)).sort();
  const CELL_W = 300, CELL_H = 110, COLS = 4;
  const rows = Math.ceil(files.length / COLS);
  const comps = [];
  for (let i = 0; i < files.length; i++) {
    const buf = await sharp(path.join(DIR, files[i])).resize(CELL_W, CELL_H, { fit: 'cover' }).png().toBuffer();
    comps.push({
      input: buf,
      left: (i % COLS) * (CELL_W + 6) + 6,
      top: Math.floor(i / COLS) * (CELL_H + 6) + 6,
    });
  }
  await sharp({ create: { width: COLS * (CELL_W + 6) + 6, height: rows * (CELL_H + 6) + 6, channels: 4, background: '#101419' } })
    .composite(comps)
    .png()
    .toFile(path.join(__dirname, 'wall_sheet.png'));
  console.log('ok', files.length, files.join(' '));
})();
