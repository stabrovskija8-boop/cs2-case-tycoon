/* Добавляет ширпотреб и промышленные скины, найденные в сувенирных наборах */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_OUT = path.join(ROOT, 'www', 'assets', 'img');
const TMP = path.join(ROOT, 'build', 'tmp_sov');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en';

fs.mkdirSync(IMG_OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const prices = new Map(JSON.parse(fs.readFileSync(path.join(process.env.TEMP, 'mkt.json'), 'utf8')));
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));

const WEARS = [
  { code: 'FN', en: 'Factory New', mult: 1.00 },
  { code: 'MW', en: 'Minimal Wear', mult: 0.72 },
  { code: 'FT', en: 'Field-Tested', mult: 0.48 },
  { code: 'WW', en: 'Well-Worn', mult: 0.34 },
  { code: 'BS', en: 'Battle-Scarred', mult: 0.23 },
];

const RARITY = {
  rarity_common_weapon: 'consumer',
  rarity_uncommon_weapon: 'industrial',
};

async function dl(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 400) return true;
  for (let a = 0; a < 3; a++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 200) throw new Error('small');
      fs.writeFileSync(file, b);
      return true;
    } catch (e) {
      if (a === 2) return false;
      await new Promise(r => setTimeout(r, 600 * (a + 1)));
    }
  }
  return false;
}

async function webp(url, out) {
  if (fs.existsSync(out) && fs.statSync(out).size > 300) return true;
  const png = path.join(TMP, path.basename(out).replace(/\.webp$/, '.png'));
  if (!(await dl(url, png))) return false;
  try {
    await sharp(png).resize({ width: 320, height: 240, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 }).toFile(out);
    try { fs.unlinkSync(png); } catch (e) {}
    return true;
  } catch (e) { console.log('  sharp err', path.basename(out), e.message); return false; }
}

const sanitize = s => String(s).replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');

/* цена FN: берём первый доступный износ и пересчитываем */
function fnPrice(name) {
  for (const w of WEARS) {
    const k = name + ' (' + w.en + ')';
    if (prices.has(k)) return Math.round(prices.get(k) / w.mult);
  }
  if (prices.has(name)) return Math.round(prices.get(name));
  return null;
}

(async () => {
  const skins = await fetch(API + '/skins.json', { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const byId = new Map(skins.map(s => [s.id, s]));
  const crates = await fetch(API + '/crates.json', { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());

  // собираем низкоуровневые скины из сувенирных наборов и обычных кейсов
  const want = new Set();
  for (const c of crates) {
    if (c.type !== 'Souvenir' && c.type !== 'Case') continue;
    for (const s of (c.contains || [])) {
      const rar = s.rarity && s.rarity.id;
      if (RARITY[rar]) want.add(s.id);
    }
  }
  console.log('кандидатов низких скинов:', want.size);

  const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'game.json'), 'utf8'));
  const haveIds = new Set(game.items.map(i => i.id));
  const additions = [];
  let n = 0;
  for (const id of want) {
    if (haveIds.has(id)) continue;
    const s = byId.get(id);
    if (!s || !s.image || !s.name) continue;
    const name = s.name.replace(/^★\s*/, '');
    if (name.includes('|') === false) continue;
    const weapon = name.split('|')[0].trim();
    const skinName = name.split('|').slice(1).join('|').trim();
    if (/^(Zeus x27|Knife)$/.test(weapon)) continue;

    const p = fnPrice(name);
    if (p == null) continue;

    const rarId = (s.rarity && s.rarity.id) || '';
    const r = RARITY[rarId];
    if (!r) continue;

    const img = sanitize(id) + '.webp';
    n++;
    if (!(await webp(s.image, path.join(IMG_OUT, img)))) continue;
    if (n % 20 === 0) console.log('  ', n);

    const item = {
      id, n: name, w: weapon, s: skinName, c: 'weapon', r,
      p: Math.max(5, Math.round(p)), img,
    };
    if (typeof s.min_float === 'number') item.fmin = s.min_float;
    if (typeof s.max_float === 'number') item.fmax = s.max_float;
    if (s.stattrak) item.st = 1;
    additions.push(item);
  }

  additions.sort((a, b) => b.p - a.p);
  console.log('добавлено скинов:', additions.length);
  const byRar = {};
  additions.forEach(a => { byRar[a.r] = (byRar[a.r] || 0) + 1; });
  console.log('по редкости:', JSON.stringify(byRar));

  if (!additions.length) return;

  // пул для нового кейса «Бюджетный» — чтобы низкие скины можно было выбить
  game.items = game.items.concat(additions);

  const cheap = additions.filter(a => a.r === 'consumer' || a.r === 'industrial');
  const caseImg = 'crate-budget.webp';
  // картинку кейса генерируем из картинки известного кейса, если нет своей
  const budgetCase = {
    id: 'crate-budget',
    n: 'Budget Stash',
    nru: 'Бюджетный склад',
    img: caseImg,
    date: '2026/01/01',
    price: 90,
    keyPrice: 45,
    pool: [],
  };
  // распределение внутри бюджетного склада: 88% ширпотреб, 12% промышленное
  const cons = cheap.filter(a => a.r === 'consumer');
  const inds = cheap.filter(a => a.r === 'industrial');
  if (cons.length) budgetCase.pool.push({ r: 'consumer', w: 0.88, items: cons.map(a => a.id) });
  if (inds.length) budgetCase.pool.push({ r: 'industrial', w: 0.12, items: inds.map(a => a.id) });
  game.cases = game.cases.concat([budgetCase]);

  const json = JSON.stringify(game);
  fs.writeFileSync(path.join(ROOT, 'data', 'game.json'), json);
  fs.writeFileSync(path.join(ROOT, 'www', 'data', 'game.json'), json);
  console.log('предметов всего:', game.items.length, '| кейсов:', game.cases.length, '| размер:', (json.length / 1048576).toFixed(2), 'МБ');
  fs.writeFileSync(path.join(__dirname, 'tmp_added_low.json'), JSON.stringify(additions.map(a => a.id)));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
