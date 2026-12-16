/* Генерация обоев профиля: баннеры из рендеров скинов + градиенты.
   Запуск: node build/gen_walls_art.js */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const WALLS = path.join(IMG, 'walls');
const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'game.json'), 'utf8'));

const byId = new Map(game.items.map(i => [i.id, i]));
const byImg = new Map(game.items.map(i => [i.img, i]));

const WALLS_DEF = [
  { file: 'wall-dragon-lore',   item: 'skin-4f8d99d09ded', a: '#ff7a2f', b: '#2a0d05', name: 'Dragon Lore' },
  { file: 'wall-wild-lotus',    item: 'skin-921a5a81c48a', a: '#38d6a4', b: '#03231c', name: 'Wild Lotus' },
  { file: 'wall-gungnir',       item: 'skin-2b99573c887b', a: '#ffc94d', b: '#2a1a03', name: 'Gungnir' },
  { file: 'wall-howl',          item: 'skin-howl',         a: '#ff6b4a', b: '#2b0a06', name: 'Howl' },
  { file: 'wall-pandora',       item: 'skin-e506270deff6', a: '#b47cff', b: '#1a0f2b', name: "Pandora's Box" },
  { file: 'wall-hydroponic',    item: 'skin-cde9a27f0dd5', a: '#4dffa8', b: '#04241a', name: 'Hydroponic' },
  { file: 'wall-medusa',        item: 'skin-8af685c49feb', a: '#4dc9ff', b: '#041c2b', name: 'Medusa' },
  { file: 'wall-m9-crimson',    item: 'skin-34b5bf84f96f', a: '#ff3b4e', b: '#2b0509', name: 'Crimson Web' },
  { file: 'wall-butterfly',     item: 'skin-6c3fbb89c658', a: '#ff5470', b: '#2b0710', name: 'Butterfly Knife' },
  { file: 'wall-vice',          item: 'skin-c1ae7186f829', a: '#ff5ec4', b: '#2b0722', name: 'Vice' },
  { file: 'wall-kimono',        item: 'skin-5766610447f3', a: '#ff8a5c', b: '#2b0f06', name: 'Crimson Kimono' },
  { file: 'wall-superconductor', item: 'skin-562a47f22d9c', a: '#5cd6ff', b: '#04202b', name: 'Superconductor' },
  { file: 'wall-ultraviolet',   item: 'skin-635fbb080d7c', a: '#8a5cff', b: '#150a2b', name: 'Ultra Violent' },
  { file: 'wall-talon',         item: 'skin-0ab3baba1e98', a: '#ff9b3b', b: '#2b1403', name: 'Talon Knife' },
];

const W = 1280, H = 440;

function hex2rgb(h) {
  const v = h.replace('#', '');
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
const mix = (c1, c2, t) => c1.map((v, i) => Math.round(v + (c2[i] - v) * t));
const rgb = c => `rgb(${c[0]},${c[1]},${c[2]})`;

/* фон: тёмный градиент с цветным свечением справа + диагональная геометрия */
function bgSvg(def) {
  const A = hex2rgb(def.a), B = hex2rgb(def.b);
  const deep = [5, 7, 11];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${rgb(deep)}"/>
      <stop offset="0.5" stop-color="${rgb(mix(deep, B, 0.85))}"/>
      <stop offset="1" stop-color="${rgb(B)}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.74" cy="0.48" r="0.62">
      <stop offset="0" stop-color="${rgb(A)}" stop-opacity="0.55"/>
      <stop offset="0.4" stop-color="${rgb(A)}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${rgb(A)}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g opacity="0.55">
    <path d="M -80 0 L 310 0 L 110 ${H} L -80 ${H} Z" fill="${rgb(A)}" opacity="0.08"/>
    <path d="M 232 0 L 276 0 L 81 ${H} L 37 ${H} Z" fill="${rgb(A)}" opacity="0.55"/>
    <path d="M 316 0 L 328 0 L 133 ${H} L 121 ${H} Z" fill="${rgb(A)}" opacity="0.3"/>
    <path d="M 380 0 L 386 0 L 191 ${H} L 185 ${H} Z" fill="#ffffff" opacity="0.1"/>
  </g>
  <g stroke="#ffffff" stroke-opacity="0.035" stroke-width="1">
    ${Array.from({ length: 9 }, (_, i) => `<line x1="${i * 160}" y1="0" x2="${i * 160}" y2="${H}"/>`).join('')}
    ${Array.from({ length: 3 }, (_, i) => `<line x1="0" y1="${i * 160}" x2="${W}" y2="${i * 160}"/>`).join('')}
  </g>
</svg>`;
}

/* затемнение слева, чтобы подписи в профиле читались */
function shadeSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="lf" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#05070b" stop-opacity="0.9"/>
      <stop offset="0.45" stop-color="#05070b" stop-opacity="0.3"/>
      <stop offset="1" stop-color="#05070b" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bf" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.5" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.5"/>
    </linearGradient>
    <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
      <stop offset="0.55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.45"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#lf)"/>
  <rect width="${W}" height="${H}" fill="url(#bf)"/>
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>`;
}

(async () => {
  const bg = await sharp(Buffer.from(bgSvg(WALLS_DEF[0]))).png().toBuffer();
  const shade = await sharp(Buffer.from(shadeSvg())).png().toBuffer();

  const out = [];
  for (const def of WALLS_DEF) {
    const it = byId.get(def.item) || byImg.get(def.item);
    if (!it) throw new Error('нет предмета ' + def.item);

    const bgBuf = await sharp(Buffer.from(bgSvg(def))).png().toBuffer();

    /* рендер скина: увеличиваем с сохранением альфы */
    const skinH = 380;
    const skin = await sharp(path.join(IMG, it.img))
      .resize({ height: skinH, fit: 'inside', withoutEnlargement: false })
      .png().toBuffer();
    const sm = await sharp(skin).metadata();

    const x = Math.round(W - sm.width - 70);
    const y = Math.round((H - sm.height) / 2);

    await sharp(bgBuf)
      .composite([
        { input: skin, left: Math.max(0, x), top: Math.max(0, y) },
        { input: shade, left: 0, top: 0 },
      ])
      .webp({ quality: 88, effort: 5 })
      .toFile(path.join(WALLS, def.file + '.webp'));

    const st = fs.statSync(path.join(WALLS, def.file + '.webp'));
    out.push({ file: def.file + '.webp', name: def.name, w: W, h: H });
    console.log(def.file + '.webp', Math.round(st.size / 1024) + ' КБ');
  }

  /* дописываем в walls.json после двух базовых артов */
  const wallsJson = path.join(ROOT, 'www', 'data', 'walls.json');
  const base = [
    { file: 'cs2-hero.webp', name: 'Counter-Strike 2', w: W, h: H },
    { file: 'cs2-capsule.webp', name: 'CS2 Classic', w: W, h: H },
  ];
  fs.writeFileSync(wallsJson, JSON.stringify(base.concat(out)), 'utf8');
  console.log('готово:', out.length, '| всего в walls.json:', base.length + out.length);
})();
