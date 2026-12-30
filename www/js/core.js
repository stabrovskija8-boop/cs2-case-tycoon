/* =========================================================
   CS2 CASE TYCOON — ядро: данные, экономика, инвентарь
   ========================================================= */
'use strict';

const G = {
  data: null,
  items: new Map(),      // id -> item
  cases: new Map(),      // id -> case
  stickers: [],          // наклейки
  stickerMap: new Map(), // id -> sticker
  agents: [],            // агенты
  agentMap: new Map(),
  music: [],             // музыкальные наборы
  musicMap: new Map(),
  capsules: [],          // стикер-капсулы (старый формат, оставлен для совместимости)
  capsuleMap: new Map(),
  containers: [],        // ВСЕ контейнеры CS2: сувениры, капсулы, граффити, значки, музыка
  containerMap: new Map(),
  graffiti: [],          // граффити
  patches: [],           // нашивки
  charms: [],            // брелоки
  pins: [],              // значки
  miscMap: new Map(),    // id -> { ...item, kind }
  applied: new Map(),    // key предмета -> [{ id, x, y, rot, wear }]
  itemList: [],
  caseList: [],
  state: null,
  saveKey: 'cs2tycoon_save_v5',
};

const SEP = '\u0001';

/* ---------- утилиты ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];

const fmt = n => {
  n = Math.round(n || 0);
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace('.', ',') + ' млрд';
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace('.', ',') + ' млн';
  return n.toLocaleString('ru-RU');
};
const fmtMoney = n => fmt(n) + ' ₽';
const fmtShort = n => {
  n = Math.round(n || 0);
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'кк';
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'к';
  if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'к';
  return String(n);
};

/* ---------- загрузка данных ---------- */
async function loadGameData() {
  const res = await fetch('data/game.json', { cache: 'no-cache' });
  const data = await res.json();
  G.data = data;
  data.items.forEach(i => G.items.set(i.id, i));
  data.cases.forEach(c => G.cases.set(c.id, c));
  G.itemList = data.items;
  G.caseList = data.cases.slice().sort((a, b) => a.price - b.price);

  // наклейки грузим отдельно, чтобы не тормозить старт
  try {
    const sr = await fetch('data/stickers.json', { cache: 'no-cache' });
    G.stickers = await sr.json();
    G.stickerMap = new Map(G.stickers.map(s => [s.id, s]));
  } catch (e) {
    G.stickers = [];
    G.stickerMap = new Map();
  }

  // агенты, музыка, стикер-капсулы, граффити/нашивки/брелоки
  try {
    const [ar, mr, cr, tr, mir, ctr] = await Promise.all([
      fetch('data/agents.json', { cache: 'no-cache' }),
      fetch('data/music.json', { cache: 'no-cache' }),
      fetch('data/capsules.json', { cache: 'no-cache' }),
      fetch('data/music_tracks.json', { cache: 'no-cache' }).catch(() => null),
      fetch('data/misc.json', { cache: 'no-cache' }).catch(() => null),
      fetch('data/containers.json', { cache: 'no-cache' }).catch(() => null),
    ]);
    G.agents = await ar.json();
    G.music = await mr.json();
    G.capsules = await cr.json();
    G.capsuleMap = new Map(G.capsules.map(c => [c.id, c]));
    G.agentMap = new Map(G.agents.map(a => [a.id, a]));
    G.musicMap = new Map(G.music.map(m => [m.id, m]));

    if (tr) {
      try {
        const list = await tr.json();
        window.GameTracks = {};
        list.forEach(t => { window.GameTracks[t.file] = t; });
      } catch (e) { window.GameTracks = {}; }
    }
    if (mir) {
      try {
        const misc = await mir.json();
        G.graffiti = (misc.graffiti || []).slice();
        G.patches = (misc.patches || []).slice();
        G.charms = (misc.charms || []).slice();
        G.pins = (misc.pins || []).slice();
      } catch (e) { G.graffiti = G.patches = G.charms = G.pins = []; }
    }
    if (ctr) {
      try {
        const box = await ctr.json();
        G.containers = (box.items || box || []).slice();
        G.containerMap = new Map(G.containers.map(c => [c.id, c]));
        // капсулы старого формата тоже кладём в общий каталог
        for (const c of G.capsules) {
          if (!G.containerMap.has(c.id)) {
            const conv = {
              id: c.id, n: c.n, en: c.n, kind: 'sticker', label: 'Стикер-капсула',
              type: 'Sticker Capsule', date: c.date || '', img: c.img, p: c.p || 10,
              count: (c.items || []).length,
              pool: [{ r: 'milspec', w: 1, items: (c.items || []).map(i => i.id) }],
            };
            G.containers.push(conv);
            G.containerMap.set(conv.id, conv);
          }
        }
      } catch (e) { G.containers = []; G.containerMap = new Map(); }
    }
  } catch (e) {
    G.agents = G.agents || [];
    G.music = G.music || [];
    G.capsules = G.capsules || [];
    G.capsuleMap = G.capsuleMap || new Map();
    G.agentMap = G.agentMap || new Map();
    G.musicMap = G.musicMap || new Map();
    G.containers = G.containers || [];
    G.containerMap = G.containerMap || new Map();
  }
  G.graffiti = G.graffiti || [];
  G.patches = G.patches || [];
  G.charms = G.charms || [];
  G.pins = G.pins || [];
  G.miscMap = new Map();
  for (const list of [G.graffiti, G.patches, G.charms, G.pins]) {
    for (const it of list) G.miscMap.set(it.id, it);
  }
  // наклейки из капсул добавляем в общий каталог, чтобы их можно было клеить и продавать
  const known = new Set(G.stickers.map(s => s.id));
  for (const cap of G.capsules) {
    for (const it of cap.items) {
      if (known.has(it.id)) continue;
      known.add(it.id);
      const st = {
        id: it.id,
        n: it.n,
        s: '',
        img: it.img,
        p: it.p,
        t: it.eff || 'Sticker',
        tru: it.eff || 'Наклейка',
        col: it.col,
        tour: it.tour || '',
        eff: it.eff || '',
        cap: cap.id,
      };
      G.stickers.push(st);
      G.stickerMap.set(st.id, st);
    }
  }
  G.stickers.sort((a, b) => b.p - a.p);

  // наклейки, которые встречаются только в контейнерах (автографы мейджоров),
  // тоже должны быть в каталоге — иначе вскрытая капсула даёт «пустой» предмет
  const capItemById = new Map();
  for (const cap of G.capsules) for (const it of (cap.items || [])) if (!capItemById.has(it.id)) capItemById.set(it.id, it);
  for (const box of G.containers) {
    for (const g of (box.pool || [])) {
      for (const id of g.items) {
        if (G.stickerMap.has(id)) continue;
        const src = capItemById.get(id);
        if (!src) continue;
        const st = {
          id, n: src.n, s: '', img: src.img, p: src.p || 5,
          t: src.eff || 'Sticker', tru: src.eff || 'Наклейка',
          col: src.col || '#b0c3d9', tour: src.tour || '', eff: src.eff || '',
        };
        G.stickers.push(st);
        G.stickerMap.set(id, st);
      }
    }
  }
  G.stickers.sort((a, b) => b.p - a.p);

  // страховка: наклейки без цены (или с нелепой ценой 1–4 ₽) не должны ломать апгрейд
  for (const st of G.stickers) {
    if (!st.p || st.p < 5) st.p = 5;
  }
  for (const cap of G.capsules) {
    for (const it of cap.items) if (!it.p || it.p < 5) it.p = 5;
  }

  // индекс: предмет -> кейсы
  const inCases = new Map();
  data.cases.forEach(c => {
    c.pool.forEach(p => p.items.forEach(id => {
      if (!inCases.has(id)) inCases.set(id, []);
      inCases.get(id).push({ caseId: c.id, rarity: p.r, weight: p.w });
    }));
  });
  G.itemCases = inCases;
}

/* ---------- идентификатор игрока и пароль админки ---------- */
/* Номер игрока: 6 цифр (000001 … 999999) по порядку входа: 000001, 000002…
   Выдаётся один раз при создании аккаунта и не меняется; новый номер — только
   у нового аккаунта. Свободный следующий номер ищется по общему рейтингу
   (аллокатор в online.js), а офлайн — по локальному счётчику устройства. */
const ID_SEQ_KEY = 'cs2tycoon_id_seq';
let presetPlayerId = '';
function nextLocalIdSeq() {
  let n = 0;
  try { n = Math.max(0, Math.floor(Number(localStorage.getItem(ID_SEQ_KEY)) || 0)); } catch (e) {}
  n = Math.min(999999, n + 1);
  try { localStorage.setItem(ID_SEQ_KEY, String(n)); } catch (e) {}
  return n;
}
function genPlayerId() {
  if (/^\d{6}$/.test(presetPlayerId)) {
    const id = presetPlayerId;
    presetPlayerId = '';
    return id;
  }
  const n = nextLocalIdSeq();
  return String(n).padStart(6, '0');
}
/* Пароль админки нигде не показывается. По умолчанию в сохранении лежит
   только его хэш; сам пароль знает владелец, сменить его можно в админке. */
const DEFAULT_ADMIN_HASH = 'q3bp7j3ig4';
/* быстрый детерминированный хэш пароля (cyrb53) */
function adminHash(pass) {
  const s = String(pass == null ? '' : pass);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/* новогодний сезон (декабрь и первая половина января) — та же логика, что в pages.js */
function coreNY() {
  const raw = window.__nyDate;
  const d = raw ? new Date(raw) : new Date();
  if (isNaN(d.getTime())) return false;
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 14);
}

