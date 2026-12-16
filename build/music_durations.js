/* Считает длительность обрезанных mp3 по кадрам и пишет её в music_tracks.json.
   Браузер не может вычислить duration: при обрезке мы убрали заголовки с метаданными. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'www', 'assets', 'sounds', 'music');
const MAN = path.join(ROOT, 'www', 'data', 'music_tracks.json');

const BR_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0];
const BR_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
const SR_V1 = [44100, 48000, 32000, 0];
const SR_V2 = [22050, 24000, 16000, 0];
const SR_V25 = [11025, 12000, 8000, 0];

function parseFrame(b, i) {
  if (b[i] !== 0xFF || (b[i + 1] & 0xE0) !== 0xE0) return null;
  const verBits = (b[i + 1] >> 3) & 3;
  const layer = (b[i + 1] >> 1) & 3;
  if (layer !== 1) return null;
  const brIdx = (b[i + 2] >> 4) & 15;
  const srIdx = (b[i + 2] >> 2) & 3;
  const pad = (b[i + 2] >> 1) & 1;
  if (brIdx === 0 || brIdx === 15) return null;
  const isV1 = verBits === 3;
  const bitrate = (isV1 ? BR_V1 : BR_V2)[brIdx] * 1000;
  const sr = (isV1 ? SR_V1 : verBits === 2 ? SR_V2 : SR_V25)[srIdx];
  if (!bitrate || !sr) return null;
  const samplesPerFrame = isV1 ? 1152 : 576;
  const size = Math.floor((samplesPerFrame / 8) * bitrate / sr) + pad;
  return { size, dur: samplesPerFrame / sr };
}

function duration(file) {
  const b = fs.readFileSync(file);
  let i = 0, total = 0, frames = 0;
  while (i < b.length - 4) {
    const f = parseFrame(b, i);
    if (!f) { i++; continue; }
    total += f.dur;
    frames++;
    i += f.size;
  }
  return { dur: total, frames, bytes: b.length };
}

const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
let missing = 0;
for (const t of man) {
  const p = path.join(DIR, t.file);
  if (!fs.existsSync(p)) { missing++; continue; }
  const d = duration(p);
  t.dur = Math.round(d.dur * 10) / 10;
  t.frames = d.frames;
}
fs.writeFileSync(MAN, JSON.stringify(man));
fs.copyFileSync(MAN, path.join(ROOT, 'data', 'music_tracks.json'));
console.log('файлов без mp3:', missing);
man.slice(0, 6).forEach(t => console.log(' ', t.file, t.dur + 's', t.frames + ' кадров'));
const durs = man.map(t => t.dur || 0);
console.log('длительности:', Math.min(...durs), '—', Math.max(...durs), 'сек | средняя',
  (durs.reduce((a, b) => a + b, 0) / durs.length).toFixed(1));
