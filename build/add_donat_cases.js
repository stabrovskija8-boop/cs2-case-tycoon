/* Два «донат»-кейса с обложками от пользователя.
   Дроп — дорогие предметы из РАЗНЫХ кейсов, подобранные по теме обложки:
   crate-9101 — чёрно-белый (Black Laminate / Ultraviolet / Printstream / Graphite)
   crate-9102 — неоновый (Neon Rider / Doppler / Vice / Vaporwave)
   Цена считается так же, как в economy.js: (цена+ключ)*1.17 = EV. */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'www', 'data', 'game.json');
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const items = new Map(d.items.map(i => [i.id, i]));

const PAYOUT = 1.17;
const KEY_SHARE = 0.45;

const CASES = [
  {
    id: 'crate-9101',
    n: 'zKUPAz Wallet',
    nru: 'Кошелёк zKUPAz',
    img: 'crate-9101.webp',
    keyImg: 'key-9101.webp',
    date: '2026/06/01',
    tag: 'Чёрно-белый',
    desc: 'Монохром: чёрный ламинат, ультрафиолет, Printstream и графит.',
    pool: [
      ['milspec', 0.550, [
        'skin-2ca8cb95f31e', // MP7 | Skulls
        'skin-739d10d062d3', // USP-S | Stainless
        'skin-5630a9574cdf', // SSG 08 | Dark Water
        'skin-95bf58d18d49', // P250 | Steel Disruption
        'skin-50f6780f1a24', // Nova | Graphite
        'skin-1541026f04e1', // MAC-10 | Whitefish
        'skin-730314e8501f', // MAC-10 | Ultraviolet
        'skin-679e953fac9d', // SG 553 | Ultraviolet
        'skin-46fa4ce20e23', // Glock-18 | Blue Fissure
        'skin-8d4ed32149ee', // UMP-45 | Bone Pile
      ]],
      ['restricted', 0.245, [
        'skin-48e1c7c5df5e', // AK-47 | Slate
        'skin-8a7c514126f7', // XM1014 | Black Tie
        'skin-795d725893f2', // M4A1-S | Dark Water
        'skin-3061aea08996', // USP-S | Dark Water
        'skin-dc7e8554bda0', // Glock-18 | Steel Disruption
        'skin-0e48389f836a', // Glock-18 | Weasel
        'skin-3c3bc3fa44dc', // P2000 | Obsidian
      ]],
      ['classified', 0.125, [
        'skin-278adf18c50e', // AWP | Graphite
        'skin-2746c427a1c5', // M4A1-S | Nightmare
        'skin-91a429af4a60', // AK-47 | Redline
        'skin-eba70ef89c7b', // SSG 08 | Bloodshot
        'skin-12d0c696aacd', // M4A4 | Hellfire
      ]],
      ['covert', 0.060, [
        'skin-5a39103af835', // AWP | Printstream
        'skin-8e45a15cf7f5', // M4A1-S | Printstream
        'skin-cf4c11689014', // USP-S | Kill Confirmed
        'skin-0827f8a09022', // AK-47 | Jaguar
      ]],
      ['extraordinary', 0.020, [
        'skin-e7fa76b05d6f', // Karambit | Black Laminate
        'skin-f022f759f62a', // Butterfly | Black Laminate
        'skin-36a2df6a9d85', // M9 Bayonet | Black Laminate
        'skin-049129e06871', // M9 Bayonet | Ultraviolet
        'skin-c8f815e08499', // Butterfly | Night
        'skin-33a49c36fa74', // Navaja | Scorched
      ]],
    ],
  },
  {
    id: 'crate-9102',
    n: 'GamersLands',
    nru: 'GamersLands',
    img: 'crate-9102.webp',
    keyImg: 'key-9102.webp',
    date: '2026/06/02',
    tag: 'Неон',
    desc: 'Ночной неон: Neon Rider, Doppler, Vaporwave и фиолетовые перчатки.',
    pool: [
      ['milspec', 0.550, [
        'skin-d26c8acd0505', // MP5-SD | Neon Squeezer
        'skin-a16b386af5bb', // MP7 | Neon Ply
        'skin-2d74b85300d2', // SG 553 | Wave Spray
        'skin-2930dffc8ea9', // FAMAS | Pulse
        'skin-e33e3bfd50ec', // Tec-9 | Blue Titanium
        'skin-ff88be94bdd8', // Galil AR | Vandal
        'skin-2ca8cb95f31e', // MP7 | Skulls
      ]],
      ['restricted', 0.245, [
        'skin-bbc154da8876', // Five-SeveN | Neon Kimono
        'skin-9180ab4b5f86', // USP-S | Guardian
        'skin-3a2e0cdd5472', // FAMAS | ZX Spectron
        'skin-d00c49e52bd9', // SG 553 | Darkwing
        'skin-3c454adf5bdd', // Tec-9 | Snek-9
      ]],
      ['classified', 0.125, [
        'skin-da401ae2ca2e', // P90 | Emerald Dragon
        'skin-12d0c696aacd', // M4A4 | Hellfire
        'skin-278adf18c50e', // AWP | Graphite
        'skin-2746c427a1c5', // M4A1-S | Nightmare
      ]],
      ['covert', 0.060, [
        'skin-74e670c4b279', // AK-47 | Neon Rider
        'skin-1a5e885d9d28', // AK-47 | Neon Revolution
        'skin-aa9558c8a01f', // M4A1-S | Vaporwave
        'skin-bb6ba9602776', // MAC-10 | Neon Rider
        'skin-7127818b09a6', // Glock-18 | Neo-Noir
        'skin-8e45a15cf7f5', // M4A1-S | Printstream
      ]],
      ['extraordinary', 0.020, [
        'skin-e0c77218a563', // Butterfly | Doppler
        'skin-e11ce6f6e025', // Butterfly | Doppler
        'skin-c1ae7186f829', // Sport Gloves | Vice
        'skin-0063b0378b5b', // Butterfly | Ultraviolet
        'skin-26cdcb9587dd', // Karambit | Ultraviolet
        'skin-e2344261c5cb', // Sport Gloves | Amphibious
      ]],
    ],
  },
];