/* ---------- игровое состояние ---------- */
function newState(opts) {
  return {
    version: 5,
    money: 25000,
    xp: 0,
    level: 1,
    playerId: (opts && opts.deferId) ? '' : genPlayerId(),
    createdAt: Date.now(),  // для медалей «за выслугу»
    inv: {},              // key -> count
    fav: {},              // key -> 1 (избранные предметы: не продаются и не теряются)
    stickerInv: {},       // stickerId -> count
    miscInv: {},          // граффити/нашивки/брелоки/значки: id -> count
    applied: {},          // key предмета -> [{ id, x, y, rot }]
    admin: { chances: {}, chancesV: 2, freeOpen: false, luck: 0, passHash: DEFAULT_ADMIN_HASH, granted: null, blocked: null },
    floats: {},           // key -> float (для экземпляров, опционально)
    caseStock: {},        // caseId -> count
    keyStock: {},         // caseId -> count
    caseFree: {},         // caseId -> count (кейсы, которые не требуют ключа — награда за вход и т.п.)
    capsuleStock: {},     // capsuleId -> count
    agentsOwned: {},      // agentId -> count
    musicOwned: {},       // musicId -> count
    achievements: {},     // id -> { at: timestamp }
    medals: {},           // medalId -> count (полученные и купленные)
    profile: {
      name: 'Игрок', av: '', wall: 'w-cs2-hero', frame: 'f-none',
      medals: [],         // до 5 надетых медалей (Prime — 6, Prime Elite — 7)
      title: '', wallsOwned: ['w-cs2-hero'], framesOwned: ['f-none'],
      avImg: '',          // своя аватарка (dataURL), если av === 'a-custom'
      status: '',         // личная строка-статус (до 24 символов, видна другим)
      fav: { skin: '', case: '', agent: '', music: '' },   // «любимое» в профиле
    },
    prime: { tier: 0, since: 0 },   // 0 — нет, 1 — Prime (3 млн ₽), 2 — Prime Elite (10 млн ₽)
    primeWheel: { week: '', used: 0 }, // бонусные спины колеса Prime за неделю
    primeOffer: { shown: 0, never: false, last: 0, afford: false, rich: false }, // промо-окно Prime: показов всего (макс 3), «больше не показывать»
    stats: {
      opened: 0, upgrades: 0, contracts: 0, spent: 0, earned: 0,
      bestDrop: null, totalDrops: 0, wheelSpins: 0,
      // для достижений
      bought: 0, sold: 0, casesBought: 0, capsulesOpened: 0, keysBought: 0,
      upWins: 0, upLosses: 0, stickersApplied: 0, miscBought: 0,
      maxMoney: 25000, bestUpValue: 0, bestDropValue: 0, bestSell: 0,
      bursts: 0,        // открыто 10+ кейсов за раз
      nightOwl: false,  // играл между 2 и 5 утра
      knives: 0, gloves: 0, stattrak: 0, phases: 0,
      hasHowl: false, wentBroke: false, tasksDone: 0,
      seenRar: {},      // редкость -> сколько раз выпадала
      openedByCase: {}, // caseId -> сколько открыто
      ownedIds: {},     // id -> 1, для «полной коллекции»
      // новогодний ивент
      nyAdvent: 0, nyRewards: 0, nyWheelSpins: 0, nyOpened: 0, nyTasks: 0, nyMusic: 0,
    },
    tasks: null,
    bp: { claimed: {}, premium: false },   // батл-пасс: забранные уровни и платный трек
    advent: { claimed: {} },               // новогодний адвент-календарь: забранные дни
    lastWheel: 0,
    wheelPaid: { day: '', n: 0 },   // платные спины колеса за день (лимит 3)
    taskAllDay: '',                 // дата получения бонуса за все задания (нельзя забрать дважды)
    lastDaily: 0,
    dailyCase: '',        // дата последнего ежедневного кейса за вход
    dailyCaseLast: '',    // id кейса, который выдали сегодня
    market: {},           // id -> { mult, history: [] }
    orders: [],           // лоты и заявки со своей ценой
    settings: {
      sound: true, soundVol: 70, music: false, animations: true,
      instantOpen: false, confirmBuy: false, theme: 'dark', compact: false,
      ruNames: true, realMusic: true, musicVol: 70, uiScale: '100',
      ambient: true, ambientVol: 30, bg: '', nyBgAuto: true,
    },
    recent: [],           // последние дропы
    createdAt: Date.now(),
    notifications: [],    // уведомления: промокоды и подарки администратора
    usedPromos: {},       // code -> timestamp (активированные промокоды)
    promosSeen: {},       // code -> timestamp (о каких промокодах уже уведомили)
    promoLog: {},         // code -> { at, parts, source } — история ввода и полученных наград
    bound: emptyBound(),  // ограниченные админом средства и предметы (нельзя передавать в трейдах)
    trades: { applied: {}, banned: false, banReason: '' },  // применённые трейды (защита от повтора), запрет трейдов
  };
}

/* ---------- происхождение (provenance): ограниченные админом средства ----------
   bound хранит, сколько денег/предметов/стоков получено от администратора или
   куплено за выданные им деньги. Такие скины нельзя передавать в трейдах. */
const BOUND_FIELDS = ['inv', 'stickers', 'misc', 'agents', 'music', 'cases', 'keys', 'capsules'];
const BOUND_TOTAL = {
  inv: 'inv', stickers: 'stickerInv', misc: 'miscInv', agents: 'agentsOwned',
  music: 'musicOwned', cases: 'caseStock', keys: 'keyStock', capsules: 'capsuleStock',
};
function emptyBound() {
  const b = { money: 0 };
  BOUND_FIELDS.forEach(f => { b[f] = {}; });
  return b;
}
function normalizeBound(raw, st) {
  const out = emptyBound();
  if (!raw || typeof raw !== 'object') return out;
  const money = Math.max(0, Math.round(Number(raw.money) || 0));
  out.money = Math.min(money, Math.max(0, Math.round(Number(st.money) || 0)));
  BOUND_FIELDS.forEach(f => {
    const src = raw[f];
    if (!src || typeof src !== 'object') return;
    const tot = st[BOUND_TOTAL[f]] || {};
    for (const k in src) {
      const n = Math.max(0, Math.round(Number(src[k]) || 0));
      const t = Math.max(0, Math.round(Number(tot[k]) || 0));
      if (n > 0 && t > 0) out[f][k] = Math.min(n, t);
    }
  });
  return out;
}
/* ленивая нормализация структуры bound (без полного пересчёта) */
function B() {
  const s = G.state;
  if (!s.bound || typeof s.bound !== 'object') s.bound = emptyBound();
  const b = s.bound;
  if (typeof b.money !== 'number' || !isFinite(b.money) || b.money < 0) b.money = 0;
  for (const f of BOUND_FIELDS) {
    if (!b[f] || typeof b[f] !== 'object') b[f] = {};
  }
  if (b.money > (s.money || 0)) b.money = Math.max(0, Math.round(s.money || 0));
  return b;
}
function boundTotal(field, id) {
  const tf = BOUND_TOTAL[field];
  const m = tf ? G.state[tf] : null;
  return m ? Math.max(0, Number(m[id]) || 0) : 0;
}
function boundCount(field, id) {
  const b = B();
  const n = Number(b[field] && b[field][id]) || 0;
  return Math.max(0, Math.min(n, boundTotal(field, id)));
}
function boundAdd(field, id, n) {
  n = Math.max(0, Math.round(Number(n) || 0));
  if (!n || !BOUND_TOTAL[field]) return 0;
  const b = B();
  if (!b[field]) b[field] = {};
  const cur = Math.max(0, Number(b[field][id]) || 0);
  const next = Math.min(boundTotal(field, id), cur + n);
  if (next > 0) b[field][id] = next; else delete b[field][id];
  return next - cur;
}
function boundTake(field, id, n) {
  n = Math.max(0, Math.round(Number(n) || 0));
  if (!n || !BOUND_TOTAL[field]) return 0;
  const b = B();
  const cur = Math.max(0, Math.min(Number(b[field] && b[field][id]) || 0, boundTotal(field, id)));
  const take = Math.min(cur, n);
  if (take > 0) {
    const left = cur - take;
    if (left > 0) b[field][id] = left; else delete b[field][id];
  }
  return take;
}
/* сколько копий НЕ ограничено (можно передавать в трейдах) */
function freeCount(field, id) {
  return Math.max(0, boundTotal(field, id) - boundCount(field, id));
}
function isBoundMoney() { return B().money > 0; }
function setBoundMoney(v) {
  const b = B();
  b.money = Math.max(0, Math.min(Math.round(Number(v) || 0), Math.max(0, Math.round(G.state.money || 0))));
  return b.money;
}
/* списать со стока: ограниченные копии уходят первыми; null — не хватает */
function takeStock(field, id, n) {
  const tf = BOUND_TOTAL[field];
  const m = G.state[tf];
  const have = m ? (Number(m[id]) || 0) : 0;
  if (have < n) return null;
  const boundUsed = boundTake(field, id, n);
  const left = have - n;
  if (left > 0) m[id] = left; else delete m[id];
  return { ok: true, boundUsed };
}
/* добавить в сток; bound=true — пометить как ограниченный */
function addStock(field, id, n, bound) {
  n = Math.max(1, Math.round(Number(n) || 1));
  const tf = BOUND_TOTAL[field];
  const m = G.state[tf];
  m[id] = (m[id] || 0) + n;
  if (bound) boundAdd(field, id, n);
  return m[id];
}

function saveGame() {
  if (G.noSave) return;   // идёт сброс — не воскрешаем прогресс
  try {
    localStorage.setItem(G.saveKey, JSON.stringify(G.state));
    G.lastSave = Date.now();
  } catch (e) { /* ignore */ }
}

/* Полный сброс: чистим ВСЕ ключи игры и служебные, затем перезагружаемся.
   Раньше удалялся только v5, а загрузчик подхватывал v3/v4 — прогресс возвращался.
   Плюс beforeunload сохранял состояние обратно — теперь на время сброса saveGame отключён. */
