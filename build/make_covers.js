const path = require('path');
const sharp = require(process.env.LOCALAPPDATA.replace(/\\/g, '/') + '/Temp/node_modules/sharp');

const SRC = 'C:/Users/user/Desktop/кейсы/build/cut';
const OUT = 'C:/Users/user/Desktop/кейсы/www/assets/img';

const JOBS = [
  { src: 'bw-case.png', out: 'crate-9101.webp' },
  { src: 'neon-case.png', out: 'crate-9102.webp' },
  { src: 'bw-key.png', out: 'key-9101.webp' },
  { src: 'neon-key.png', out: 'key-9102.webp' },
];

(async () => {
  for (const j of JOBS) {
    const buf = await sharp(path.join(SRC, j.src))
      .trim({ threshold: 8 })
      .resize({ width: 760, height: 560, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({ top: 16, bottom: 16, left: 16, right: 16, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 90, alphaQuality: 100 })
      .toBuffer();
    require('fs').writeFileSync(path.join(OUT, j.out), buf);
    const m = await sharp(buf).metadata();
    console.log(j.out, m.width + 'x' + m.height, Math.round(buf.length / 1024) + ' KB');
  }
})();