const out = [];
let missing = 0;
for (const c of CASES) {
  const pool = [];
  for (const [r, w, ids] of c.pool) {
    const good = [];
    for (const id of [...new Set(ids)]) {
      if (items.has(id)) good.push(id);
      else { console.log('  НЕТ ПРЕДМЕТА', id); missing++; }
    }
    if (good.length) pool.push({ r, w, items: good });
  }
  let ev = 0;
  for (const g of pool) {
    const vals = g.items.map(id => items.get(id).p || 0);
    ev += g.w * (vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  const price = Math.max(50, Math.round((ev / (PAYOUT * (1 + KEY_SHARE))) / 5) * 5);
  const item = {
    id: c.id, n: c.n, nru: c.nru, img: c.img, keyImg: c.keyImg,
    date: c.date, price,
    keyPrice: Math.max(10, Math.round(price * KEY_SHARE / 5) * 5),
    donate: true, tag: c.tag, desc: c.desc, pool,
  };
  out.push(item);
  console.log(item.nru.padEnd(20), '| предметов:', String(pool.reduce((s, g) => s + g.items.length, 0)).padStart(2),
    '| EV', String(Math.round(ev)).padStart(7), '| цена', String(item.price).padStart(6), '₽ + ключ', item.keyPrice, '₽');
  console.log('   ', pool.map(g => g.r + ':' + g.items.length).join(' '),
    '| макс', Math.max(...pool.flatMap(g => g.items.map(id => items.get(id).p || 0))));
}

if (missing) { console.log('ПРЕДМЕТОВ НЕ НАЙДЕНО:', missing, '— файл не изменён'); process.exit(1); }

d.cases = d.cases.filter(c => !out.some(o => o.id === c.id)).concat(out);
d.version = 6;
const s = JSON.stringify(d);
fs.writeFileSync(file, s);
fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), s);
console.log('кейсов всего:', d.cases.length, '| предметов:', d.items.length);