function hardReset() {
  G.noSave = true;
  try {
    const kill = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.indexOf('cs2tycoon') === 0 || k.indexOf('navg_') === 0 || k.indexOf('cs2_') === 0) {
        if (k === ID_SEQ_KEY) continue;   // счётчик ID не сбрасываем: новый аккаунт получит следующий номер
        kill.push(k);
      }
    }
    kill.forEach(k => localStorage.removeItem(k));
    // на всякий случай — известные ключи
    ['cs2tycoon_save_v5', 'cs2tycoon_save_v4', 'cs2tycoon_save_v3', 'cs2tycoon_save_v2',
      'cs2tycoon_save', 'cs2tycoon_market', 'cs2tycoon_music'].forEach(k => localStorage.removeItem(k));
  } catch (e) { /* ignore */ }
  try { sessionStorage.clear(); } catch (e) {}
}

/* сливает сохранение с дефолтами: новые поля не теряются, старые сейвы живут */
function mergeSave(s, defaults) {
  if (!s || (s.version !== 5 && s.version !== 4 && s.version !== 3)) return defaults;
  const out = Object.assign({}, defaults, s);
  out.settings = Object.assign({}, defaults.settings, s.settings || {});
  out.stats = Object.assign({}, defaults.stats, s.stats || {});
  out.admin = Object.assign({}, defaults.admin, s.admin || {});
  /* старые ID (CS2-XXXX-XXXX) переводим на формат «номер игрока»: 6 цифр */
  if (!out.playerId || !/^\d{6}$/.test(String(out.playerId))) {
    out.playerId = (defaults && /^\d{6}$/.test(String(defaults.playerId || '')))
      ? defaults.playerId : genPlayerId();
  }
  if (!out.admin.passHash) out.admin.passHash = DEFAULT_ADMIN_HASH;
  /* доступ к админке: код (простая сборка) или доступ по ID с типом
     admin | admin_dev | dev_once | dev_only. Старые гранты без mode = admin. */
  if (out.admin.granted) {
    const g = out.admin.granted;
    const gCode = (g && typeof g === 'object') ? String(g.code || '') : '';
    const gMode = (g && typeof g === 'object') ? String(g.mode || '') : '';
    const codeOk = /^(?:[A-Z0-9]{4}-[A-Z0-9]{4}|[A-Z0-9]{12})$/.test(gCode);
    const modeOk = ['admin', 'admin_dev', 'dev_once', 'dev_only'].includes(gMode);
    if (!codeOk && !modeOk) out.admin.granted = null;
    else {
      if (!modeOk) g.mode = 'admin';
      if (g.once == null) g.once = g.mode === 'dev_once';
    }
  }
  if (!out.admin.granted) out.admin.granted = null;
  if (!out.admin.blocked || typeof out.admin.blocked !== 'object' || !out.admin.blocked.on) out.admin.blocked = null;
  /* старые шансы были множителями (×1 = честно) — переводим в проценты/веса */
  if (!s.admin || s.admin.chancesV !== 2) {
    const oldCh = (s.admin && s.admin.chances) || {};
    const mig = {};
    for (const k in oldCh) {
      const v = Number(oldCh[k]);
      if (!isFinite(v)) continue;
      mig[k] = Math.round(v * 100 * 10) / 10;
    }
    out.admin.chances = mig;
    out.admin.chancesV = 2;
  }
  out.caseStock = s.caseStock || {};
  out.keyStock = s.keyStock || {};
  out.capsuleStock = s.capsuleStock || {};
  out.agentsOwned = s.agentsOwned || {};
  out.musicOwned = s.musicOwned || {};
  out.caseFree = s.caseFree || {};
  out.market = s.market || {};
  out.orders = Array.isArray(s.orders) ? s.orders : [];
  out.floats = s.floats || {};
  out.recent = Array.isArray(s.recent) ? s.recent : [];
  out.inv = s.inv || {};
  out.fav = s.fav && typeof s.fav === 'object' ? s.fav : {};
  out.stickerInv = s.stickerInv || {};
  out.miscInv = s.miscInv || {};
  out.applied = s.applied || {};
  out.achievements = s.achievements || {};
  out.medals = s.medals || {};
  out.profile = Object.assign({}, defaults.profile, s.profile || {});
  out.profile.fav = Object.assign({ skin: '', case: '', agent: '', music: '' }, defaults.profile.fav, (s.profile && s.profile.fav) || {});
  if (!Array.isArray(out.profile.medals)) out.profile.medals = [];
  if (!Array.isArray(out.profile.wallsOwned)) out.profile.wallsOwned = [];
  if (!Array.isArray(out.profile.framesOwned)) out.profile.framesOwned = ['f-none'];
  if (typeof out.profile.avImg !== 'string') out.profile.avImg = '';
  out.profile.status = String(out.profile.status || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
  /* статус Prime / Prime Elite */
  if (!out.prime || typeof out.prime !== 'object') out.prime = { tier: 0, since: 0 };
  out.prime.tier = (Number(out.prime.tier) === 2) ? 2 : (Number(out.prime.tier) === 1 ? 1 : 0);
  out.prime.since = Math.max(0, Math.round(Number(out.prime.since) || 0));
  if (!out.primeWheel || typeof out.primeWheel !== 'object') out.primeWheel = { week: '', used: 0 };
  if (typeof out.primeWheel.week !== 'string') out.primeWheel.week = '';
  out.primeWheel.used = Math.max(0, Math.round(Number(out.primeWheel.used) || 0));
  /* промо-окно Prime: не больше 3 показов за всю игру */
  out.primeOffer = Object.assign({ shown: 0, never: false, last: 0, afford: false, rich: false },
    (s.primeOffer && typeof s.primeOffer === 'object') ? s.primeOffer : {});
  out.primeOffer.shown = Math.max(0, Math.min(3, Math.round(Number(out.primeOffer.shown) || 0)));
  out.primeOffer.never = !!out.primeOffer.never;
  out.primeOffer.last = Math.max(0, Number(out.primeOffer.last) || 0);
  out.primeOffer.afford = !!out.primeOffer.afford;
  out.primeOffer.rich = !!out.primeOffer.rich;
  // старые обои были градиентами (w-default, w-amber, ...) — переводим на новые картинки
  const achWalls = (window.GameAch && Array.isArray(window.GameAch.walls)) ? window.GameAch.walls : [];
  const NEW_WALLS = (window.WALL_DATA || []).map(w => w.id);
  for (const w of achWalls) if (w && w.id && !NEW_WALLS.includes(w.id)) NEW_WALLS.push(w.id);
  const BASE_WALL = NEW_WALLS[0] || 'w-default';
  const ACH_FRAMES = (window.GameAch && Array.isArray(window.GameAch.frames)) ? window.GameAch.frames : [];
  out.profile.wallsOwned = out.profile.wallsOwned.filter(id => !achWalls.some(w => w && w.id === id && w.prime));
  out.profile.framesOwned = out.profile.framesOwned.filter(id => !ACH_FRAMES.some(f => f && f.id === id && f.prime));
  /* сезонные обои (новогодние) и премиальные Prime не участвуют в бесплатной миграции старых покупок */
  const MIG_WALLS = NEW_WALLS.filter(id => !achWalls.some(w => w && w.id === id && (w.ny || w.prime)));
  const oldWalls = out.profile.wallsOwned.filter(id => NEW_WALLS.length && !NEW_WALLS.includes(id));
  if (NEW_WALLS.length) {
    out.profile.wallsOwned = out.profile.wallsOwned.filter(id => NEW_WALLS.includes(id));
    if (!out.profile.wallsOwned.includes(BASE_WALL)) out.profile.wallsOwned.unshift(BASE_WALL);
    if (out.profile.wall && !NEW_WALLS.includes(out.profile.wall)) out.profile.wall = BASE_WALL;
    /* премиальные обои/рамки Prime не продаются и не лежат в wallsOwned — они открываются статусом */
    const wallDef = achWalls.find(w => w && w.id === out.profile.wall);
    if (wallDef && wallDef.prime && out.prime.tier < wallDef.prime) out.profile.wall = BASE_WALL;
    const frameDef = ((window.GameAch && window.GameAch.frames) || []).find(f => f && f.id === out.profile.frame);
    if (frameDef && frameDef.prime && out.prime.tier < frameDef.prime) out.profile.frame = 'f-none';
    // за старые обои даём бесплатно столько же новых, чтобы никто не потерял покупки
    for (const id of MIG_WALLS) {
      if (!out.profile.wallsOwned.includes(id) && oldWalls.length > out.profile.wallsOwned.length - 1) {
        out.profile.wallsOwned.push(id);
      }
    }
  } else if (!out.profile.wallsOwned.length) {
    out.profile.wallsOwned = ['w-default'];
  }
  if (!out.profile.title) out.profile.title = '';
  // старый плейсхолдер «Я» и любые несуществующие id → пустой аватар (нейтральная иконка)
  {
    const avIds = (window.GameAch && window.GameAch.avas) ? window.GameAch.avas.map(a => a.id) : [];
    if (out.profile.av !== 'a-custom' && avIds.length && !avIds.includes(out.profile.av)) out.profile.av = '';
  }
  // в старых сейвах удача по умолчанию была 100 — это ломало честные шансы
  if (s.version < 5 && out.admin.luck === 100) out.admin.luck = 0;
  out.version = 5;
  if (!out.tasks) out.tasks = defaultTasks();
  if (!Array.isArray(out.tasks)) out.tasks = defaultTasks();
  if (!out.tasksDay) out.tasksDay = todayKey();
  if (typeof out.tasksLifetime !== 'number') out.tasksLifetime = 1;
  /* в старых сейвах могли быть только 7 заданий — доливаем новые ежедневные задания
     (только за сегодня; вчерашние и так сбросятся refreshDailyTasks) */
  if (out.tasksDay === todayKey()) {
    const have = new Set(out.tasks.map(t => t && t.id));
    const addDef = d => {
      if (have.has(d.id)) return;
      out.tasks.push(Object.assign({}, d, { prog: 0, claimed: false }));
      have.add(d.id);
    };
    for (const d of defaultTasks()) addDef(d);
    /* задания статуса Prime / Prime Elite: доливаем по текущему уровню и убираем лишние */
    const pdefs = primeTaskDefs();
    out.tasks = out.tasks.filter(t => {
      const d = t && pdefs.find(x => x.id === t.id);
      return !d || out.prime.tier >= d.prime;
    });
    for (const d of pdefs) if (out.prime.tier >= d.prime) addDef(d);
  }
  if (typeof out.taskAllDay !== 'string') out.taskAllDay = '';
  /* накопительный счётчик выполненных заданий: старые сейвы не должны терять прогресс пасса */
  {
    const claimedTasks = (out.tasks || []).filter(t => t && t.claimed).length;
    if ((out.stats.tasksDone || 0) < claimedTasks) out.stats.tasksDone = claimedTasks;
  }
  if (!out.wheelPaid || typeof out.wheelPaid !== 'object') out.wheelPaid = { day: '', n: 0 };
  if (typeof out.wheelPaid.day !== 'string') out.wheelPaid.day = '';
  if (typeof out.wheelPaid.n !== 'number' || !isFinite(out.wheelPaid.n) || out.wheelPaid.n < 0) out.wheelPaid.n = 0;
  if (!out.bp || typeof out.bp !== 'object') out.bp = { claimed: {}, premium: false };
  if (!out.bp.claimed || typeof out.bp.claimed !== 'object') out.bp.claimed = {};
  if (typeof out.bp.premium !== 'boolean') out.bp.premium = false;
  if (typeof out.bp.premiumBound !== 'boolean') out.bp.premiumBound = false;
  if (!out.advent || typeof out.advent !== 'object') out.advent = { claimed: {} };
  if (!out.advent.claimed || typeof out.advent.claimed !== 'object') out.advent.claimed = {};
  if (!Array.isArray(out.notifications)) out.notifications = [];
  if (!out.usedPromos || typeof out.usedPromos !== 'object') out.usedPromos = {};
  if (!out.promosSeen || typeof out.promosSeen !== 'object') out.promosSeen = {};
  if (!out.promoLog || typeof out.promoLog !== 'object') out.promoLog = {};
  if (!out.trades || typeof out.trades !== 'object') out.trades = { applied: {}, banned: false, banReason: '' };
  if (!out.trades.applied || typeof out.trades.applied !== 'object') out.trades.applied = {};
  if (typeof out.trades.banned !== 'boolean') out.trades.banned = false;
  if (typeof out.trades.banReason !== 'string') out.trades.banReason = '';
  out.bound = normalizeBound(s.bound, out);
  return out;
}

function loadGame() {
  let s = null;
  try {
    const raw = localStorage.getItem(G.saveKey)
      || localStorage.getItem('cs2tycoon_save_v4')
      || localStorage.getItem('cs2tycoon_save_v3');
    if (raw) s = JSON.parse(raw);
  } catch (e) { s = null; }

  const validSave = !!(s && (s.version === 5 || s.version === 4 || s.version === 3));
  const keepId = validSave && /^\d{6}$/.test(String(s.playerId || ''));
  G.state = mergeSave(s, newState({ deferId: keepId }));
  ensureMarket();
  saveGame();
}

/* ---------- XP / уровень ---------- */
function xpNeed(level) { return Math.round(100 * Math.pow(level, 1.45)); }

/* ---------- Prime / Prime Elite ----------
   Разовая покупка навсегда: 3 000 000 ₽ (Prime) и 10 000 000 ₽ (Prime Elite).
   Даёт статус, косметику и бонусы: +XP, спины колеса, больше ежедневных заданий
   и выше награды, бонус к апгрейду, ежедневный кейс «Сны и кошмары» со 100%
   шансом и скидку в магазине. */
const PRIME_PRICE = { 1: 3000000, 2: 10000000 };
function primeTier() {
  const t = G.state && G.state.prime ? Number(G.state.prime.tier) || 0 : 0;
  return t >= 2 ? 2 : t >= 1 ? 1 : 0;
}
function primeXpMult() {
  const t = primeTier();
  return t === 2 ? 1.10 : t === 1 ? 1.05 : 1;
}
/* сколько дополнительных ежедневных заданий даёт статус: +1 Prime, +3 Prime Elite */
function primeTaskCount() {
  const t = primeTier();
  return t === 2 ? 3 : t === 1 ? 1 : 0;
}
/* множитель награды за ежедневные задания: +10% Prime, +20% Prime Elite */
function primeTaskMult() {
  const t = primeTier();
  return t === 2 ? 1.20 : t === 1 ? 1.10 : 1;
}
/* бонус к шансу апгрейда в процентных пунктах: +0.5 Prime, +1.5 Prime Elite */
function primeUpgradeBonus() {
  const t = primeTier();
  return t === 2 ? 1.5 : t === 1 ? 0.5 : 0;
}
/* скидка в магазине: 3% Prime, 5% Prime Elite (всегда, суммируется с сезонной на кейсы) */
function primeShopDiscount() {
  const t = primeTier();
  return t === 2 ? 5 : t === 1 ? 3 : 0;
}
/* старый множитель редких кейсов (×1.5 Prime, ×2 Prime Elite); оставлен для
   совместимости — ежедневный кейс Prime/Elite теперь всегда «Сны и кошмары» */
function primeDailyRareMult() {
  const t = primeTier();
  return t === 2 ? 2 : t === 1 ? 1.5 : 1;
}
function weekKey() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;   // понедельник — начало недели
  d.setDate(d.getDate() - day);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function addXP(amount) {
  const s = G.state;
  const mult = primeXpMult();
  if (amount > 0 && mult > 1) amount = amount * mult;
  s.xp += amount;
  let leveled = false;
  while (s.xp >= xpNeed(s.level)) {
    s.xp -= xpNeed(s.level);
    s.level++;
    leveled = true;
    addMoney(s.level * 500);
    toast(`Уровень ${s.level}!`, `+${fmtMoney(s.level * 500)}`, 'gold');
  }
  if (leveled) { renderProfile(); saveGame(); }
  else renderProfile();
  // новый уровень мог открыть медаль за выслугу
  if (leveled && window.GameAch) window.GameAch.sync();
}

/* ---------- инвентарь ---------- */
/* ключ: id | износ | ST | фаза | шаблон | float
   pat/flt добавляются только если они есть — старые ключи из 4 полей продолжают работать */
function invKey(id, wear, st, phase, pat, flt) {
  const p = [id, wear || '-', st ? '1' : '0', phase || '-'];
  if (pat != null || flt != null) {
    p.push(pat != null ? String(pat) : '-');
    p.push(flt != null ? String(flt) : '-');
  }
  return p.join(SEP);
}
function parseKey(k) {
  const p = String(k).split(SEP);
  const pat = p.length > 4 && p[4] !== '-' && p[4] !== '' ? Number(p[4]) : null;
  const flt = p.length > 5 && p[5] !== '-' && p[5] !== '' ? Number(p[5]) : null;
  return {
    id: p[0],
    wear: p[1] === '-' ? null : p[1],
    st: p[2] === '1',
    phase: p[3] === '-' ? null : p[3],
    pat: pat != null && isFinite(pat) ? pat : null,
    flt: flt != null && isFinite(flt) ? flt : null,
  };
}

/* каждый новый экземпляр получает шаблон 0–999 и float; фаза Doppler роллится сама.
   bound=true — предмет помечается как ограниченный (нельзя передавать в трейдах) */
function addItem(id, wear, st, phase, pat, flt, bound) {
  const it = G.items.get(id);
  if (it && window.GamePatterns) {
    if (pat == null || pat === '' || !isFinite(Number(pat))) pat = GamePatterns.rollTemplate();
    else pat = Math.round(Number(pat));
    if (flt == null || flt === '' || !isFinite(Number(flt))) flt = GamePatterns.rollFloat(it, wear);
    else flt = +Number(flt).toFixed(6);
    if (phase == null) phase = GamePatterns.rollPhase(it);
  }
  const k = invKey(id, wear, st, phase, pat, flt);
  G.state.inv[k] = (G.state.inv[k] || 0) + 1;
  if (bound) boundAdd('inv', k, 1);
  G.state.stats.ownedIds = G.state.stats.ownedIds || {};
  G.state.stats.ownedIds[id] = 1;
  return k;
}

/* списывает n копий; ограниченные уходят первыми. null — не хватает копий */
function removeItemEx(k, n = 1) {
  const c = G.state.inv[k] || 0;
  if (c < n) return null;
  const boundUsed = boundTake('inv', k, n);
  G.state.inv[k] = c - n;
  if (G.state.inv[k] <= 0) delete G.state.inv[k];
  return { ok: true, boundUsed };
}
function removeItem(k, n = 1) {
  const r = removeItemEx(k, n);
  return !!(r && r.ok);
}
/* сколько свободных (не ограниченных админом) копий этого варианта */
function freeItemCount(k) {
  return Math.max(0, (G.state.inv[k] || 0) - boundCount('inv', k));
}
/* списывает только свободные копии (для трейдов): ограниченные остаются в инвентаре */
function removeFreeItem(k, n = 1) {
  const total = G.state.inv[k] || 0;
  const b = boundCount('inv', k);
  if (total - b < n) return false;
  G.state.inv[k] = total - n;
  if (G.state.inv[k] <= 0) delete G.state.inv[k];
  return true;
}

function invEntries() {
  const out = [];
  for (const k in G.state.inv) {
    const c = G.state.inv[k];
    if (c <= 0) continue;
    const p = parseKey(k);
    const it = G.items.get(p.id);
    if (!it) continue;
    out.push({ k, ...p, it, count: c });
  }
  return out;
}

function invValue() {
  /* предметы без рыночной цены (nm) не входят в стоимость инвентаря */
  return invEntries().reduce((s, e) => s + (e.it.nm ? 0 : priceOf(e.it, e.wear, e.st, e.phase, e.pat, e.flt) * e.count), 0);
}

/* избранные предметы: ключ invKey -> 1 */
function isFavKey(k) {
  return !!(G.state.fav && G.state.fav[k]);
}
function setFavKey(k, on) {
  if (!G.state.fav || typeof G.state.fav !== 'object') G.state.fav = {};
  if (on) G.state.fav[k] = 1; else delete G.state.fav[k];
  saveGame();
}

function invCount() {
  return invEntries().reduce((s, e) => s + e.count, 0);
}

/* ---------- наклейки ---------- */
function addSticker(id, n = 1, bound) {
  G.state.stickerInv[id] = (G.state.stickerInv[id] || 0) + n;
  if (bound) boundAdd('stickers', id, n);
}
function removeStickerEx(id, n = 1) {
  const c = G.state.stickerInv[id] || 0;
  if (c < n) return null;
  const boundUsed = boundTake('stickers', id, n);
  G.state.stickerInv[id] = c - n;
  if (G.state.stickerInv[id] <= 0) delete G.state.stickerInv[id];
  return { ok: true, boundUsed };
}
function removeSticker(id, n = 1) {
  const r = removeStickerEx(id, n);
  return !!(r && r.ok);
}
function freeStickerCount(id) { return freeCount('stickers', id); }
function stickerEntries() {
  const out = [];
  for (const id in G.state.stickerInv) {
    const c = G.state.stickerInv[id];
    if (c <= 0) continue;
    const st = G.stickerMap.get(id);
    if (!st) continue;
    out.push({ id, st, count: c });
  }
  out.sort((a, b) => b.st.p - a.st.p);
  return out;
}
function stickerInvCount() {
  return Object.values(G.state.stickerInv).reduce((a, b) => a + b, 0);
}
function stickerInvValue() {
  return stickerEntries().reduce((s, e) => s + e.st.p * e.count, 0);
}
// наклейки, наклеенные на конкретный предмет
function appliedStickers(key) {
  const arr = G.state.applied[key] || [];
  return arr.map(a => ({ ...a, st: G.stickerMap.get(a.id) })).filter(a => a.st);
}
function appliedValue(key) {
  return appliedStickers(key).reduce((s, a) => s + a.st.p * (1 - (a.wear || 0) * 0.25), 0);
}

/* ---------- коллекционное: граффити, нашивки, брелоки, значки ---------- */
const MISC_TABS = [
  ['graffiti', 'Граффити'],
  ['patches', 'Нашивки'],
  ['charms', 'Брелоки'],
  ['pins', 'Значки'],
];
/* во множественном числе (вкладки) → в единственном (поле kind в данных) */
const MIS_KIND_OF = { graffiti: 'graffiti', patches: 'patch', charms: 'charm', pins: 'pin' };

function miscList(kind) {
  return kind === 'graffiti' ? G.graffiti
    : kind === 'patches' ? G.patches
    : kind === 'charms' ? G.charms
    : kind === 'pins' ? G.pins : [];
}

function addMisc(id, n = 1, bound) {
  G.state.miscInv[id] = (G.state.miscInv[id] || 0) + n;
  if (bound) boundAdd('misc', id, n);
}

function removeMiscEx(id, n = 1) {
  const c = G.state.miscInv[id] || 0;
  if (c < n) return null;
  const boundUsed = boundTake('misc', id, n);
  G.state.miscInv[id] = c - n;
  if (G.state.miscInv[id] <= 0) delete G.state.miscInv[id];
  return { ok: true, boundUsed };
}
function removeMisc(id, n = 1) {
  const r = removeMiscEx(id, n);
  return !!(r && r.ok);
}
function freeMiscCount(id) { return freeCount('misc', id); }

function miscEntries(kind) {
  const want = MIS_KIND_OF[kind] || kind;
  const out = [];
  for (const id in G.state.miscInv) {
    const c = G.state.miscInv[id];
    if (c <= 0) continue;
    const it = G.miscMap.get(id);
    if (!it) continue;
    if (kind && it.kind !== want) continue;
    out.push({ id, it, count: c });
  }
  out.sort((a, b) => b.it.p - a.it.p);
  return out;
}

function miscInvCount(kind) {
  return miscEntries(kind).reduce((s, e) => s + e.count, 0);
}

function miscInvValue(kind) {
  return miscEntries(kind).reduce((s, e) => s + e.it.p * e.count, 0);
}


/* ---------- звук ---------- */
const Audio2 = {
  ctx: null,
  open: null,
  init() {
    try {
      this.open = new Audio('assets/sounds/open.mp3');
      this.open.preload = 'auto';
    } catch (e) { /* ignore */ }
  },
  tick(freq = 1200, dur = 0.03, vol = 0.05, type = 'square') {
    if (!G.state.settings.sound) return;
    try {
      if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.value = vol * (G.state.settings.soundVol / 100);
      o.connect(g); g.connect(c.destination);
      const t = c.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.01);
    } catch (e) { /* ignore */ }
  },
  chime() {
    this.tick(880, 0.12, 0.06, 'sine');
    setTimeout(() => this.tick(1180, 0.16, 0.05, 'sine'), 90);
  },
  click() { this.tick(520, 0.02, 0.03, 'square'); },
  playOpen() {
    if (!G.state.settings.sound || !this.open) return;
    try {
      this.open.volume = clamp(G.state.settings.soundVol / 100, 0, 1) * 0.55;
      this.open.currentTime = 0;
      this.open.play().catch(() => {});
    } catch (e) { /* ignore */ }
  },
};

