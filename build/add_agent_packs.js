/* Добавляет в containers.json три набора агентов (по коллекциям).
   В CS2 отдельных капсул с агентами нет, поэтому набор — наша сборка:
   агенты одной операции + сгенерированная обложка. */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'www', 'data');
const IMG = path.join(ROOT, 'www', 'assets', 'img');

const agents = JSON.parse(fs.readFileSync(path.join(DATA, 'agents.json'), 'utf8'));
const contFile = path.join(DATA, 'containers.json');
const cont = JSON.parse(fs.readFileSync(contFile, 'utf8'));

/* редкость агента -> ключ редкости в игре (цвета совпадают) */
const AG_RAR = {
  'Отличившийся': { key: 'milspec', ord: 2 },
  'Исключительный': { key: 'restricted', ord: 3 },
  'Превосходный': { key: 'classified', ord: 4 },
  'Мастер': { key: 'covert', ord: 5 },
};

const SETS = [
  { coll: 'Shattered Web Agents', id: 'crate-9001', n: 'Набор агентов «Сломанная сеть»', date: '2019/11/18' },
  { coll: 'Broken Fang Agents', id: 'crate-9002', n: 'Набор агентов «Сломанный клык»', date: '2020/12/03' },
  { coll: 'Operation Riptide Agents', id: 'crate-9003', n: 'Набор агентов «Прилив»', date: '2021/09/22' },
];

const PAYOUT = 1.15;
const priceFromEv = ev => Math.max(10, Math.min(999999, Math.round((ev / PAYOUT) / 5) * 5));

/* обложка: тёмный градиент + агент справа + золотая рамка */
async function cover(agentImg, outFile) {
  const W = 480, H = 360;
  const bg = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#1a2130"/>
          <stop offset="0.55" stop-color="#0f151e"/>
          <stop offset="1" stop-color="#070a0f"/>
        </linearGradient>
        <radialGradient id="glow" cx="0.68" cy="0.42" r="0.55">
          <stop offset="0" stop-color="#ffb020" stop-opacity="0.30"/>
          <stop offset="1" stop-color="#ffb020" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#g)"/>
      <rect width="${W}" height="${H}" fill="url(#glow)"/>
      <g stroke="#ffffff" stroke-opacity="0.035" stroke-width="14">
        <path d="M-60 300 L300 -60"/><path d="M-20 360 L340 0"/><path d="M60 400 L400 40"/>
      </g>
      <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="16" fill="none"
            stroke="#ffb020" stroke-opacity="0.35" stroke-width="3"/>
    </svg>`);

  const cut = await sharp(path.join(IMG, agentImg))
    .resize({ height: Math.round(H * 0.94), fit: 'inside', withoutEnlargement: false })
    .toBuffer();

  await sharp(bg)
    .composite([{ input: cut, gravity: 'east', left: 0, top: 0 }])
    .webp({ quality: 86, effort: 4 })
    .toFile(outFile);
}

(async () => {
  /* убираем прошлые версии, чтобы пересобирать без дублей */
  cont.items = cont.items.filter(x => !SETS.some(s => s.id === x.id));

  for (const set of SETS) {
    const list = agents.filter(a => a.coll === set.coll);
    if (!list.length) { console.log('нет агентов для', set.coll); continue; }

    const groups = new Map();
    for (const a of list) {
      const g = AG_RAR[a.rar];
      if (!g) continue;
      if (!groups.has(g.key)) groups.set(g.key, new Set());
      groups.get(g.key).add(a.id);
    }
    const present = [...groups.keys()].sort((a, b) => (AG_RAR_ORD(b)) - (AG_RAR_ORD(a)));
    function AG_RAR_ORD(k) { return Object.values(AG_RAR).find(v => v.key === k).ord; }

    /* мягкая лестница: редкие агенты реже, но не в разы */
    const raw = present.map((r, i) => ({ r, w: groups.get(r).size * Math.pow(0.55, i) }));
    const rawSum = raw.reduce((s, x) => s + x.w, 0);
    const pool = raw.map(x => ({
      r: x.r, w: +(x.w / rawSum).toFixed(5), items: [...groups.get(x.r)],
    }));

    const byId = new Map(list.map(a => [a.id, a]));
    const allVals = pool.flatMap(g => g.items.map(id => (byId.get(id) || {}).p || 0)).filter(Boolean).sort((a, b) => a - b);
    const med = allVals[(allVals.length / 2) | 0] || 0;
    const cap = med ? med * 14 : Infinity;
    let ev = 0;
    for (const g of pool) {
      const vals = g.items.map(id => Math.min((byId.get(id) || {}).p || 0, cap)).filter(Boolean);
      if (!vals.length) continue;
      ev += g.w * (vals.reduce((a, b) => a + b, 0) / vals.length);
    }

    const count = pool.reduce((s, g) => s + g.items.length, 0);
    const item = {
      id: set.id, n: set.n, en: set.n, kind: 'agent', label: 'Набор агентов', type: 'Agent Pack',
      date: set.date, img: set.id + '.webp', p: priceFromEv(ev), ev: Math.round(ev), count, pool,
    };
    cont.items.push(item);
    console.log(set.n, '| агентов:', count, '| EV', item.ev, '| цена', item.p, '₽');

    const best = list.slice().sort((a, b) => b.p - a.p)[0];
    await cover(best.img, path.join(IMG, set.id + '.webp'));
  }

  cont.version = 4;
  cont.generated = new Date().toISOString();
  fs.writeFileSync(contFile, JSON.stringify(cont), 'utf8');
  fs.writeFileSync(path.join(ROOT, 'data', 'containers.json'), JSON.stringify(cont), 'utf8');
  console.log('итого контейнеров:', cont.items.length);
  const kinds = {};
  cont.items.forEach(x => { kinds[x.kind] = (kinds[x.kind] || 0) + 1; });
  console.log(JSON.stringify(kinds));
})();
