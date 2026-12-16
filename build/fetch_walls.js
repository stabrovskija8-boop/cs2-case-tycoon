/* качает арт CS2 со Steam CDN, режет в панорамы 1280x420 и собирает walls.json */
const https = require('https');
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'www', 'assets', 'img', 'walls');

function get(u, binary) {
  return new Promise((res, rej) => {
    const req = https.get(u, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': '*/*' } }, r => {
      // редиректы
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
        get(r.headers.location, binary).then(res, rej); return;
      }
      if (r.statusCode !== 200) { rej(new Error(r.statusCode + ' ' + u)); return; }
      const chunks = [];
      r.on('data', c => chunks.push(c));
      r.on('end', () => res(binary ? Buffer.concat(chunks) : Buffer.concat(chunks).toString('utf8')));
    });
    req.on('error', rej);
    req.setTimeout(30000, () => { req.destroy(new Error('timeout')); });
  });
}

(async () => {
  fs.mkdirSync(DIR, { recursive: true });

  // 1. список скриншотов CS2 из Steam
  const raw = await get('https://store.steampowered.com/api/appdetails?appids=730&l=english');
  const json = JSON.parse(raw);
  const d = json['730'] && json['730'].data;
  const shots = (d && d.screenshots) || [];
  console.log('скриншотов:', shots.length);

  const meta = [
    // library hero и capsule — отдельные широкие картинки
    { file: 'cs2-hero', url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_hero.jpg', name: 'CS2' },
    { file: 'cs2-capsule', url: 'https://cdn.cloudflare.steamstatic.com/steam/apps/730/capsule_616x353.jpg', name: 'CS2 Classic' },
  ];
  shots.slice(0, 14).forEach((s, i) => meta.push({ file: 'shot-' + (i + 1), url: s.path_full, name: '' }));

  const out = [];
  let n = 0;
  for (const m of meta) {
    const dest = path.join(DIR, m.file + '.webp');
    try {
      if (!fs.existsSync(dest)) {
        const buf = await get(m.url, true);
        await sharp(buf)
          .resize(1280, 440, { fit: 'cover', position: 'centre' })
          .webp({ quality: 82, effort: 5 })
          .toFile(dest);
      }
      out.push({ file: m.file + '.webp', name: m.name, w: 1280, h: 440 });
      n++;
      console.log(' ok', m.file);
    } catch (e) {
      console.log(' fail', m.file, e.message);
    }
  }

  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'walls.json'), JSON.stringify(out, null, 0), 'utf8');
  console.log('готово', n, 'фонов');
})();