/* ---------- плеер музыкальных наборов ----------
   Каждый набор — «диск» со своей оригинальной темой. Тема не берётся
   из аудиофайлов: она синтезируется в браузере из хеша id набора,
   поэтому у каждого набора свой устойчивый мотив, темп и инструменты. */
const MusicPlayer = (() => {
  let ctx = null, master = null, comp = null, noiseBuf = null, bus = null;
  const st = { id: null, kit: null, plan: null, playing: false, loopLen: 0, nextLoopAt: 0, startedAt: 0 };
  let timer = null;
  const subs = [];

  const SCALES = {
    'натуральный минор': [0, 2, 3, 5, 7, 8, 10],
    'дорийский': [0, 2, 3, 5, 7, 9, 10],
    'фригийский': [0, 1, 3, 5, 7, 8, 10],
    'мажор': [0, 2, 4, 5, 7, 9, 11],
    'минорная пентатоника': [0, 3, 5, 7, 10],
    'мажорная пентатоника': [0, 2, 4, 7, 9],
  };
  const LEADS = ['triangle', 'square', 'sawtooth', 'sine'];

  function h32(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const mtof = n => 440 * Math.pow(2, (n - 69) / 12);

  function makePlan(kit) {
    const rnd = mulberry32(h32(kit.id + '|' + kit.n));
    const scaleNames = Object.keys(SCALES);
    const scaleName = scaleNames[Math.floor(rnd() * scaleNames.length)];
    const scale = SCALES[scaleName];
    const root = 50 + Math.floor(rnd() * 10);
    const tempo = 72 + Math.floor(rnd() * 62);
    const lead = LEADS[Math.floor(rnd() * LEADS.length)];
    const step = (60 / tempo) / 4;   // 16-е
    const bars = 4, steps = bars * 16;

    const deg = (d, oct = 0) => root + scale[((d % scale.length) + scale.length) % scale.length] + 12 * (oct + Math.floor(d / scale.length));

    // аккорды: 4 такта по одному трезвучию
    const chordRoots = [];
    let cur = 0;
    for (let b = 0; b < bars; b++) {
      cur += [0, 3, 4, 5, 1, 2][Math.floor(rnd() * 6)];
      chordRoots.push(cur);
    }
    const chords = chordRoots.map(c => [deg(c), deg(c + 2), deg(c + 4), deg(c, 1)]);

    // мелодия: сильные доли + арпеджио
    const mel = new Array(steps).fill(null);
    const chordAt = s => chordRoots[Math.floor(s / 16)];
    for (let s = 0; s < steps; s++) {
      const inBar = s % 16;
      if (inBar % 4 === 0 || rnd() < 0.35) {
        if (rnd() < 0.15) continue;
        const ch = chordAt(s);
        mel[s] = deg(ch + [0, 2, 4, 7, 2, 4][Math.floor(rnd() * 6)], 1);
      }
    }
    // бас: восьмые, с паузами
    const bass = new Array(steps).fill(null);
    for (let s = 0; s < steps; s += 2) {
      if (rnd() < 0.72) bass[s] = deg(chordRoots[Math.floor(s / 16)], 0) - 12;
    }
    // ударные
    const kick = new Array(steps).fill(false);
    const snare = new Array(steps).fill(false);
    const hat = new Array(steps).fill(false);
    const four = rnd() < 0.65;
    for (let s = 0; s < steps; s++) {
      const inBar = s % 16;
      if (four ? (inBar === 0 || inBar === 8 || (rnd() < 0.12)) : (inBar === 0 || (rnd() < 0.22))) kick[s] = true;
      if (inBar === 4 || inBar === 12) snare[s] = rnd() < 0.9;
      if (inBar % 2 === 0) hat[s] = true;
    }

    return {
      scaleName, root, tempo, lead, step, loopLen: step * steps,
      chords, mel, bass, kick, snare, hat,
    };
  }

  function ensure() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18; comp.ratio.value = 3;
      master.connect(comp); comp.connect(ctx.destination);
      const n = Math.floor(ctx.sampleRate * 0.4);
      noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function applyVolume() {
    if (!master || !G.state) return;
    const v = clamp((G.state.settings.soundVol != null ? G.state.settings.soundVol : 60) / 100, 0, 1);
    master.gain.setTargetAtTime(v * 0.55, ctx.currentTime, 0.05);
  }

  function tone(t, freq, dur, peak, type, dest, filter) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    let node = o;
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = filter; f.Q.value = 0.7;
      o.connect(f); node = f;
    }
    node.connect(g); g.connect(dest);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.min(0.03, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
    return g;
  }

  function pad(t, freqs, dur, peak, dest) {
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === freqs.length - 1 ? 'sine' : 'triangle';
      o.frequency.value = f * 2;
      o.detune.value = (i - 1.5) * 6;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2200;
      o.connect(lp); lp.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + dur * 0.35);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  function noise(t, dur, peak, hp, dest) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain();
    s.connect(f); f.connect(g); g.connect(dest);
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t); s.stop(t + dur + 0.02);
  }

  function drum(n, t, dest) {
    if (n === 'kick') {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      g.gain.setValueAtTime(0.5, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.3);
    } else if (n === 'snare') {
      noise(t, 0.16, 0.16, 1400, dest);
      tone(t, 190, 0.1, 0.08, 'triangle', dest);
    } else {
      noise(t, 0.045, 0.06, 6500, dest);
    }
  }

  function scheduleLoop(p, t0) {
    const dest = bus;
    const barLen = p.step * 16;
    p.chords.forEach((ch, i) => {
      pad(t0 + i * barLen, ch.map(f => mtof(f)), barLen * 0.95, 0.05, dest);
    });
    for (let s = 0; s < p.mel.length; s++) {
      const t = t0 + s * p.step;
      if (p.kick[s]) drum('kick', t, dest);
      if (p.snare[s]) drum('snare', t, dest);
      if (p.hat[s]) drum('hat', t, dest);
      if (p.mel[s] != null) tone(t, mtof(p.mel[s]), p.step * (p.tempo < 95 ? 4.5 : 2.6), 0.055, p.lead, dest, 5200);
      if (p.bass[s] != null) tone(t, mtof(p.bass[s]), p.step * 3.2, 0.13, 'triangle', dest, 700);
    }
  }

  function pump() {
    if (!st.playing || !ctx) return;
    /* после сворачивания/блокировки экрана не догоняем пропущенные такты пачкой */
    if (st.nextLoopAt < ctx.currentTime - 0.35) st.nextLoopAt = ctx.currentTime + 0.05;
    while (st.nextLoopAt < ctx.currentTime + 2.2) {
      scheduleLoop(st.plan, st.nextLoopAt);
      st.nextLoopAt += st.plan.loopLen;
    }
  }

  function emit() { subs.forEach(fn => { try { fn(); } catch (e) {} }); }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    stopReal();
    if (bus) {
      try {
        bus.gain.cancelScheduledValues(ctx.currentTime);
        bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
        const old = bus;
        setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 300);
      } catch (e) {}
      bus = null;
    }
    st.playing = false; st.id = null; st.kit = null; st.plan = null;
    emit();
  }

  /* синтезированная версия — запасной вариант, если mp3 недоступен */
  function playSynth(kit) {
    if (!st.plan) st.plan = makePlan(kit);
    bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(master);
    st.startedAt = ctx.currentTime + 0.06;
    st.nextLoopAt = st.startedAt;
    st.playing = true;
    pump();
    timer = setInterval(pump, 250);
    emit();
  }

  function play(kit) {
    ensure();
    applyVolume();
    if (st.playing) stop();

    st.kit = kit;
    st.id = kit.id;
    st.plan = makePlan(kit);
    st.loopLen = st.plan.loopLen;
    st.playing = true;

    // сначала пробуем настоящий трек, иначе — синтез
    if (usesRealMusic() && playReal(kit)) {
      emit();
      return;
    }
    playSynth(kit);
  }

  function toggle(kit) {
    if (st.playing && st.id === kit.id) { stop(); return false; }
    play(kit);
    return true;
  }

  function elapsed() {
    if (!st.playing) return 0;
    if (audioEl && audioEl.dataset.mode === 'mp3') return audioEl.currentTime || 0;
    if (!ctx) return 0;
    const t = ctx.currentTime - st.startedAt;
    return t < 0 ? 0 : t;
  }

  function trackInfo() {
    if (!st.playing || !st.plan) return null;
    if (audioEl && audioEl.dataset.mode === 'mp3') {
      const known = realDur > 0 ? realDur : trackDur(st.kit && st.kit.audio);
      return { id: st.id, kit: st.kit, plan: st.plan, len: known || st.loopLen, real: true, file: st.kit.audio };
    }
    return { id: st.id, kit: st.kit, plan: st.plan, len: st.loopLen };
  }

  /* длительность обрезанного mp3 знаем из манифеста — браузер её не видит */
  function trackDur(file) {
    const t = window.GameTracks && window.GameTracks[file];
    return t && t.dur ? t.dur : 0;
  }

  /* ---------- настоящая музыка ---------- */
  let audioEl = null, realDur = 0;
  const realOk = new Map();

  function usesRealMusic() {
    const s = G.state && G.state.settings;
    if (!s) return true;
    if (s.realMusic === false) return false;      // выключено в настройках
    if (!s.sound) return false;
    return true;
  }

  /* громкость музыки берём из своей настройки, а если её нет — из общей */
  function musicVolume() {
    const s = (G.state && G.state.settings) || {};
    const v = s.musicVol != null ? s.musicVol : (s.soundVol != null ? s.soundVol : 70);
    return clamp(v / 100, 0, 1) * 0.8;
  }

  function stopReal() {
    if (!audioEl) return;
    try { audioEl.pause(); } catch (e) {}
    try { audioEl.src = ''; } catch (e) {}
    audioEl = null; realDur = 0;
  }

  function playReal(kit) {
    if (!kit.audio) return false;
    if (realOk.get(kit.id) === false) return false;
    const src = 'assets/sounds/music/' + kit.audio;
    try {
      if (!audioEl) {
        const a = new Audio();
        audioEl = a;
        a.preload = 'auto';
        a.dataset.mode = 'mp3';
        a.addEventListener('loadedmetadata', () => {
          if (isFinite(a.duration) && a.duration > 0) realDur = a.duration;
        });
        a.addEventListener('timeupdate', () => {
          if (isFinite(a.duration) && a.duration > 0) realDur = a.duration;
        });
        /* страховка: если loop не сработал (мобильные браузеры/WebView), трек
           запускается заново с начала, а не замолкает навсегда */
        a.addEventListener('ended', () => {
          if (audioEl !== a || !st.playing) return;
          try { a.currentTime = 0; } catch (e) {}
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        });
        a.addEventListener('error', () => {
          // файла нет или формат не поддержан — набор откатывается на синтез
          realOk.set(kit.id, false);
          if (st.playing && st.id === kit.id) { const k = st.kit; stopReal(); playSynth(k); }
        });
      }
      audioEl.src = src;
      audioEl.loop = true;
      audioEl.volume = musicVolume();
      const p = audioEl.play();
      if (p && p.catch) p.catch(() => {});
      realOk.set(kit.id, true);
      return true;
    } catch (e) {
      realOk.set(kit.id, false);
      return false;
    }
  }

  function setVolume() {
    if (audioEl) audioEl.volume = musicVolume();
  }

  /* сторож плеера: если трек должен играть, а он на паузе/закончился
     (блокировка экрана, сворачивание, сбой loop) — продолжаем воспроизведение */
  function ensurePlaying() {
    if (!st.playing) return;
    if (audioEl && audioEl.dataset.mode === 'mp3') {
      if (audioEl.paused || audioEl.ended) {
        try { if (audioEl.ended) audioEl.currentTime = 0; } catch (e) {}
        const p = audioEl.play();
        if (p && p.catch) p.catch(() => {});
      }
      return;
    }
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      pump();
    }
  }

  return {
    play, stop, toggle, elapsed, trackInfo, ensurePlaying,
    isPlaying: id => st.playing && st.id === id,
    isActive: () => st.playing,
    onUpdate: fn => { subs.push(fn); },
    applyVolume, setVolume,
    usesRealMusic,
    hasRealTrack: kit => !!(kit && kit.audio),
    stopIfGone(kitId) { if (st.playing && st.id === kitId) stop(); },
  };
})();

