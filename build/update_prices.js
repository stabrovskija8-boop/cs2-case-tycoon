/* =========================================================
   Актуализация цен по market.csgo.com (RUB)
   Обновляет game.json, agents.json, music.json, stickers.json,
   capsules.json, containers.json, misc.json и синхронизирует
   копии в data/ и www/data/.
   ========================================================= */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WDATA = path.join(ROOT, 'www', 'data');
const DDATA = path.join(ROOT, 'data');
const MARKET_URL = 'https://market.csgo.com/api/v2/prices/RUB.json';
const CRATES_URL = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json';
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

const WEAR_ORDER = [['MW', 0.72], ['FT', 0.48], ['WW', 0.34], ['BS', 0.23]];

function readJson(dir, name) {
  return JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
}
function writeBoth(name, obj) {
  const s = JSON.stringify(obj);
  fs.writeFileSync(path.join(WDATA, name), s, 'utf8');
  fs.writeFileSync(path.join(DDATA, name), s, 'utf8');
}
function price(v) { return Math.max(5, Math.round(v)); }

async function loadMarket() {
  let raw = null;
  try {
    const r = await fetch(MARKET_URL, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    raw = await r.json();
    console.log('market.csgo.com: свежие цены получены');
  } catch (e) {
    console.log('market.csgo.com недоступен (' + e.message + '), пробую локальный дамп');
    const dump = path.join(process.env.TEMP || '', 'mkt_new.json');
    if (fs.existsSync(dump)) raw = JSON.parse(fs.readFileSync(dump, 'utf8'));
  }
  if (!raw) throw new Error('нет данных о ценах');
  const items = raw.items && typeof raw.items === 'object'
    ? (Array.isArray(raw.items) ? raw.items : Object.values(raw.items))
    : Object.values(raw);
  const map = new Map();
  for (const x of items) {
    if (Array.isArray(x) && x.length >= 2) map.set(String(x[0]), Number(x[1]) || 0);
    else if (x && x.market_hash_name) map.set(String(x.market_hash_name), Number(String(x.price).replace(',', '.')) || 0);
  }
  console.log('позиций в прайсе:', map.size);
  return map;
}

async function loadCrates() {
  try {
    const r = await fetch(CRATES_URL, { headers: UA, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } catch (e) {
    const p = path.join(process.env.TEMP || '', 'crates_new.json');
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
    console.log('crates.json недоступен:', e.message);
    return [];
  }
}

function skinPrice(m, it) {
  const base = (it.c === 'knife' || it.c === 'gloves' ? '★ ' : '') + it.n;
  if (!it.s) return m.get(base) || 0;
  const fn = m.get(base + ' (Factory New)');
  if (fn) return fn;
  for (const [code, mult] of WEAR_ORDER) {
    const names = {
      MW: 'Minimal Wear', FT: 'Field-Tested', WW: 'Well-Worn', BS: 'Battle-Scarred',
    };
    const v = m.get(base + ' (' + names[code] + ')');
    if (v) return v / mult;
  }
  return 0;
}

(async () => {
  const m = await loadMarket();
  const crates = await loadCrates();
  const now = new Date().toISOString();
  const stats = {};

  /* ---------- скины ---------- */
  const game = readJson(WDATA, 'game.json');
  let n = 0;
  for (const it of game.items) {
    const v = skinPrice(m, it);
    if (v > 0) { it.p = price(v); n++; }
  }
  stats.skins = n + '/' + game.items.length;

  /* ---------- кейсы ---------- */
  const crateName = new Map(crates.map(c => [String(c.id), c.name]));
  let cn = 0, cmiss = [];
  for (const c of game.cases) {
    const en = c.n || crateName.get(c.id);
    const v = en ? m.get(en) : 0;
    if (v > 0) {
      c.price = Math.round(v);
      if (c.keyPrice > 0) c.keyPrice = Math.round(c.price * 0.45);
      cn++;
    } else cmiss.push(c.id);
  }
  game.generated = now;
  stats.cases = cn + '/' + game.cases.length + (cmiss.length ? ' (нет: ' + cmiss.join(', ') + ')' : '');
  writeBoth('game.json', game);

  /* ---------- агенты ---------- */
  const agents = readJson(WDATA, 'agents.json');
  n = 0;
  for (const a of agents) {
    const v = m.get(a.n);
    if (v > 0) { a.p = price(v); n++; }
  }
  stats.agents = n + '/' + agents.length;
  writeBoth('agents.json', agents);

  /* ---------- музыка ---------- */
  const music = readJson(WDATA, 'music.json');
  n = 0;
  for (const mu of music) {
    let v = m.get(mu.n);
    if (!v) {
      const alt = mu.n.replace(/^StatTrak™ Music Kit \| /, 'Music Kit | ');
      v = m.get(alt);
    }
    if (v > 0) { mu.p = price(v); n++; }
  }
  stats.music = n + '/' + music.length;
  writeBoth('music.json', music);

  /* ---------- наклейки ---------- */
  const stickers = readJson(WDATA, 'stickers.json');
  n = 0;
  for (const st of stickers) {
    const v = m.get(st.n);
    if (v > 0) { st.p = price(v); n++; }
  }
  stats.stickers = n + '/' + stickers.length;
  writeBoth('stickers.json', stickers);
  const stMap = new Map(stickers.map(s => [s.id, s]));

  /* ---------- контейнеры ---------- */
  const cont = readJson(WDATA, 'containers.json');
  n = 0;
  for (const c of cont.items || []) {
    const v = m.get(c.en) || m.get(c.n);
    if (v > 0) { c.p = price(v); n++; }
  }
  cont.generated = now;
  stats.containers = n + '/' + (cont.items || []).length;
  writeBoth('containers.json', cont);
  const contMap = new Map((cont.items || []).map(c => [c.id, c]));

  /* ---------- старые стикер-капсулы ---------- */
  const caps = readJson(WDATA, 'capsules.json');
  let ci = 0;
  for (const cap of caps) {
    for (const it of cap.items || []) {
      const st = stMap.get(it.id);
      if (st) { it.p = st.p; ci++; }
    }
    const cc = contMap.get(cap.id);
    if (cc && cc.p) cap.p = cc.p;
  }
  stats.capsuleItems = ci;
  writeBoth('capsules.json', caps);

  /* ---------- коллекционное ---------- */
  const misc = readJson(WDATA, 'misc.json');
  const prefixes = {
    graffiti: ['Закрытое граффити | ', 'Sealed Graffiti | '],
    patches: ['Нашивка | ', 'Patch | '],
    charms: ['Брелок | ', 'Charm | '],
  };
  for (const kind of ['graffiti', 'patches', 'charms', 'pins']) {
    let k = 0;
    const pre = prefixes[kind];
    for (const it of misc[kind] || []) {
      let name = it.n;
      if (pre && name.startsWith(pre[0])) name = pre[1] + name.slice(pre[0].length);
      const v = m.get(name) || m.get(it.n);
      if (v > 0) { it.p = price(v); k++; }
    }
    stats[kind] = k + '/' + (misc[kind] || []).length;
  }
  writeBoth('misc.json', misc);

  console.log('обновлено:', JSON.stringify(stats, null, 2));
  console.log('generated:', now);
})().catch(e => { console.error(e); process.exit(1); });
