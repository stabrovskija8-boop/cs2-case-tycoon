/* Скачивает 30 настоящих треков Kevin MacLeod (CC-BY) и раскладывает их по наборам */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'www', 'assets', 'sounds', 'music');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const BASE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';

fs.mkdirSync(OUT, { recursive: true });

// Отобраны вручную по настроению: динамика для CS-подобных наборов.
// CC-BY 4.0, автор Kevin MacLeod (incompetech.com).
const PICKS = [
  // [файл, feel]
  ['Killers', 'Aggressive'],
  ['Volatile Reaction', 'Intense'],
  ['Darkling', 'Dark'],
  ['Dark Fog', 'Dark'],
  ['Long Note Two', 'Dark'],
  ['Ossuary 5 - Rest', 'Eerie'],
  ['Ossuary 6 - Air', 'Eerie'],
  ['Controlled Chaos', 'Action'],
  ['Machinations', 'Action'],
  ['Rocket Power', 'Driving'],
  ['Rhinoceros', 'Driving'],
  ['Take the Lead', 'Driving'],
  ['Power Prelude', 'Epic'],
  ['Chase', 'Suspenseful'],
  ['Curse of the Scarab', 'Suspenseful'],
  ['Impact Prelude', 'Epic'],
  ['Invariance', 'Grooving'],
  ['Faster Does It', 'Grooving'],
  ['Bass Walker', 'Grooving'],
  ['Groove Grove', 'Grooving'],
  ['Cipher', 'Mysterious'],
  ['Ossuary 1 - A Beginning', 'Mysterious'],
  ['Floating Cities', 'Bright'],
  ['Deliberate Thought', 'Bright'],
  ['Nebular Focus', 'Calming'],
  ['Lightless Dawn', 'Calming'],
  ['Ice Flow', 'Calming'],
  ['Comfortable Mystery 3', 'Mysterious'],
  ['Fireflies', 'Uplifting'],
  ['Rising Game', 'Uplifting'],
];

const clean = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

(async () => {
  const manifest = [];
  let i = 0;
  for (const [title, feel] of PICKS) {
    i++;
    const url = BASE + encodeURIComponent(title + '.mp3');
    const file = 'km-' + String(i).padStart(2, '0') + '-' + clean(title) + '.mp3';
    const dest = path.join(OUT, file);
    if (!(fs.existsSync(dest) && fs.statSync(dest).size > 200000)) {
      let ok = false;
      for (let a = 0; a < 3 && !ok; a++) {
        try {
          const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(120000) });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const b = Buffer.from(await r.arrayBuffer());
          if (b.length < 200000) throw new Error('too small ' + b.length);
          fs.writeFileSync(dest, b);
          ok = true;
        } catch (e) {
          if (a === 2) console.log('  FAIL', title, e.message);
          else await new Promise(x => setTimeout(x, 800 * (a + 1)));
        }
      }
      if (!ok) continue;
    }
    const size = fs.statSync(dest).size;
    manifest.push({ file, title, feel });
    console.log('  OK', file, (size / 1048576).toFixed(1) + 'MB');
  }
  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'music_tracks.json'), JSON.stringify(manifest));
  const total = manifest.reduce((s, m) => s + fs.statSync(path.join(OUT, m.file)).size, 0);
  console.log('скачано:', manifest.length, 'треков,', (total / 1048576).toFixed(1), 'МБ');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