/* =========================================================
   ФОНОВАЯ МУЗЫКА
   Тихий эмбиент: мягкие пэды + редкие колокольчики.
   Генерируется в браузере, файлы не нужны.
   По умолчанию выключена (settings.ambient = false).
   ========================================================= */
const Ambient = (() => {
  let ctx = null, master = null, timer = null, plan = null;
  let nextAt = 0, notes = 0;

  // спокойные лады — пентатоника и дорийский минор
  const SCALES = [
    { n: 'минорная пентатоника', steps: [0, 3, 5, 7, 10] },
    { n: 'дорийский минор', steps: [0, 2, 3, 5, 7, 9, 10] },
    { n: 'натуральный минор', steps: [0, 2, 3, 5, 7, 8, 10] },
  ];
  const ROOTS = [110, 123.47, 130.81, 146.83, 98];   // A2, B2, C3, D3, G2

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];

  function vol() {
    const s = (G.state && G.state.settings) || {};
    const v = s.ambientVol != null ? s.ambientVol : 30;
    return clamp(v / 100, 0, 1) * 0.85;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -22; comp.ratio.value = 2.5;
      master.connect(lp); lp.connect(comp); comp.connect(ctx.destination);
      master.gain.value = vol();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function newPlan() {
    const sc = pick(SCALES);
    return { scaleName: sc.n, steps: sc.steps, root: pick(ROOTS), tempo: rnd(56, 68) };
  }

  const hz = (semi) => plan.root * Math.pow(2, semi / 12);

  function pad(t, freqs, dur) {
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const flt = ctx.createBiquadFilter();
      o.type = i === 0 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = rnd(-6, 6);
      flt.type = 'lowpass';
      flt.frequency.value = 900;
      o.connect(flt); flt.connect(g); g.connect(master);
      const peak = 0.11 / (i + 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + dur * 0.45);
      g.gain.linearRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }

  function bell(t, freq) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    o.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.075, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    o.start(t); o.stop(t + 2.7);
  }

  function schedule() {
    if (!ctx || !plan || !isOn()) return;
    const beat = 60 / plan.tempo;
    const barLen = beat * 4;
    /* если вкладка/экран были свёрнуты и таймеры «проспали», не пытаемся
       доиграть пропущенные такты разом — просто продолжаем с текущего места */
    if (nextAt < ctx.currentTime - 0.35) nextAt = ctx.currentTime + 0.06;

    while (nextAt < ctx.currentTime + 3) {
      const t = nextAt;
      const third = pick(plan.steps.filter(s => s === 2 || s === 3 || s === 5)) || 3;
      pad(t, [hz(0), hz(7), hz(third)], barLen * 1.15);
      notes++;
      if (Math.random() < 0.55) { bell(t + rnd(0, barLen * 0.7), hz(pick(plan.steps) + 24)); notes++; }
      nextAt += barLen;
    }
  }

  function isOn() {
    const s = G.state && G.state.settings;
    return !!(s && (s.ambient || bgKit()) && s.sound !== false);
  }

  /* ---------- фоновая музыка «диском» ----------
     Можно выбрать любой музыкальный набор из тех, что есть у игрока, и он
     будет тихо играть на всех страницах (настоящий mp3 набора). */
  let bgEl = null, bgId = null, bgFail = new Set(), ducked = false, watch = null;

  /* громкость фонового диска: тихо под игру; при прослушивании другого набора — ещё тише */
  function bgVol() { return Math.min(1, vol() * 0.75 * (ducked ? 0.22 : 1)); }

  function bgKit() {
    const s = G.state && G.state.settings;
    if (!s || s.sound === false) return null;
    if (s.bg === null || s.bg === undefined || s.bg === '') return null;
    if (bgFail.has(s.bg)) return null;
    const kit = G.musicMap && G.musicMap.get(s.bg);
    if (!kit || !kit.audio) return null;
    /* играть можно только купленным диском; новогодний кит бесплатен в сезон, Prime-кит — для Prime */
    const owned = G.state.musicOwned && G.state.musicOwned[s.bg] > 0;
    const nyFree = s.bg === 'music-ny2027' && coreNY();
    const primeFree = !!(kit.prime && primeTier() >= (Number(kit.prime) || 1));
    if (!owned && !nyFree && !primeFree) return null;
    return kit;
  }

  function stopSynth() {
    if (timer) { clearInterval(timer); timer = null; }
    if (master && ctx) {
      try { master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); } catch (e) {}
    }
  }

  /* страховка для фонового трека: если loop не сработал (мобильные браузеры и
     WebView умеют «терять» конец трека) — запускаем заново с начала */
  function replayBg() {
    if (!bgEl || !bgId) return;
    try { if (bgEl.ended || bgEl.currentTime >= (bgEl.duration || 0) - 0.05) bgEl.currentTime = 0; } catch (e) {}
    const p = bgEl.play();
    if (p && p.catch) p.catch(() => {});
  }

  function startBg(kit) {
    if (!kit || !kit.audio) return;
    if (bgId === kit.id && bgEl) {
      bgEl.volume = bgVol();
      if (bgEl.paused || bgEl.ended) replayBg();
      return;
    }
    if (!bgEl) {
      const a = new Audio();
      a.loop = true;
      a.preload = 'auto';
      a.addEventListener('ended', () => { if (bgEl === a && bgId) replayBg(); });
      a.addEventListener('error', () => {
        const failed = bgId;
        if (failed) bgFail.add(failed);
        if (bgEl) { try { bgEl.pause(); } catch (e) {} }
        bgId = null;
        // откат на тихий синтезированный фон
        if (isOn()) { if (!timer) start(); }
      });
      bgEl = a;
    }
    bgEl.src = 'assets/sounds/music/' + kit.audio;
    bgEl.loop = true;
    bgEl.volume = bgVol();
    bgId = kit.id;
    const p = bgEl.play();
    /* отказ обычно из-за политики автоплея — не запоминаем как «битый файл»,
       просто попробуем ещё раз при следующем клике игрока */
    if (p && p.catch) p.catch(() => {});
    startWatch();
  }

  /* сторож фоновой музыки: раз в секунду проверяет, что трек всё ещё играет.
     Возвращает звук после блокировки экрана, сворачивания приложения и т.п. */
  function startWatch() {
    if (watch) return;
    watch = setInterval(() => {
      const s = G.state && G.state.settings;
      if (!s) return;
      const bg = bgKit();
      if (bg) {
        if (bgEl && (bgEl.paused || bgEl.ended)) replayBg();
      } else if (isOn() && ctx && ctx.state === 'suspended' && timer) {
        ctx.resume().catch(() => {});
      }
    }, 1000);
  }

  function stopBg() {
    if (bgEl) { try { bgEl.pause(); } catch (e) {} }
    bgId = null;
  }

  function start() {
    if (timer || !ensure()) return;
    plan = plan || newPlan();
    nextAt = ctx.currentTime + 0.3;
    try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setTargetAtTime(vol(), ctx.currentTime, 0.4); } catch (e) {}
    schedule();
    timer = setInterval(schedule, 900);
  }

  function stop() {
    stopSynth();
    stopBg();
  }

  function sync() {
    const s = G.state && G.state.settings;
    const bg = bgKit();
    if (bg) { stopSynth(); startBg(bg); }
    else { stopBg(); if (isOn()) { if (!timer) start(); } else stopSynth(); }
    if (master && ctx && timer) master.gain.setTargetAtTime(vol(), ctx.currentTime, 0.15);
    if (bgEl) bgEl.volume = bgVol();
    if (bg) startWatch();
  }

  function setVolume() {
    if (master && ctx) master.gain.setTargetAtTime(vol(), ctx.currentTime, 0.1);
  }

  return {
    start, stop, sync, setVolume, isOn,
    resetPlan() { plan = newPlan(); },
    /* фоновая музыка: что играет сейчас */
    bgId: () => bgId,
    bgPlaying: () => !!(bgId && bgEl && !bgEl.paused && !bgEl.ended),
    bgTime: () => (bgEl ? (bgEl.currentTime || 0) : 0),
    bgDur: () => (bgEl && isFinite(bgEl.duration) && bgEl.duration > 0 ? bgEl.duration : 0),
    /* приглушить фон, пока в разделе «Музыка» слушают другой набор */
    setDuck: on => { ducked = !!on; if (bgEl) bgEl.volume = bgVol(); },
    bgName: () => {
      const kit = bgId && G.musicMap ? G.musicMap.get(bgId) : null;
      return kit ? kit.n : null;
    },
    setBg: id => {
      if (G.state && G.state.settings) { G.state.settings.bg = id || ''; }
      if (id) bgFail.delete(id);
      sync();
    },
    setAmbient: on => {
      if (G.state && G.state.settings) G.state.settings.ambient = !!on;
      sync();
    },
    /* для проверки: состояние аудиоконтекста и сколько нот уже сыграно */
    debug: () => ({
      on: isOn(), running: !!timer, notes, bg: bgId,
      state: ctx ? ctx.state : 'no-ctx',
      plan: plan ? plan.scaleName + ' ' + plan.tempo.toFixed(0) : null,
      bgPaused: bgEl ? bgEl.paused : null,
      bgSrc: bgEl ? bgEl.src.split('/').pop() : null,
      bgTime: bgEl ? +bgEl.currentTime.toFixed(2) : null,
      bgVol: bgEl ? +bgEl.volume.toFixed(2) : null,
    }),
  };
})();

