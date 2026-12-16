/* Обрезает mp3 без перекодирования: скипает ID3v2 и копирует кадры.
   Берёт «середину» трека, чтобы попал припев/основная тема. */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'www', 'assets', 'sounds', 'music');
const TARGET_SEC = 46;

const BR_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BR_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SR_V1 = [44100, 48000, 32000, 0];
const SR_V2 = [22050, 24000, 16000, 0];
const SR_V25 = [11025, 12000, 8000, 0];

function parseFrame(b, i) {
  if (b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) return null;
  const verBits = (b[i + 1] >> 3) & 3;   // 3=MPEG1, 2=MPEG2, 0=MPEG2.5
  const layer = (b[i + 1] >> 1) & 3;     // 1 = Layer III
  if (layer !== 1) return null;
  const brIdx = (b[i + 2] >> 4) & 15;
  const srIdx = (b[i + 2] >> 2) & 3;
  const pad = (b[i + 2] >> 1) & 1;
  const chanMode = (b[i + 3] >> 6) & 3;
  if (brIdx === 0 || brIdx === 15) return null;
  const isV1 = verBits === 3;
  const bitrate = (isV1 ? BR_V1 : BR_V2)[brIdx] * 1000;
  const sr = (isV1 ? SR_V1 : verBits === 2 ? SR_V2 : SR_V25)[srIdx];
  if (!bitrate || !sr) return null;
  const samplesPerFrame = isV1 ? 1152 : 576;
  const size = Math.floor((samplesPerFrame / 8) * bitrate / sr) + pad;
  return { size, dur: samplesPerFrame / sr };
}

function trimOne(file) {
  const b = fs.readFileSync(file);
  let start = 0;
  if (b.slice(0, 3).toString('latin1') === 'ID3') {
    const sz = ((b[6] & 0x7f) << 21) | ((b[7] & 0x7f) << 14) | ((b[8] & 0x7f) << 7) | (b[9] & 0x7f);
    start = 10 + sz;
  }
  // индекс кадров
  const frames = [];
  let i = start, total = 0;
  while (i < b.length - 4) {
    const f = parseFrame(b, i);
    if (!f) { i++; continue; }
    frames.push({ off: i, size: f.size, dur: f.dur });
    total += f.dur;
    i += f.size;
  }
  if (!frames.length) { console.log('  нет кадров', path.basename(file)); return 0; }

  // начинаем с 35% трека, чтобы попасть в развивающуюся часть
  let t = 0, first = 0;
  const startAt = total * 0.35;
  for (let k = 0; k < frames.length; k++) {
    if (t >= startAt) { first = k; break; }
    t += frames[k].dur;
  }
  let acc = 0, last = first;
  for (let k = first; k < frames.length; k++) {
    if (acc >= TARGET_SEC) { last = k; break; }
    acc += frames[k].dur;
    last = k + 1;
  }
  if (last <= first) return 0;

  const outParts = [b.slice(frames[first].off, frames[last - 1].off + frames[last - 1].size)];
  const out = Buffer.concat(outParts);
  const newFile = file.replace(/\.mp3$/, '.mp3');
  fs.writeFileSync(newFile, out);
  return { dur: acc, size: out.length };
}

let totalBefore = 0, totalAfter = 0, n = 0;
for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.mp3'))) {
  const p = path.join(DIR, f);
  const before = fs.statSync(p).size;
  const r = trimOne(p);
  if (!r) continue;
  const after = fs.statSync(p).size;
  totalBefore += before; totalAfter += after; n++;
  console.log(' ', f, (before / 1048576).toFixed(1) + '→' + (after / 1048576).toFixed(1) + 'MB', r.dur.toFixed(0) + 's');
}
console.log('итого:', n, 'файлов,', (totalBefore / 1048576).toFixed(1), '→', (totalAfter / 1048576).toFixed(1), 'МБ');
