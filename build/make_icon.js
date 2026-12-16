/* Иконка приложения: .ico с несколькими размерами (PNG внутри) */
const fs = require('fs');
const path = require('path');
const sharp = require('C:/Users/user/AppData/Local/Temp/node_modules/sharp');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets', 'img', 'crate-4880.png'); // кейс «Революция»
const OUT = path.join(ROOT, 'build', 'app.ico');

const SIZES = [256, 128, 64, 48, 32, 16];

(async () => {
  const base = await sharp(SRC).resize(220, 220, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  const pngs = [];
  for (const s of SIZES) {
    // подложка с закруглением и градиентом
    const bg = Buffer.from(
      `<svg width="${s}" height="${s}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#1d2331"/>
            <stop offset="1" stop-color="#0b0e14"/>
          </linearGradient>
        </defs>
        <rect width="${s}" height="${s}" rx="${Math.round(s * 0.22)}" fill="url(#g)"/>
        <rect x="${s * 0.04}" y="${s * 0.04}" width="${s * 0.92}" height="${s * 0.92}" rx="${Math.round(s * 0.19)}"
              fill="none" stroke="#ffb020" stroke-opacity="0.55" stroke-width="${Math.max(1, s * 0.02)}"/>
      </svg>`);
    const inner = await sharp(base).resize(Math.round(s * 0.78), Math.round(s * 0.78), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    const png = await sharp(bg)
      .composite([{ input: inner, gravity: 'center' }])
      .png()
      .toBuffer();
    pngs.push({ size: s, data: png });
  }

  // собираем ICO
  const count = pngs.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const dirEntries = [];
  let offset = 6 + count * 16;
  for (const p of pngs) {
    const e = Buffer.alloc(16);
    e.writeUInt8(p.size >= 256 ? 0 : p.size, 0);
    e.writeUInt8(p.size >= 256 ? 0 : p.size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(p.data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += p.data.length;
    dirEntries.push(e);
  }

  const out = Buffer.concat([header, ...dirEntries, ...pngs.map(p => p.data)]);
  fs.writeFileSync(OUT, out);
  console.log('иконка:', OUT, (out.length / 1024).toFixed(1), 'КБ');
})();