/* ---------- тосты ---------- */
function toast(text, sub, kind) {
  const box = $('#toasts');
  if (!box) return;
  const t = el('div', 'toast ' + (kind || ''));
  t.innerHTML = `<div>${text}</div>${sub ? `<small>${sub}</small>` : ''}`;
  box.appendChild(t);
  setTimeout(() => {
    t.style.transition = 'opacity .3s, transform .3s';
    t.style.opacity = '0';
    t.style.transform = 'translateX(30px)';
    setTimeout(() => t.remove(), 320);
  }, 3300);
}

/* ---------- анимация денег ---------- */
function setMoney(v) {
  G.state.money = Math.max(0, Math.round(v));
  if (G.state.bound && typeof G.state.bound === 'object' && G.state.bound.money > G.state.money) {
    G.state.bound.money = G.state.money;
  }
  const st = G.state.stats;
  if (G.state.money > (st.maxMoney || 0)) st.maxMoney = G.state.money;
  if (G.state.money === 0 && (st.earned > 5000)) st.wentBroke = true;
  const b = $('#balance');
  if (b) {
    b.textContent = fmt(G.state.money);
    const pill = b.closest('.balance-pill');
    if (pill) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }
  }
  updateHeaderStats();
}
/* v > 0; boundPart — сколько из начисленного помечается ограниченным (true = всё) */
function addMoney(v, boundPart) {
  v = Math.round(Number(v) || 0);
  if (v > 0) G.state.stats.earned += v;
  setMoney(G.state.money + v);
  if (v > 0 && boundPart) {
    const bp = boundPart === true ? v : Math.max(0, Math.min(v, Math.round(Number(boundPart) || 0)));
    if (bp > 0) { const b = B(); b.money = Math.min(G.state.money, b.money + bp); }
  }
}
/* возврат замороженных средств (отмена заявки и т.п.) — без накрутки stats.earned */
function refundMoney(total, boundPart) {
  total = Math.max(0, Math.round(Number(total) || 0));
  if (!total) return;
  setMoney(G.state.money + total);
  const bp = Math.max(0, Math.min(total, Math.round(Number(boundPart) || 0)));
  if (bp > 0) { const b = B(); b.money = Math.min(G.state.money, b.money + bp); }
}
/* списывает v; ограниченные деньги тратятся первыми.
   Возвращает { ok, spent, boundUsed, freeUsed } или null при нехватке средств */
function spendMoneyEx(v) {
  v = Math.max(0, Math.round(Number(v) || 0));
  if (G.state.money < v) return null;
  const b = B();
  const bm = Math.min(b.money, G.state.money);
  const boundUsed = Math.min(bm, v);
  G.state.money -= v;
  G.state.stats.spent += v;
  b.money = bm - boundUsed;
  setMoney(G.state.money);
  return { ok: true, spent: v, boundUsed, freeUsed: v - boundUsed };
}
function spendMoney(v) {
  if (!spendMoneyEx(v)) { toast('Недостаточно средств', `Нужно ${fmtMoney(v)}`, 'bad'); return false; }
  return true;
}

/* ---------- задание по умолчанию ---------- */
/* задания обновляются каждый день: храним дату последней выдачи */
function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function defaultTasks() {
  return [
    { id: 'open5', type: 'open', name: 'Открыть 5 кейсов', desc: 'Откройте любые кейсы', target: 5, prog: 0, reward: 1100, claimed: false, icon: '📦' },
    { id: 'upg1', type: 'upgrade', name: 'Улучшить скин', desc: 'Успешно проведите апгрейд', target: 1, prog: 0, reward: 1900, claimed: false, icon: '📈' },
    { id: 'con1', type: 'contract', name: 'Создать контракт', desc: 'Обменяйте скины на контракт', target: 1, prog: 0, reward: 1500, claimed: false, icon: '🤝' },
    { id: 'sell5', type: 'sell', name: 'Продать 5 скинов', desc: 'Продайте любые скины на рынке', target: 5, prog: 0, reward: 900, claimed: false, icon: '💸' },
    { id: 'sellsum', type: 'sellsum', name: 'Продать скинов на 5 000 ₽', desc: 'Продавайте скины на рынке или через «Продать всё»', target: 5000, prog: 0, reward: 1000, claimed: false, icon: '💰' },
    { id: 'buy5', type: 'buy', name: 'Купить 5 скинов', desc: 'Купите скины на рынке', target: 5, prog: 0, reward: 900, claimed: false, icon: '🛒' },
    { id: 'spin1', type: 'wheel', name: 'Испытать фортуну', desc: 'Прокрутите колесо удачи', target: 1, prog: 0, reward: 2200, claimed: false, icon: '🎡' },
    { id: 'drop1', type: 'rare', name: 'Получить редкий скин', desc: 'Выбейте скин Тайного качества или лучше', target: 1, prog: 0, reward: 3800, claimed: false, icon: '⭐' },
  ];
}

/* ---------- новогодние задания (только в сезон) ---------- */
function nyTaskDefs() {
  return [
    { id: 'ny-advent', type: 'advent', ny: true, name: 'Открыть подарок адвента', desc: 'Забери подарок в новогоднем календаре', target: 1, prog: 0, reward: 2200, claimed: false, icon: '🎁' },
    { id: 'ny-wheel', type: 'nywheel', ny: true, name: 'Испытать зимнюю фортуну', desc: 'Крутани новогоднее колесо', target: 1, prog: 0, reward: 2600, claimed: false, icon: '❄' },
    { id: 'ny-case', type: 'nycase', ny: true, name: 'Новогодний охотник', desc: 'Открой 3 кейса в новогодний сезон', target: 3, prog: 0, reward: 3000, claimed: false, icon: '🎄' },
  ];
}
/* ---------- задания статуса Prime / Prime Elite ----------
   Prime получает 1 дополнительное задание, Prime Elite — все 3.
   Награда за обычные задания считается с множителем primeTaskMult(). */
function primeTaskDefs() {
  return [
    { id: 'p-open10', type: 'open', prime: 1, name: 'Открыть 10 кейсов', desc: 'Prime-задание: откройте любые кейсы', target: 10, prog: 0, reward: 1600, claimed: false, icon: '📦' },
    { id: 'p-sellsum2', type: 'sellsum', prime: 2, name: 'Продать скинов на 15 000 ₽', desc: 'Prime Elite-задание: продажи на рынке или через «Продать всё»', target: 15000, prog: 0, reward: 2400, claimed: false, icon: '💰' },
    { id: 'p-rare2', type: 'rare', prime: 2, name: 'Получить 2 редких скина', desc: 'Prime Elite-задание: скины Тайного качества или лучше', target: 2, prog: 0, reward: 3600, claimed: false, icon: '⭐' },
  ];
}
/* добавляет/убирает задания статуса в текущий список (по уровню Prime) */
function ensurePrimeTasks(silent) {
  const s = G.state;
  if (!s) return false;
  if (!Array.isArray(s.tasks)) s.tasks = defaultTasks();
  const tier = primeTier();
  let changed = false;
  for (const d of primeTaskDefs()) {
    const has = s.tasks.some(t => t && t.id === d.id);
    if (tier >= d.prime) {
      if (!has) { s.tasks.push(Object.assign({}, d, { prog: 0, claimed: false })); changed = true; }
    } else if (has) {
      s.tasks = s.tasks.filter(t => !(t && t.id === d.id));
      changed = true;
    }
  }
  if (changed) {
    if (!silent) saveGame();
    try { updateNavBadges(); } catch (e) {}
  }
  return changed;
}

/* добавляет новогодние задания в сезон и убирает их вне сезона */
function ensureNYTasks(silent) {
  const s = G.state;
  if (!s) return false;
  if (!Array.isArray(s.tasks)) s.tasks = defaultTasks();
  let changed = false;
  if (coreNY()) {
    for (const d of nyTaskDefs()) {
      if (!s.tasks.some(t => t && t.id === d.id)) { s.tasks.push(Object.assign({}, d)); changed = true; }
    }
  } else {
    const before = s.tasks.length;
    s.tasks = s.tasks.filter(t => !(t && t.ny));
    if (s.tasks.length !== before) changed = true;
  }
  if (changed) {
    if (!silent) saveGame();
    try { updateNavBadges(); } catch (e) {}
  }
  return changed;
}

/* новый день — новые задания. Возвращает true, если задания обновились */
function refreshDailyTasks(silent) {
  const s = G.state;
  if (!s) return false;
  const today = todayKey();
  if (s.tasksDay === today) return false;
  s.tasks = defaultTasks();
  for (const d of primeTaskDefs()) if (primeTier() >= d.prime) s.tasks.push(Object.assign({}, d));
  if (coreNY()) {
    for (const d of nyTaskDefs()) s.tasks.push(Object.assign({}, d));
  }
  s.tasksDay = today;
  s.taskAllDay = '';
  s.tasksLifetime = (s.tasksLifetime || 0) + 1;
  saveGame();
  if (!silent) toast('Новые задания!', 'Ежедневные задания обновились', 'gold');
  return true;
}

function incTask(type, amount = 1) {
  let changed = false;
  G.state.tasks.forEach(t => {
    if (t.claimed) return;
    if (t.type === type) {
      t.prog = Math.min(t.target, t.prog + amount);
      changed = true;
    }
  });
  if (changed) { renderProfile(); updateNavBadges(); saveGame(); }
}

/* ---------- инициализация ---------- */
async function initCore() {
  Audio2.init();
  await loadGameData();
  /* новый аккаунт (или старый без номера): берём следующий свободный
     последовательный ID по общему рейтингу, офлайн — по локальному счётчику */
  try {
    let rawSave = null;
    try {
      rawSave = localStorage.getItem(G.saveKey)
        || localStorage.getItem('cs2tycoon_save_v4')
        || localStorage.getItem('cs2tycoon_save_v3');
    } catch (e) {}
    let hasId = false;
    if (rawSave) {
      try {
        const sv = JSON.parse(rawSave);
        hasId = !!(sv && /^\d{6}$/.test(String(sv.playerId || '')));
      } catch (e) {}
    }
    if (!hasId && window.GameOnline && window.GameOnline.allocatePlayerId) {
      const pid = await Promise.race([
        window.GameOnline.allocatePlayerId(),
        new Promise(resolve => setTimeout(() => resolve(''), 5000)),
      ]);
      if (/^\d{6}$/.test(String(pid || ''))) presetPlayerId = String(pid);
    }
  } catch (e) {}
  loadGame();
  setMoney(G.state.money);
  if (window.GameNames) window.GameNames.applyRuNames();
  // новый день — новые задания
  try { refreshDailyTasks(false); } catch (e) {}
  try { ensureNYTasks(true); } catch (e) {}
  try { ensurePrimeTasks(true); } catch (e) {}
}

window.GameCore = {
  G, SEP, $, $$, el, clamp, rand, pick, fmt, fmtMoney, fmtShort,
  genPlayerId, adminHash, DEFAULT_ADMIN_HASH,
  invKey, parseKey, addItem, removeItem, removeItemEx, freeItemCount, removeFreeItem, invEntries, invValue, invCount,
  addSticker, removeSticker, removeStickerEx, freeStickerCount, stickerEntries, stickerInvCount, stickerInvValue,
  appliedStickers, appliedValue,
  MISC_TABS, miscList, miscEntries, miscInvCount, miscInvValue, addMisc, removeMisc, removeMiscEx, freeMiscCount,
  addXP, xpNeed, addMoney, refundMoney, setMoney, spendMoney, spendMoneyEx, toast, saveGame, incTask,
  PRIME_PRICE, primeTier, primeXpMult, primeTaskCount, primeTaskMult, primeUpgradeBonus, primeShopDiscount, primeDailyRareMult, weekKey,
  BOUND_FIELDS, BOUND_TOTAL, emptyBound, normalizeBound, boundCount, boundAdd, boundTake, freeCount,
  takeStock, addStock, isBoundMoney, setBoundMoney, boundTotal,
  mergeSave, newState, todayKey, defaultTasks, refreshDailyTasks, ensureNYTasks, nyTaskDefs, primeTaskDefs, ensurePrimeTasks, hardReset,
  Audio2, MusicPlayer, Ambient, initCore, renderProfile: () => {}, updateNavBadges: () => {}, updateHeaderStats: () => {},
};
