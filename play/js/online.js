/* =========================================================
   ОНЛАЙН-РЕЙТИНГ ИГРОКОВ (Nostr, kind 30078, d=cs2tycoon-lb-v2)
   Снапшот богатства публикуется с ключа игрока; таблица собирается
   из релеев, кэшируется в localStorage и работает офлайн.
   ========================================================= */
'use strict';

window.GameOnline = (() => {
  const RELAYS = [
    'wss://nos.lol',
    'wss://relay.primal.net',
    'wss://offchain.pub',
    'wss://relay.snort.social',
  ];
  const D_TAG = 'cs2tycoon-lb-v2';
  const KIND = 30078;
  const K_SK = 'cs2tycoon_nostr_sk';
  const K_FRIENDS = 'cs2tycoon_friends';
  const K_CACHE = 'cs2tycoon_lb_cache_v2';
  const PUB_MS = 45000;

  /* ---------- доступ разработчика ----------
     Публичный ключ администратора зашит в игру. Только события, подписанные
     этим ключом, считаются разрешением на доступ к панели разработчика.
     Секретный ключ есть только в версии разработчика (js/devmode.js). */
  const ADMIN_PUB = 'f3b2f133de5ec554cb70a63a542d9fbaa092bf995d3a7eefcc9c5c9a1abbda84';
  const KIND_GRANT = 30079;
  const D_GRANT = 'cs2tycoon-admin-v1:';
  const D_REDEEM = 'cs2tycoon-redeem-v1:';
  /* делегирование Dev-функций: администратор подписывает делегацию на ключ
     игрока (kind 30079), игрок — запрос на делегацию и отметку использования
     одноразового Dev-доступа. События с тегом cs2tycoon-deleg. */
  const D_DELEG = 'cs2tycoon-deleg-v1:';
  const D_DELEG_REQ = 'cs2tycoon-deleg-req-v1:';
  const D_DELEG_USED = 'cs2tycoon-deleg-used-v1:';
  const T_DELEG = 'cs2tycoon-deleg';
  /* типы доступа: admin — простая админка; admin_dev — админка + Dev;
     dev_once — полный доступ (админка + Dev) на один раз;
     dev_only — только Dev-функции, без простой админки */
  const ACCESS_MODES = ['admin', 'admin_dev', 'dev_once', 'dev_only'];
  /* команды администратора игроку: деньги, предметы, шансы */
  const KIND_CMD = 30080;
  const D_CMD = 'cs2tycoon-cmd-v1:';
  const K_APPLIED = 'cs2tycoon_applied_cmds';
  const K_CMDS = 'cs2tycoon_admin_cmds_v1';
  /* промокоды администратора (kind 30081) и их активации игроками (kind 30082) */
  const KIND_PROMO = 30081;
  const KIND_PROMO_REDEEM = 30082;
  const D_PROMO = 'cs2tycoon-promo-v1:';
  const D_PROMO_REDEEM = 'cs2tycoon-promo-redeem-v1:';
  const K_PROMOS = 'cs2tycoon_admin_promos_v1';
  const CMD_RE = /^[a-z0-9_-]{6,40}$/i;
  /* промокод — ровно 12 алфавитно-цифровых символов, без дефиса;
     код доступа к панели — xxxx-xxxx (8 символов с дефисом) */
  const CODE_RE = /^[A-Z0-9]{12}$/;
  const GRANT_CODE_RE = /^[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  /* старые коды доступа из 12 символов без дефиса ещё читаем из сети */
  const LEGACY_GRANT_CODE_RE = /^[A-Z0-9]{12}$/;
  const GRANT_ANY_RE = /^(?:[A-Z0-9]{4}-[A-Z0-9]{4}|[A-Z0-9]{12})$/;
  const INV_MAX = 400;

  let lastPublish = 0;
  let publishBusy = false;
  let publishTimer = null;
  let memCache = null;

  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const toHex = u8 => Array.from(u8).map(b => b.toString(16).padStart(2, '0')).join('');
  const fromHex = h => {
    const a = new Uint8Array(h.length / 2);
    for (let i = 0; i < a.length; i++) a[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    return a;
  };
  /* ID игрока — номер из 6 цифр: 000001 … 999999 */
  const ID_RE = /^\d{6}$/;

  function hasNostr() {
    return !!(window.NostrTools && window.NostrTools.generateSecretKey && window.NostrTools.SimplePool && window.NostrTools.finalizeEvent && window.NostrTools.verifyEvent);
  }

  /* ---------- версия разработчика ---------- */
  function devSkHex() {
    const d = window.GAME_DEV;
    const h = d && typeof d.sk === 'string' ? d.sk.trim().toLowerCase() : '';
    return /^[0-9a-f]{64}$/.test(h) ? h : '';
  }
  function isDevBuild() { return !!devSkHex(); }
  function devSecret() { const h = devSkHex(); return h ? fromHex(h) : null; }
  function devPub() {
    try { const sk = devSecret(); return sk && window.NostrTools ? window.NostrTools.getPublicKey(sk) : ''; } catch (e) { return ''; }
  }
  function adminPub() { return ADMIN_PUB; }

  /* ключ игрока для подписи событий (генерируется один раз и лежит локально) */
  function getSecret() {
    if (!hasNostr()) return null;
    let h = lsGet(K_SK, '');
    if (h && /^[0-9a-f]{64}$/i.test(h)) {
      try { return fromHex(h); } catch (e) {}
    }
    const sk = window.NostrTools.generateSecretKey();
    lsSet(K_SK, toHex(sk));
    return sk;
  }
  function getPub() {
    try {
      if (!hasNostr()) return '';
      const sk = getSecret();
      return sk ? window.NostrTools.getPublicKey(sk) : '';
    } catch (e) { return ''; }
  }

  /* ---------- оценка богатства ---------- */
  function agentsValue() {
    let v = 0;
    const owned = G.state.agentsOwned || {};
    for (const id in owned) {
      const n = owned[id] || 0;
      const a = G.agentMap.get(id);
      if (a && n > 0) v += (a.p || 0) * n;
    }
    return v;
  }
  function musicValue() {
    let v = 0;
    const owned = G.state.musicOwned || {};
    for (const id in owned) {
      const n = owned[id] || 0;
      const m = G.musicMap.get(id);
      if (m && n > 0) v += (m.p || 0) * n;
    }
    return v;
  }
  function stocksValue() {
    const s = G.state;
    let v = 0;
    for (const id in (s.caseStock || {})) {
      const c = G.cases.get(id), n = s.caseStock[id] || 0;
      if (c && n > 0) v += (c.price || 0) * n;
    }
    for (const id in (s.keyStock || {})) {
      const c = G.cases.get(id), n = s.keyStock[id] || 0;
      if (c && n > 0) v += (c.keyPrice || 0) * n;
    }
    for (const id in (s.capsuleStock || {})) {
      const n = s.capsuleStock[id] || 0;
      if (n <= 0) continue;
      const c = (typeof containerById === 'function') ? containerById(id) : null;
      if (c) v += (c.p || 0) * n;
    }
    return v;
  }

  /* компактный инвентарь для панели разработчика: [id, износ, ST, фаза, шаблон, float, кол-во] */
  function inventoryCompact() {
    const inv = (G.state && G.state.inv) || {};
    const rows = [];
    let total = 0;
    for (const k in inv) {
      const n = inv[k] || 0;
      if (n <= 0) continue;
      let p;
      try { p = parseKey(k); } catch (e) { continue; }
      const it = G.items.get(p.id);
      if (!it) continue;
      total += n;
      rows.push({ p, it, n });
    }
    rows.sort((a, b) => (b.it.p || 0) * b.n - (a.it.p || 0) * a.n);
    const arr = rows.slice(0, INV_MAX).map(r => [
      r.p.id,
      r.p.wear || '',
      r.p.st ? 1 : 0,
      r.p.phase || '',
      r.p.pat == null ? null : r.p.pat,
      r.p.flt == null ? null : Math.round(r.p.flt * 1e6) / 1e6,
      r.n,
    ]);
    let val = 0;
    try { val = invValue(); } catch (e) {}
    return { arr, total, val: Math.max(0, Math.round(val || 0)) };
  }

  /* остальное имущество для панели разработчика: [вид, id, кол-во]
     case — кейсы, key — ключи, cont — контейнеры, agent — агенты,
     music — музыка, sticker — наклейки, misc — коллекционное */
  const EXTRA_KINDS = ['case', 'key', 'cont', 'agent', 'music', 'sticker', 'misc'];
  const EXTRA_MAX = 300;
  function extraEntityExists(kind, id) {
    try {
      if (kind === 'case' || kind === 'key') return !!(G.cases && G.cases.get(id));
      if (kind === 'cont') return typeof containerById === 'function' && !!containerById(id);
      if (kind === 'agent') return !!(G.agentMap && G.agentMap.get(id));
      if (kind === 'music') return !!(G.musicMap && G.musicMap.get(id));
      if (kind === 'sticker') return !!(G.stickerMap && G.stickerMap.get(id));
      if (kind === 'misc') return !!(G.miscMap && G.miscMap.get(id));
    } catch (e) {}
    return false;
  }
  function inventoryExtra() {
    const s = G.state || {};
    const out = [];
    const pushMap = (kind, obj) => {
      if (!obj || typeof obj !== 'object') return;
      for (const id in obj) {
        const n = Math.round(Number(obj[id]) || 0);
        if (n <= 0) continue;
        if (!/^[a-z0-9_-]{3,40}$/i.test(id)) continue;
        if (!extraEntityExists(kind, id)) continue;
        out.push([kind, id, Math.min(99999, n)]);
      }
    };
    pushMap('case', s.caseStock);
    pushMap('key', s.keyStock);
    pushMap('cont', s.capsuleStock);
    pushMap('agent', s.agentsOwned);
    pushMap('music', s.musicOwned);
    pushMap('sticker', s.stickerInv);
    pushMap('misc', s.miscInv);
    return out.slice(0, EXTRA_MAX);
  }
  function normExtra(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const row of raw) {
      if (!Array.isArray(row) || row.length < 3) continue;
      const kind = String(row[0] || '');
      if (!EXTRA_KINDS.includes(kind)) continue;
      const id = String(row[1] || '');
      if (!/^[a-z0-9_-]{3,40}$/i.test(id)) continue;
      const n = Math.max(1, Math.min(99999, Math.round(Number(row[2]) || 1)));
      out.push([kind, id, n]);
      if (out.length >= EXTRA_MAX) break;
    }
    return out;
  }

  /* оформление профиля для общего рейтинга: аватар (в т.ч. своя картинка),
     рамка, обои, звание, медали и пара достижений. Своя картинка ужимается
     до 96px, чтобы событие оставалось компактным для релеев. */
  const avSmallCache = { src: '', out: '' };
  function smallAvatar(src) {
    if (!src) return '';
    if (avSmallCache.src === src) return avSmallCache.out;
    let out = src;
    try {
      const img = new Image();
      img.src = src;
      if (img.complete && img.naturalWidth) {
        const c = document.createElement('canvas');
        c.width = c.height = 96;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = (img.naturalWidth - side) / 2, sy = (img.naturalHeight - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, 96, 96);
        const u = c.toDataURL('image/webp', 0.8);
        if (/^data:image\/(png|jpeg|webp);base64,/.test(u)) out = u;
      }
    } catch (e) {}
    avSmallCache.src = src;
    avSmallCache.out = out;
    return out;
  }
  function buildProfileSnap() {
    const s = G.state;
    const p = (s && s.profile) || {};
    let ach = 0;
    try { ach = window.GameAch && window.GameAch.doneCount ? window.GameAch.doneCount() : 0; } catch (e) {}
    const out = {
      av: String(p.av || '').slice(0, 60),
      frame: String(p.frame || '').slice(0, 30),
      wall: String(p.wall || '').slice(0, 40),
      title: String(p.title || '').slice(0, 30),
      medals: Array.isArray(p.medals) ? p.medals.slice(0, 7).map(x => String(x || '').slice(0, 40)) : [],
      ach: Math.max(0, Math.round(Number(ach) || 0)),
      wins: Math.max(0, Math.round(Number(s.stats && s.stats.upWins) || 0)),
      contracts: Math.max(0, Math.round(Number(s.stats && s.stats.contracts) || 0)),
      prime: primeTier(),
      primeSince: (s.prime && s.prime.since) ? Math.max(0, Math.round(Number(s.prime.since) || 0)) : 0,
      status: String(p.status || '').replace(/[<>&"']/g, '').slice(0, 24),
    };
    if (out.av === 'a-custom' && typeof p.avImg === 'string' && /^data:image\/(png|jpeg|webp);base64,/i.test(p.avImg)) {
      const img = smallAvatar(p.avImg);
      if (img) out.avImg = img;
    }
    return out;
  }
  function normProfile(raw) {
    const p = raw && typeof raw === 'object' ? raw : {};
    const clean = (v, n) => String(v == null ? '' : v).replace(/[<>&"']/g, '').slice(0, n);
    const prime = Math.max(0, Math.min(2, Math.round(Number(p.prime) || 0)));
    const out = {
      av: clean(p.av, 60),
      frame: clean(p.frame, 30),
      wall: clean(p.wall, 40),
      title: clean(p.title, 30),
      medals: Array.isArray(p.medals) ? p.medals.slice(0, 7).map(x => clean(x, 40)).filter(Boolean) : [],
      ach: Math.max(0, Math.min(9999, Math.round(Number(p.ach) || 0))),
      wins: Math.max(0, Math.min(1e9, Math.round(Number(p.wins) || 0))),
      contracts: Math.max(0, Math.min(1e9, Math.round(Number(p.contracts) || 0))),
      prime,
      primeSince: prime ? Math.max(0, Math.round(Number(p.primeSince) || 0)) : 0,
      status: clean(p.status, 24).replace(/\s+/g, ' ').trim(),
    };
    const img = String(p.avImg || '');
    if (out.av === 'a-custom' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(img) && img.length <= 180000) out.avImg = img;
    return out;
  }

  function buildSnapshot() {
    const s = G.state;
    let inv = 0, stk = 0, misc = 0;
    try { inv = invValue(); } catch (e) {}
    try { stk = stickerInvValue(); } catch (e) {}
    try { misc = miscInvValue(); } catch (e) {}
    const wealth = Math.round(
      (s.money || 0) + inv + stk + misc + agentsValue() + musicValue() + stocksValue()
    );
    const bd = s.stats && s.stats.bestDrop;
    const bi = bd ? G.items.get(bd.id) : null;
    const bestDrop = bi ? (bi.w + (bi.s ? ' | ' + bi.s : '')) : '';
    let ic = { arr: [], total: 0, val: 0 };
    try { ic = inventoryCompact(); } catch (e) {}
    let ex = [];
    try { ex = inventoryExtra(); } catch (e) {}
    return {
      v: 1,
      id: s.playerId,
      name: (s.profile && s.profile.name) || 'Игрок',
      wealth: Math.max(0, wealth),
      level: s.level || 1,
      opened: (s.stats && s.stats.opened) || 0,
      bestDrop,
      inv: ic.arr,
      invN: ic.total,
      invV: ic.val,
      xinv: ex,
      pub: getPub(),
      pf: buildProfileSnap(),
      at: Date.now(),
    };
  }

  function normInv(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (const row of raw) {
      if (!Array.isArray(row) || row.length < 7) continue;
      const id = String(row[0] || '');
      if (!/^[a-z0-9_-]{3,40}$/i.test(id)) continue;
      const wear = String(row[1] || '').slice(0, 3).toUpperCase();
      const st = row[2] ? 1 : 0;
      const phase = String(row[3] || '').slice(0, 24);
      const patN = row[4] == null ? null : Number(row[4]);
      const pat = patN != null && isFinite(patN) ? Math.max(0, Math.min(999, Math.round(patN))) : null;
      const fltN = row[5] == null ? null : Number(row[5]);
      const flt = fltN != null && isFinite(fltN) ? Math.max(0, Math.min(1, fltN)) : null;
      const n = Math.max(1, Math.min(99999, Math.round(Number(row[6]) || 1)));
      out.push([id, wear, st, phase, pat, flt, n]);
      if (out.length >= INV_MAX) break;
    }
    return out;
  }

  function validEntry(x) {
    if (!x || typeof x !== 'object') return false;
    if (!ID_RE.test(String(x.id || ''))) return false;
    const w = Number(x.wealth);
    return isFinite(w) && w >= 0;
  }
  function normEntry(x) {
    return {
      v: 1,
      id: String(x.id),
      name: String(x.name || 'Игрок').replace(/[<>&]/g, '').slice(0, 24) || 'Игрок',
      wealth: Math.max(0, Math.round(Number(x.wealth) || 0)),
      level: Math.max(1, Math.round(Number(x.level) || 1)),
      opened: Math.max(0, Math.round(Number(x.opened) || 0)),
      bestDrop: String(x.bestDrop || '').slice(0, 80),
      inv: normInv(x.inv),
      invN: Math.max(0, Math.round(Number(x.invN) || 0)),
      invV: Math.max(0, Math.round(Number(x.invV) || 0)),
      xinv: normExtra(x.xinv),
      pub: /^[0-9a-f]{64}$/.test(String(x.pub || '').toLowerCase()) ? String(x.pub).toLowerCase() : '',
      pf: normProfile(x.pf),
      at: Number(x.at) || 0,
    };
  }
  function dedupe(list) {
    const map = new Map();
    for (const raw of list || []) {
      if (!validEntry(raw)) continue;
      const e = normEntry(raw);
      const p = map.get(e.id);
      if (!p || e.at > p.at) map.set(e.id, e);
    }
    return [...map.values()];
  }
  function mergeOwn(list, snap) {
    const all = dedupe(list);
    const s = normEntry(snap);
    const i = all.findIndex(e => e.id === s.id);
    if (i < 0) all.push(s);
    else if (s.at >= all[i].at) all[i] = s;
    return all;
  }

  function parseEvents(events) {
    const out = [];
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND) continue;
      const tags = ev.tags || [];
      const d = tags.find(t => t && t[0] === 'd');
      if (!d || d[1] !== D_TAG) continue;
      let data;
      try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (validEntry(data)) out.push(data);
    }
    return dedupe(out);
  }

  /* ---------- кэш ---------- */
  function readCache() {
    if (memCache) return memCache;
    try {
      const c = JSON.parse(lsGet(K_CACHE, 'null'));
      if (c && Array.isArray(c.entries)) { memCache = { at: Number(c.at) || 0, entries: dedupe(c.entries) }; return memCache; }
    } catch (e) {}
    memCache = { at: 0, entries: [] };
    return memCache;
  }
  function writeCache(entries, at) {
    memCache = { at: at || Date.now(), entries: dedupe(entries) };
    lsSet(K_CACHE, JSON.stringify(memCache));
  }
  function clearCache() {
    memCache = { at: 0, entries: [] };
    try { localStorage.removeItem(K_CACHE); } catch (e) {}
  }

  /* ---------- публикация ---------- */
  function publishSnapshot(force) {
    return new Promise(resolve => {
      if (!hasNostr()) { resolve(false); return; }
      /* локальная разработка и автотесты (localhost) не публикуют снапшоты в общий рейтинг */
      try {
        const h = String((window.location && window.location.hostname) || '').toLowerCase();
        if (h === 'localhost' || h === '127.0.0.1' || h === '0.0.0.0' || h === '::1' || h === '[::1]') { resolve(false); return; }
      } catch (e) {}
      const now = Date.now();
      if (!force && now - lastPublish < PUB_MS) { resolve(false); return; }
      if (publishBusy) { resolve(false); return; }

      const snap = buildSnapshot();
      /* свой снапшот сразу кладём в кэш, чтобы таблица не теряла игрока без сети */
      writeCache(mergeOwn(readCache().entries, snap), now);

      let ev;
      try {
        const sk = getSecret();
        if (!sk) { resolve(false); return; }
        ev = window.NostrTools.finalizeEvent({
          kind: KIND,
          created_at: Math.floor(now / 1000),
          tags: [['d', D_TAG], ['t', 'cs2tycoon']],
          content: JSON.stringify(snap),
        }, sk);
      } catch (e) { resolve(false); return; }

      let pool;
      try { pool = new window.NostrTools.SimplePool(); }
      catch (e) { resolve(false); return; }

      publishBusy = true;
      lastPublish = now;
      let finished = false;
      const finish = ok => {
        if (finished) return;
        finished = true;
        publishBusy = false;
        try { pool.close(RELAYS); } catch (e) {}
        resolve(ok);
      };
      const guard = setTimeout(() => finish(false), 8000);

      const pubs = RELAYS.map(r => {
        try {
          const arr = pool.publish([r], ev);
          return (arr && arr[0]) ? arr[0] : Promise.reject(new Error('no relay promise'));
        } catch (e) { return Promise.reject(e); }
      });
      Promise.allSettled(pubs).then(res => {
        clearTimeout(guard);
        finish(res.some(x => x.status === 'fulfilled'));
      });
    });
  }

  function schedulePublish(force) {
    if (!hasNostr()) return;
    if (publishTimer) return;
    const wait = force ? 0 : Math.max(0, PUB_MS - (Date.now() - lastPublish));
    publishTimer = setTimeout(() => {
      publishTimer = null;
      publishSnapshot(!!force);
    }, wait);
  }

  /* ---------- последовательный ID нового игрока ----------
     Следующий свободный номер после уже занятых в рейтинге (000001, 000002…).
     Локальный счётчик cs2tycoon_id_seq не даёт устройству повторять номера
     и служит запасным вариантом без сети. */
  const K_ID_SEQ = 'cs2tycoon_id_seq';
  function idSeq() {
    try { return Math.max(0, Math.floor(Number(localStorage.getItem(K_ID_SEQ)) || 0)); } catch (e) { return 0; }
  }
  function setIdSeq(n) {
    try { localStorage.setItem(K_ID_SEQ, String(n)); } catch (e) {}
  }
  async function allocatePlayerId() {
    const used = new Set();
    try {
      for (const e of (readCache().entries || [])) if (e && ID_RE.test(String(e.id || ''))) used.add(String(e.id));
    } catch (e) {}
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (online && hasNostr()) {
      let pool = null;
      try {
        pool = new window.NostrTools.SimplePool();
        const events = await Promise.race([
          pool.querySync(RELAYS, { kinds: [KIND], '#d': [D_TAG] }, { maxWait: 4000 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000)),
        ]);
        try { pool.close(RELAYS); } catch (e) {}
        pool = null;
        for (const ev of events || []) {
          if (!ev || ev.kind !== KIND) continue;
          const d = (ev.tags || []).find(t => t && t[0] === 'd');
          if (!d || d[1] !== D_TAG) continue;
          try {
            const data = JSON.parse(ev.content);
            if (data && ID_RE.test(String(data.id || ''))) used.add(String(data.id));
          } catch (e) {}
        }
      } catch (e) {
        if (pool) { try { pool.close(RELAYS); } catch (e2) {} }
      }
    }
    let n = idSeq() + 1;
    if (used.size) {
      while (n <= 999999 && used.has(String(n).padStart(6, '0'))) n++;
    }
    if (n > 999999) n = 999999;
    setIdSeq(n);
    return String(n).padStart(6, '0');
  }

  /* ---------- загрузка таблицы ---------- */
  async function fetchBoard(opts) {
    opts = opts || {};
    const snap = buildSnapshot();
    const cache = readCache();
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (online && hasNostr()) {
      let pool = null;
      try {
        pool = new window.NostrTools.SimplePool();
        const events = await Promise.race([
          pool.querySync(RELAYS, { kinds: [KIND], '#d': [D_TAG] }, { maxWait: 5500 }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 7500)),
        ]);
        try { pool.close(RELAYS); } catch (e) {}
        pool = null;
        const merged = mergeOwn(parseEvents(events), snap);
        writeCache(merged, Date.now());
        return { entries: merged, at: Date.now(), online: true, source: 'net', error: '' };
      } catch (e) {
        if (pool) { try { pool.close(RELAYS); } catch (e2) {} }
        const merged = mergeOwn(cache.entries, snap);
        return { entries: merged, at: cache.at || 0, online: false, source: 'cache', error: String(e && e.message || e) };
      }
    }
    const merged = mergeOwn(cache.entries, snap);
    return { entries: merged, at: cache.at || 0, online: false, source: 'cache', error: online ? 'no-nostr' : 'offline' };
  }

  /* ---------- доступ по одноразовым кодам (kind 30079) ----------
     Разработчик создаёт grant: d = cs2tycoon-admin-v1:<КОД>, подпись ключом
     администратора (он есть только в версии разработчика). Игрок при активации
     публикует redeem: d = cs2tycoon-redeem-v1:<КОД>, подпись ключом игрока.
     Код одноразовый: если redeem уже есть — код использован. */

  function normCode(v) {
    const s = String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
    return CODE_RE.test(s) ? s : '';
  }
  /* код доступа: новый формат xxxx-xxxx (8 символов с дефисом);
     старый формат из 12 символов без дефиса тоже принимаем для совместимости */
  function normGrantCode(v) {
    const s = String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (s.length === 8) return s.slice(0, 4) + '-' + s.slice(4);
    if (s.length === 12) return s;
    return '';
  }
  function randCode(n) {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    let rnd = null;
    try {
      if (window.crypto && window.crypto.getRandomValues) {
        rnd = new Uint32Array(n);
        window.crypto.getRandomValues(rnd);
      }
    } catch (e) { rnd = null; }
    for (let i = 0; i < n; i++) {
      const v = rnd ? rnd[i] : Math.floor(Math.random() * 4294967296);
      s += abc[v % abc.length];
    }
    return s;
  }
  /* промокод: 12 символов без дефиса */
  function genCode() { return randCode(12); }
  /* код доступа к панели: xxxx-xxxx */
  function genGrantCode() {
    const s = randCode(8);
    return s.slice(0, 4) + '-' + s.slice(4);
  }

  function verifyEv(ev) {
    try { return !!(window.NostrTools && window.NostrTools.verifyEvent && window.NostrTools.verifyEvent(ev)); }
    catch (e) { return false; }
  }
  function tagD(ev) {
    const d = (ev.tags || []).find(t => t && t[0] === 'd');
    return d && typeof d[1] === 'string' ? d[1] : '';
  }
  /* только валидные grant-события: подписаны ключом администратора
     (или ключом, которому администратор делегировал Dev-функции) */
  function parseGrantEvents(events, allowedPubs) {
    const out = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_GRANT) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      if (pk !== ADMIN_PUB && !(allowedPubs && allowedPubs.has(pk))) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_GRANT)) continue;
      const code = d.slice(D_GRANT.length);
      if (!GRANT_ANY_RE.test(code)) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'grant' || data.code !== code) continue;
      const to = String(data.to || '');
      if (to && !ID_RE.test(to)) continue;
      const mode = ACCESS_MODES.includes(String(data.mode || '')) ? String(data.mode) : 'admin';
      const once = mode === 'dev_once' || !!data.once;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      const prev = out.get(code);
      if (!prev || at >= prev.at) out.set(code, { code, to, at, mode, once, ev });
    }
    return out;
  }
  /* делегации Dev-функций: выдаёт только администратор (ADMIN_PUB).
     Запросы делегации и отметки использования подписывает сам игрок. */
  function parseDelegPack(events) {
    const delegs = new Map(), reqs = new Map(), used = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_GRANT) continue;
      if (!verifyEv(ev)) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      const d = tagD(ev);
      const isDeleg = d.startsWith(D_DELEG);
      const isReq = d.startsWith(D_DELEG_REQ);
      const isUsed = d.startsWith(D_DELEG_USED);
      if (!isDeleg && !isReq && !isUsed) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data) continue;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      if (isDeleg) {
        if (pk !== ADMIN_PUB) continue;
        if (data.t !== 'deleg') continue;
        const to = String(data.to || '');
        const pub = String(data.pub || '').toLowerCase();
        if (!ID_RE.test(to) || !/^[0-9a-f]{64}$/.test(pub)) continue;
        if (d !== D_DELEG + to) continue;
        const mode = ACCESS_MODES.includes(String(data.mode || '')) ? String(data.mode) : 'admin_dev';
        const prev = delegs.get(to);
        if (!prev || at >= prev.at) delegs.set(to, { to, pub, mode, active: !!data.active, at, ev });
      } else if (isReq) {
        if (data.t !== 'deleg-req') continue;
        const to = String(data.to || '');
        const pub = String(data.pub || '').toLowerCase();
        if (to !== d.slice(D_DELEG_REQ.length) || !ID_RE.test(to) || !/^[0-9a-f]{64}$/.test(pub)) continue;
        if (pk !== pub) continue;
        const prev = reqs.get(to);
        if (!prev || at >= prev.at) reqs.set(to, { to, pub, at, ev });
      } else if (isUsed) {
        if (data.t !== 'deleg-used') continue;
        const to = String(data.to || '');
        const pub = String(data.pub || '').toLowerCase();
        if (to !== d.slice(D_DELEG_USED.length) || !ID_RE.test(to) || !/^[0-9a-f]{64}$/.test(pub)) continue;
        if (pk !== pub) continue;
        const prev = used.get(to);
        if (!prev || at >= prev.at) used.set(to, { to, pub, at, ev });
      }
    }
    return { delegs, reqs, used };
  }
  /* публичные ключи, которым сейчас разрешены админ-операции */
  function activeDelegPubs(pack) {
    const set = new Set([ADMIN_PUB]);
    if (!pack || !pack.delegs) return set;
    for (const d of pack.delegs.values()) {
      if (!d.active || !d.pub) continue;
      if (d.mode === 'dev_once' || d.mode === 'dev_only' || d.mode === 'admin_dev') {
        if (d.mode === 'dev_once' && pack.used) {
          const u = pack.used.get(d.to);
          if (u && u.pub === d.pub && u.at >= d.at) continue;
        }
        set.add(d.pub);
      }
    }
    return set;
  }
  /* локальный Dev-доступ (для публичной сборки с выданным доступом) */
  function localDevAccess() {
    try {
      const g = G && G.state && G.state.admin && G.state.admin.granted;
      if (!g || typeof g !== 'object') return '';
      const m = String(g.mode || '');
      return (m === 'admin_dev' || m === 'dev_once' || m === 'dev_only') ? m : '';
    } catch (e) { return ''; }
  }
  /* кто подписывает админ-события: в dev-сборке — ключ администратора,
     в публичной с выданным Dev-доступом — ключ игрока (по делегации) */
  function adminSigner() {
    if (isDevBuild()) {
      if (devPub() !== ADMIN_PUB) return { error: 'Ключ разработчика не совпадает с ключом доступа' };
      return { sk: devSecret(), pub: ADMIN_PUB, delegated: false };
    }
    if (!localDevAccess()) return { error: 'Это не версия разработчика' };
    const sk = getSecret();
    if (!sk) return { error: 'Нет ключа игрока' };
    return { sk, pub: getPub(), delegated: true };
  }
  /* валидные redeem-события (подписаны ключом любого игрока) */
  function parseRedeems(events) {
    const out = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_GRANT) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_REDEEM)) continue;
      const code = d.slice(D_REDEEM.length);
      if (!GRANT_ANY_RE.test(code)) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'redeem' || data.code !== code) continue;
      const by = String(data.by || '');
      if (!ID_RE.test(by)) continue;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      const prev = out.get(code);
      if (!prev || at < prev.at) out.set(code, { code, by, at, ev });
    }
    return out;
  }

  async function queryEvents(filters) {
    if (!hasNostr()) return { online: false, events: [], error: 'no-nostr' };
    let pool = null;
    try {
      pool = new window.NostrTools.SimplePool();
      const jobs = filters.map(f => pool.querySync(RELAYS, f, { maxWait: 5500 }));
      const res = await Promise.race([
        Promise.allSettled(jobs),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 7500)),
      ]);
      try { pool.close(RELAYS); } catch (e) {}
      pool = null;
      const events = [];
      let good = 0;
      for (const r of res) if (r.status === 'fulfilled') { good++; for (const ev of r.value || []) events.push(ev); }
      if (!good && res.length) return { online: false, events: [], error: 'relays' };
      return { online: true, events, error: '' };
    } catch (e) {
      if (pool) { try { pool.close(RELAYS); } catch (e2) {} }
      return { online: false, events: [], error: String(e && e.message || e) };
    }
  }

  /* публикация события: ждём хотя бы один релей; после первого успеха даём
     остальным немного времени, чтобы код дошёл до большего числа релеев */
  function publishEvent(ev) {
    return new Promise(resolve => {
      let pool = null;
      try { pool = new window.NostrTools.SimplePool(); } catch (e) { resolve({ ok: false, count: 0 }); return; }
      let finished = false, count = 0, pending = RELAYS.length, afterTimer = null;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (afterTimer) clearTimeout(afterTimer);
        try { pool.close(RELAYS); } catch (e) {}
        resolve({ ok: count > 0, count });
      };
      const guard = setTimeout(finish, 8000);
      const done = ok => {
        if (finished) return;
        if (ok) {
          count++;
          if (count === 1) afterTimer = setTimeout(() => { clearTimeout(guard); finish(); }, 1500);
        }
        if (--pending <= 0) { clearTimeout(guard); finish(); }
      };
      for (const r of RELAYS) {
        try {
          const arr = pool.publish([r], ev);
          const pr = (arr && arr[0]) ? arr[0] : Promise.reject(new Error('no relay promise'));
          pr.then(() => done(true), () => done(false));
        } catch (e) { done(false); }
      }
    });
  }

  /* кэш выданных кодов для панели разработчика (чтобы список был виден и без сети) */
  const K_GRANTS = 'cs2tycoon_admin_grants_v1';
  function readGrantsCache() {
    try {
      const c = JSON.parse(lsGet(K_GRANTS, 'null'));
      if (c && Array.isArray(c.grants)) {
        return {
          at: Number(c.at) || 0,
          grants: c.grants.filter(g => g && GRANT_ANY_RE.test(String(g.code || ''))).map(g => ({ code: String(g.code), to: ID_RE.test(String(g.to || '')) ? String(g.to) : '', at: Number(g.at) || 0 })),
          redeems: (Array.isArray(c.redeems) ? c.redeems : []).filter(r => r && GRANT_ANY_RE.test(String(r.code || ''))).map(r => ({ code: String(r.code), by: String(r.by || ''), at: Number(r.at) || 0 })),
        };
      }
    } catch (e) {}
    return { at: 0, grants: [], redeems: [] };
  }
  function writeGrantsCache(grants, redeems) {
    try {
      lsSet(K_GRANTS, JSON.stringify({
        at: Date.now(),
        grants: (grants || []).map(g => ({ code: g.code, to: g.to || '', at: g.at || 0 })),
        redeems: (redeems || []).map(r => ({ code: r.code, by: r.by || '', at: r.at || 0 })),
      }));
    } catch (e) {}
  }

  /* создать и опубликовать разрешение (только версия разработчика
     или публичная сборка с выданным Dev-доступом).
     to — ID игрока (пусто — код может активировать любой игрок).
     opts.mode — тип доступа: admin | admin_dev | dev_once | dev_only. */
  async function publishGrant(code, to, opts) {
    code = normGrantCode(code);
    to = String(to == null ? '' : to).trim();
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    if (!GRANT_CODE_RE.test(code)) return { ok: false, error: 'Код доступа должен быть в формате xxxx-xxxx (A–Z, 0–9)' };
    if (to && !ID_RE.test(to)) return { ok: false, error: 'ID игрока — 6 цифр' };
    const signer = adminSigner();
    if (signer.error) return { ok: false, error: signer.error };
    const sk = signer.sk;
    const mode = ACCESS_MODES.includes(String(opts && opts.mode || '')) ? String(opts.mode) : 'admin';
    const now = Date.now();
    let ev;
    try {
      const tags = [['d', D_GRANT + code], ['t', 'cs2tycoon-admin']];
      if (to) tags.push(['p', to]);
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_GRANT,
        created_at: Math.floor(now / 1000),
        tags,
        content: JSON.stringify({ v: 1, t: 'grant', code, to, at: now, mode, once: mode === 'dev_once' }),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать: ' + (e && e.message || e) }; }
    const pub = await publishEvent(ev);
    if (!pub.ok) return { ok: false, error: 'Не удалось отправить в релеи. Проверь интернет и попробуй ещё раз.' };
    return { ok: true, code, to, mode, at: now, relays: pub.count };
  }

  /* список всех выданных кодов и их активаций (для панели разработчика) */
  async function fetchGrants() {
    const res = await queryEvents([
      { kinds: [KIND_GRANT], authors: [ADMIN_PUB], limit: 500 },
      { kinds: [KIND_GRANT], '#t': ['cs2tycoon-admin'], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) {
      const c = readGrantsCache();
      return { online: false, grants: c.grants, redeems: c.redeems, error: res.error || 'offline' };
    }
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const grants = [...parseGrantEvents(res.events, allowed).values()].sort((a, b) => b.at - a.at);
    const redeems = [...parseRedeems(res.events).values()];
    writeGrantsCache(grants, redeems);
    return { online: true, grants, redeems, error: '' };
  }

  /* найти grant и redeem по конкретному коду */
  async function findGrant(code) {
    code = normGrantCode(code);
    if (!GRANT_ANY_RE.test(code)) return { online: true, grant: null, redeem: null, error: 'format' };
    const res = await queryEvents([
      { kinds: [KIND_GRANT], '#d': [D_GRANT + code] },
      { kinds: [KIND_GRANT], '#d': [D_REDEEM + code] },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) return { online: false, grant: null, redeem: null, error: res.error || 'offline' };
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const gEv = [], rEv = [];
    for (const ev of res.events) {
      const d = tagD(ev);
      if (d === D_GRANT + code) gEv.push(ev);
      else if (d === D_REDEEM + code) rEv.push(ev);
    }
    return {
      online: true,
      grant: parseGrantEvents(gEv, allowed).get(code) || null,
      redeem: parseRedeems(rEv).get(code) || null,
      error: '',
    };
  }

  /* подтвердить код ключом игрока: публикуем redeem; без подтверждения в сети код не тратится */
  async function activateGrant(code, grant) {
    const myId = G.state.playerId;
    if (grant && grant.to && grant.to !== myId) return { ok: false, msg: 'Этот код выдан другому игроку' };
    const sk = getSecret();
    if (!sk) return { ok: false, msg: 'Нет ключа игрока' };
    const now = Date.now();
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_GRANT,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_REDEEM + code], ['t', 'cs2tycoon-admin']],
        content: JSON.stringify({ v: 1, t: 'redeem', code, by: myId, at: now }),
      }, sk);
    } catch (e) { return { ok: false, msg: 'Не удалось подписать подтверждение' }; }
    const pub = await publishEvent(ev);
    if (!pub.ok) return { ok: false, msg: 'Нет связи с релеями. Код не потрачен — попробуй ещё раз.' };
    return { ok: true, code, at: now };
  }

  /* активация одноразового кода игроком (простая сборка) */
  async function redeemCode(code) {
    code = normGrantCode(code);
    if (!GRANT_ANY_RE.test(code)) return { ok: false, msg: 'Код доступа должен быть в формате xxxx-xxxx (A–Z, 0–9)' };
    if (!hasNostr()) return { ok: false, msg: 'Нет модуля Nostr' };
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return { ok: false, msg: 'Нужен интернет: код проверяется через релеи Nostr' };
    const r = await findGrant(code);
    if (!r.online) return { ok: false, msg: 'Не удалось связаться с релеями. Проверь интернет и попробуй ещё раз.' };
    if (!r.grant) return { ok: false, msg: 'Код не найден или недействителен' };
    if (r.redeem) return { ok: false, msg: r.redeem.by === G.state.playerId ? 'Этот код уже активирован' : 'Код уже использован' };
    if (r.grant.to && r.grant.to !== G.state.playerId) return { ok: false, msg: 'Код выдан другому игроку' };
    const act = await activateGrant(code, r.grant);
    if (!act.ok) return act;
    return { ok: true, code, at: act.at, to: r.grant.to || '', mode: r.grant.mode || 'admin', once: !!r.grant.once };
  }

  /* авто-активация: ищем неиспользованный код, выданный лично этому ID */
  async function fetchMyGrant() {
    if (!hasNostr()) return { ok: false, reason: 'no-nostr', msg: '' };
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return { ok: false, reason: 'offline', msg: '' };
    const myId = G.state.playerId;
    /* Релеи не индексируют тег p со значением из 6 цифр, поэтому берём все
       разрешения администратора и отбираем адресованные этому ID на клиенте. */
    const res = await queryEvents([
      { kinds: [KIND_GRANT], authors: [ADMIN_PUB], limit: 500 },
      { kinds: [KIND_GRANT], '#t': ['cs2tycoon-admin'], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) return { ok: false, reason: 'offline', msg: '' };
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const grants = [...parseGrantEvents(res.events, allowed).values()]
      .filter(g => g.to === myId)
      .sort((a, b) => b.at - a.at);
    if (!grants.length) return { ok: false, reason: 'none', msg: '' };
    const rr = await queryEvents([{ kinds: [KIND_GRANT], '#d': grants.map(g => D_REDEEM + g.code) }]);
    if (!rr.online) return { ok: false, reason: 'offline', msg: '' };
    const redeems = parseRedeems(rr.events);
    for (const g of grants) {
      if (redeems.has(g.code)) continue;
      const act = await activateGrant(g.code, g);
      if (act.ok) return { ok: true, code: g.code, at: act.at, mode: g.mode || 'admin', once: !!g.once };
    }
    return { ok: false, reason: 'used', msg: '' };
  }

  /* ---------- делегирование Dev-функций и доступ по ID ---------- */
  async function publishDelegation(toId, pub, active, mode) {
    toId = String(toId == null ? '' : toId).trim();
    pub = String(pub == null ? '' : pub).trim().toLowerCase();
    if (!ID_RE.test(toId)) return { ok: false, error: 'ID игрока — 6 цифр' };
    if (!/^[0-9a-f]{64}$/.test(pub)) return { ok: false, error: 'Нет ключа игрока для делегации' };
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    if (devPub() !== ADMIN_PUB) return { ok: false, error: 'Ключ разработчика не совпадает с ключом доступа' };
    const sk = devSecret();
    const m = ACCESS_MODES.includes(String(mode || '')) ? String(mode) : 'admin_dev';
    const now = Date.now();
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_GRANT,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_DELEG + toId], ['t', T_DELEG], ['p', toId]],
        content: JSON.stringify({ v: 1, t: 'deleg', to: toId, pub, active: !!active, mode: m, at: now }),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать делегацию: ' + (e && e.message || e) }; }
    const p = await publishEvent(ev);
    if (!p.ok) return { ok: false, error: 'Не удалось отправить делегацию в релеи' };
    return { ok: true, to: toId, pub, active: !!active, mode: m, at: now, relays: p.count };
  }

  const K_DELEG_REQ = 'cs2tycoon_deleg_req_v1';
  async function publishDelegRequest(force) {
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    const sk = getSecret();
    if (!sk) return { ok: false, error: 'Нет ключа игрока' };
    const myId = G.state.playerId;
    const pub = getPub();
    if (!/^[0-9a-f]{64}$/.test(pub)) return { ok: false, error: 'Нет ключа игрока' };
    const key = myId + ':' + pub;
    let prev = null;
    try { prev = JSON.parse(lsGet(K_DELEG_REQ, 'null')); } catch (e) {}
    if (!force && prev && prev.key === key && Date.now() - (prev.at || 0) < 8 * 60 * 1000) return { ok: true, skipped: true };
    const now = Date.now();
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_GRANT,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_DELEG_REQ + myId], ['t', T_DELEG]],
        content: JSON.stringify({ v: 1, t: 'deleg-req', to: myId, pub, at: now }),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать запрос' }; }
    const p = await publishEvent(ev);
    if (!p.ok) return { ok: false, error: 'Не удалось отправить запрос делегации' };
    lsSet(K_DELEG_REQ, JSON.stringify({ key, at: now }));
    return { ok: true, at: now };
  }

  async function publishDelegUsed() {
    if (!hasNostr()) return { ok: false };
    const sk = getSecret();
    if (!sk) return { ok: false };
    const myId = G.state.playerId;
    const pub = getPub();
    if (!/^[0-9a-f]{64}$/.test(pub)) return { ok: false };
    const now = Date.now();
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_GRANT,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_DELEG_USED + myId], ['t', T_DELEG]],
        content: JSON.stringify({ v: 1, t: 'deleg-used', to: myId, pub, at: now }),
      }, sk);
    } catch (e) { return { ok: false }; }
    const p = await publishEvent(ev);
    return { ok: !!p.ok, at: now };
  }

  /* проверить, активна ли моя делегация Dev-функций */
  async function findMyDelegation() {
    if (!hasNostr()) return { online: false, active: false, mode: '', at: 0 };
    const myId = G.state.playerId;
    const pub = getPub();
    if (!/^[0-9a-f]{64}$/.test(pub)) return { online: false, active: false, mode: '', at: 0 };
    const res = await queryEvents([{ kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 }]);
    if (!res.online) return { online: false, active: false, mode: '', at: 0 };
    const pack = parseDelegPack(res.events);
    const d = pack.delegs.get(myId);
    if (!d || d.pub !== pub) return { online: true, active: false, mode: '', at: 0 };
    let active = !!d.active && (d.mode === 'admin_dev' || d.mode === 'dev_once' || d.mode === 'dev_only');
    if (active && d.mode === 'dev_once') {
      const u = pack.used.get(myId);
      if (u && u.pub === pub && u.at >= d.at) active = false;
    }
    return { online: true, active, mode: active ? d.mode : '', at: d.at || 0 };
  }

  /* список делегаций, запросов и отметок использования (для панели разработчика) */
  async function fetchDelegations() {
    const res = await queryEvents([{ kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 }]);
    if (!res.online) return { online: false, delegs: [], reqs: [], used: [], error: res.error || 'offline' };
    const pack = parseDelegPack(res.events);
    return {
      online: true,
      delegs: [...pack.delegs.values()],
      reqs: [...pack.reqs.values()],
      used: [...pack.used.values()],
      error: '',
    };
  }

  /* ---------- команды администратора игроку (kind 30080) ----------
     Разработчик подписывает команду своим ключом (ADMIN_PUB): выдать или
     забрать деньги/предмет, выдать статус Prime / Prime Elite, настроить
     шансы и удачу. Клиент игрока проверяет подпись, применяет команды,
     адресованные его ID, и запоминает их id, чтобы не применить дважды. */
  function appliedCmds() {
    try {
      const a = JSON.parse(lsGet(K_APPLIED, '[]'));
      return Array.isArray(a) ? a.filter(x => typeof x === 'string') : [];
    } catch (e) { return []; }
  }
  function markCmdApplied(id) {
    id = String(id || '');
    if (!CMD_RE.test(id)) return;
    const a = appliedCmds();
    if (a.includes(id)) return;
    a.push(id);
    if (a.length > 500) a.splice(0, a.length - 500);
    lsSet(K_APPLIED, JSON.stringify(a));
  }

  const CMD_OPS = ['money', 'item', 'chances', 'block', 'access', 'prime', 'id', 'profile', 'level', 'stats', 'cosmetics', 'bound', 'trade', 'reset', 'notify', 'settings'];

  function parseCmdEvents(events, allowedPubs) {
    const out = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_CMD) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      if (pk !== ADMIN_PUB && !(allowedPubs && allowedPubs.has(pk))) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_CMD)) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'cmd') continue;
      const id = String(data.id || '');
      const to = String(data.to || '');
      const op = String(data.op || '');
      if (!CMD_RE.test(id) || d !== D_CMD + id) continue;
      if (!ID_RE.test(to)) continue;
      if (!CMD_OPS.includes(op)) continue;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      const prev = out.get(id);
      if (!prev || at >= prev.at) out.set(id, { id, to, op, at, data, ev });
    }
    return out;
  }

  function readCmdsCache() {
    try {
      const c = JSON.parse(lsGet(K_CMDS, 'null'));
      if (c && Array.isArray(c.commands)) return c.commands.filter(x => x && CMD_RE.test(String(x.id || '')) && ID_RE.test(String(x.to || '')) && CMD_OPS.includes(x.op));
    } catch (e) {}
    return [];
  }
  function writeCmdsCache(commands) {
    try {
      const arr = (commands || []).slice(0, 200).map(c => ({ id: c.id, to: c.to, op: c.op, at: c.at || 0, data: c.data || {} }));
      lsSet(K_CMDS, JSON.stringify({ at: Date.now(), commands: arr }));
    } catch (e) {}
  }

  /* опубликовать команду игроку (версия разработчика или выданный Dev-доступ) */
  async function publishCommand(toId, op, payload) {
    toId = String(toId == null ? '' : toId).trim();
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    if (!ID_RE.test(toId)) return { ok: false, error: 'ID игрока — 6 цифр' };
    const signer = adminSigner();
    if (signer.error) return { ok: false, error: signer.error };
    payload = payload || {};
    const body = { v: 1, t: 'cmd', op };
    if (op === 'money') {
      const mode = String(payload.mode || '');
      let amount = Number(payload.amount);
      if (mode !== 'add' && mode !== 'set') return { ok: false, error: 'Неверный режим денег' };
      if (!isFinite(amount) || (mode === 'add' && !amount)) return { ok: false, error: 'Укажи сумму' };
      amount = Math.round(amount);
      if (Math.abs(amount) > 1e12) return { ok: false, error: 'Слишком большая сумма' };
      if (mode === 'set') { amount = Math.abs(amount); }
      body.mode = mode;
      body.amount = amount;
    } else if (op === 'item') {
      const act = String(payload.act || '');
      const kind = String(payload.kind || 'skin');
      const itemId = String(payload.itemId || '');
      if (act !== 'give' && act !== 'take') return { ok: false, error: 'Неверное действие с предметом' };
      if (!/^[a-z0-9_-]{3,40}$/i.test(itemId)) return { ok: false, error: 'Не выбран предмет' };
      if (kind === 'skin') {
        if (!G || !G.items || !G.items.get(itemId)) return { ok: false, error: 'Такого предмета нет в игре' };
      } else if (!EXTRA_KINDS.includes(kind) || !extraEntityExists(kind, itemId)) {
        return { ok: false, error: 'Такого предмета нет в игре' };
      }
      const qty = Math.max(1, Math.min(999, Math.round(Number(payload.qty) || 1)));
      body.kind = kind;
      body.act = act;
      body.itemId = itemId;
      body.qty = qty;
      if (kind === 'skin') {
        const wear = payload.wear ? String(payload.wear).slice(0, 3).toUpperCase() : null;
        const phase = payload.phase ? String(payload.phase).slice(0, 24) : null;
        const patN = payload.pat == null || payload.pat === '' ? null : Number(payload.pat);
        const pat = patN != null && isFinite(patN) ? Math.max(0, Math.min(999, Math.round(patN))) : null;
        const fltN = payload.flt == null || payload.flt === '' ? null : Number(payload.flt);
        const flt = fltN != null && isFinite(fltN) ? Math.max(0, Math.min(1, fltN)) : null;
        body.wear = wear;
        body.st = !!payload.st;
        body.phase = phase;
        body.pat = pat;
        body.flt = flt;
      }
    } else if (op === 'chances') {
      if (payload.reset) {
        body.reset = true;
      } else {
        const ch = {};
        if (payload.chances && typeof payload.chances === 'object') {
          for (const k of ['extraordinary', 'covert', 'classified', 'restricted', 'milspec']) {
            if (payload.chances[k] == null) continue;
            const v = Number(payload.chances[k]);
            if (!isFinite(v)) continue;
            ch[k] = Math.round(Math.max(0, Math.min(100, v)) * 10) / 10;
          }
        }
        let luck = null;
        if (payload.luck != null && isFinite(Number(payload.luck))) luck = Math.max(0, Math.min(100, Math.round(Number(payload.luck))));
        if (!Object.keys(ch).length && luck == null) return { ok: false, error: 'Нет значений шансов' };
        if (Object.keys(ch).length) body.chances = ch;
        if (luck != null) body.luck = luck;
      }
    } else if (op === 'block') {
      if (typeof payload.blocked !== 'boolean') return { ok: false, error: 'Неверное состояние блокировки' };
      body.blocked = payload.blocked;
    } else if (op === 'access') {
      if (payload.revoke) {
        body.revoke = true;
      } else {
        const mode = String(payload.mode || 'admin');
        if (!ACCESS_MODES.includes(mode)) return { ok: false, error: 'Неверный тип доступа' };
        body.mode = mode;
        body.once = mode === 'dev_once';
        if (payload.pub && /^[0-9a-f]{64}$/.test(String(payload.pub))) body.pub = String(payload.pub);
      }
    } else if (op === 'prime') {
      const tier = Math.round(Number(payload.tier));
      if (!isFinite(tier) || tier < 0 || tier > 2) return { ok: false, error: 'Неверный статус Prime' };
      body.tier = tier;
    } else if (op === 'id') {
      const newId = String(payload.newId || '').replace(/\D/g, '');
      if (!ID_RE.test(newId)) return { ok: false, error: 'Новый ID — 6 цифр' };
      if (newId === toId) return { ok: false, error: 'Новый ID совпадает с текущим' };
      body.newId = newId;
    } else if (op === 'profile') {
      const clean = (v, n) => String(v == null ? '' : v).replace(/[<>&"']/g, '').trim().slice(0, n);
      let any = false;
      if (payload.name != null) { const v = clean(payload.name, 18); if (!v) return { ok: false, error: 'Имя не может быть пустым' }; body.name = v; any = true; }
      if (payload.title != null) { body.title = clean(payload.title, 30); any = true; }
      if (payload.av != null) { body.av = clean(payload.av, 60); any = true; }
      if (payload.frame != null) { body.frame = clean(payload.frame, 30); any = true; }
      if (payload.wall != null) { body.wall = clean(payload.wall, 40); any = true; }
      if (Array.isArray(payload.medals)) {
        body.medals = payload.medals.slice(0, 5).map(x => clean(x, 40)).filter(Boolean);
        any = true;
      }
      if (!any) return { ok: false, error: 'Нет полей профиля' };
    } else if (op === 'level') {
      if (payload.level != null) {
        const lv = Math.round(Number(payload.level));
        if (!isFinite(lv) || lv < 1 || lv > 999) return { ok: false, error: 'Уровень 1–999' };
        body.level = lv;
      }
      if (payload.xp != null) {
        const xp = Math.round(Number(payload.xp));
        if (!isFinite(xp) || xp < 0 || xp > 1e12) return { ok: false, error: 'Неверный XP' };
        body.xp = xp;
      }
      if (body.level == null && body.xp == null) return { ok: false, error: 'Укажи уровень или XP' };
    } else if (op === 'stats') {
      const OK = ['opened', 'earned', 'spent', 'upgrades', 'contracts', 'upWins', 'upLosses', 'bought', 'sold', 'casesBought', 'capsulesOpened', 'keysBought', 'stickersApplied', 'miscBought', 'tasksDone', 'bestDropValue', 'bestUpValue', 'bestSell', 'bursts', 'knives', 'gloves', 'stattrak', 'phases', 'nyAdvent', 'nyRewards'];
      const fields = {};
      if (payload.fields && typeof payload.fields === 'object') {
        for (const k of OK) {
          if (payload.fields[k] == null) continue;
          const v = Math.round(Number(payload.fields[k]));
          if (!isFinite(v) || v < 0 || v > 1e12) continue;
          fields[k] = v;
        }
      }
      if (!Object.keys(fields).length) return { ok: false, error: 'Нет допустимых статов' };
      body.fields = fields;
    } else if (op === 'cosmetics') {
      const kind = String(payload.kind || 'all');
      if (!['all', 'medals', 'achievements', 'walls', 'frames'].includes(kind)) return { ok: false, error: 'Неверный вид косметики' };
      body.kind = kind;
      body.revoke = !!payload.revoke;
    } else if (op === 'bound') {
      const action = String(payload.action || '');
      if (!['clear', 'money', 'all'].includes(action)) return { ok: false, error: 'Неверное действие ограничений' };
      body.action = action;
    } else if (op === 'trade') {
      let any = false;
      if (typeof payload.banned === 'boolean') { body.banned = payload.banned; any = true; }
      if (payload.reason != null) { body.reason = String(payload.reason).replace(/[<>]/g, '').slice(0, 120); any = true; }
      if (payload.clearHistory === true) { body.clearHistory = true; any = true; }
      if (!any) return { ok: false, error: 'Нет параметров трейдов' };
    } else if (op === 'reset') {
      const what = String(payload.what || '');
      if (!['inventory', 'stocks', 'orders', 'market', 'cosmetics', 'all'].includes(what)) return { ok: false, error: 'Неверный раздел сброса' };
      body.what = what;
    } else if (op === 'notify') {
      const title = String(payload.title || '').replace(/[<>]/g, '').trim().slice(0, 100);
      const sub = String(payload.sub || '').replace(/[<>]/g, '').trim().slice(0, 200);
      if (!title) return { ok: false, error: 'Укажи заголовок' };
      body.title = title; body.sub = sub;
    } else if (op === 'settings') {
      const s = {};
      for (const k of ['sound', 'music', 'animations', 'instantOpen', 'confirmBuy', 'compact', 'ruNames', 'realMusic', 'ambient']) {
        if (typeof payload[k] === 'boolean') s[k] = payload[k];
      }
      for (const k of ['soundVol', 'musicVol', 'ambientVol']) {
        if (payload[k] != null && isFinite(Number(payload[k]))) s[k] = Math.max(0, Math.min(100, Math.round(Number(payload[k]))));
      }
      if (!Object.keys(s).length) return { ok: false, error: 'Нет настроек' };
      body.settings = s;
    } else {
      return { ok: false, error: 'Неизвестная команда' };
    }
    const sk = signer.sk;
    const now = Date.now();
    const id = 'c' + now.toString(36) + Math.random().toString(36).slice(2, 8);
    const content = Object.assign({ v: 1, t: 'cmd', id, to: toId, at: now }, body);
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_CMD,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_CMD + id], ['t', 'cs2tycoon-cmd'], ['to', toId]],
        content: JSON.stringify(content),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать: ' + (e && e.message || e) }; }
    const pub = await publishEvent(ev);
    if (!pub.ok) return { ok: false, error: 'Не удалось отправить в релеи. Проверь интернет и попробуй ещё раз.' };
    return { ok: true, id, at: now, relays: pub.count, data: content };
  }

  /* список всех команд администратора (для панели разработчика) */
  async function fetchCommands() {
    const res = await queryEvents([
      { kinds: [KIND_CMD], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) {
      const c = readCmdsCache();
      return { online: false, commands: c, error: res.error || 'offline' };
    }
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const commands = [...parseCmdEvents(res.events, allowed).values()].sort((a, b) => b.at - a.at);
    writeCmdsCache(commands);
    return { online: true, commands, error: '' };
  }

  /* команды, адресованные этому игроку и ещё не применённые */
  async function fetchMyCommands() {
    if (!hasNostr()) return [];
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return [];
    const myId = G.state.playerId;
    const res = await queryEvents([
      { kinds: [KIND_CMD], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) return [];
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const done = new Set(appliedCmds());
    return [...parseCmdEvents(res.events, allowed).values()]
      .filter(c => c.to === myId && !done.has(c.id))
      .sort((a, b) => a.at - b.at);
  }

  /* ---------- промокоды (kind 30081) и активации (kind 30082) ----------
     Промокод создаёт и подписывает ключ администратора (только dev-сборка).
     Внутри — произвольный набор наград: деньги, Gold Pass (батл-пасс),
     скин, кейсы, ключи, контейнеры, агенты, музыка, наклейки.
     to — ID игрока (персональный код) или пусто (общий). Активация —
     отдельное событие, подписанное ключом игрока: так код нельзя
     использовать дважды (или больше maxUses раз). */
  function sanitizePromoReward(raw) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    let any = false;
    const money = Math.round(Number(r.money) || 0);
    if (isFinite(money) && money > 0) { out.money = Math.min(1000000000000, money); any = true; }
    if (r.bp) { out.bp = true; any = true; }
    if (r.item && typeof r.item === 'object') {
      const id = String(r.item.id || '');
      const it = G && G.items && G.items.get(id);
      if (it) {
        const qty = Math.max(1, Math.min(999, Math.round(Number(r.item.qty) || 1)));
        const wear = /^(FN|MW|FT|WW|BS)$/.test(String(r.item.wear || '')) ? String(r.item.wear) : 'FT';
        out.item = { id, qty, wear, st: !!r.item.st };
        any = true;
      }
    }
    const stickers = Math.max(0, Math.min(999, Math.round(Number(r.stickers) || 0)));
    if (stickers > 0) { out.stickers = stickers; any = true; }
    const pair = (key, check) => {
      const v = r[key];
      if (!v || typeof v !== 'object') return;
      const id = String(v.id || '');
      if (!check(id)) return;
      const qty = Math.max(1, Math.min(999, Math.round(Number(v.qty) || 1)));
      out[key] = { id, qty };
      any = true;
    };
    pair('case', id => !!(G && G.cases && G.cases.get(id)));
    pair('key', id => !!(G && G.cases && G.cases.get(id)));
    pair('container', id => {
      try { return typeof containerById === 'function' && !!containerById(id); } catch (e) { return false; }
    });
    pair('agent', id => !!(G && G.agentMap && G.agentMap.get(id)));
    pair('music', id => !!(G && G.musicMap && G.musicMap.get(id)));
    return any ? out : null;
  }

  function sanitizePromo(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const code = normCode(raw.code);
    if (!code) return null;
    /* получатели: to — один ID (старый формат), toList — несколько ID.
       Пусто — общий код для всех. Каждый получатель активирует код один раз. */
    const toList = [];
    const addTo = v => {
      const id = String(v == null ? '' : v).trim();
      if (ID_RE.test(id) && !toList.includes(id) && toList.length < 100) toList.push(id);
    };
    addTo(raw.to);
    if (Array.isArray(raw.toList)) raw.toList.forEach(addTo);
    else if (typeof raw.toList === 'string') raw.toList.split(/[^0-9]+/).forEach(addTo);
    const to = toList.length === 1 ? toList[0] : '';
    const maxUses = toList.length ? toList.length : Math.max(1, Math.min(100, Math.round(Number(raw.maxUses) || 1)));
    let expiresAt = raw.expiresAt == null || raw.expiresAt === '' ? null : Number(raw.expiresAt);
    if (expiresAt != null && (!isFinite(expiresAt) || expiresAt <= 0)) expiresAt = null;
    const reward = sanitizePromoReward(raw.reward);
    if (!reward) return null;
    const note = String(raw.note == null ? '' : raw.note).replace(/[<>]/g, '').slice(0, 120);
    const notify = raw.notify == null ? true : !!raw.notify;
    const revoked = !!raw.revoked;
    const at = Number(raw.at) || 0;
    return { v: 1, t: 'promo', code, to, toList, maxUses, expiresAt, notify, note, reward, revoked, at };
  }

  function parsePromoEvents(events, allowedPubs) {
    const out = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_PROMO) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      if (pk !== ADMIN_PUB && !(allowedPubs && allowedPubs.has(pk))) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_PROMO)) continue;
      const code = d.slice(D_PROMO.length);
      if (!CODE_RE.test(code)) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'promo' || data.code !== code) continue;
      const p = sanitizePromo(Object.assign({}, data, {
        code,
        at: Number(data.at) || (Number(ev.created_at) * 1000) || 0,
      }));
      if (!p) continue;
      const prev = out.get(code);
      if (!prev || p.at >= prev.at) out.set(code, p);
    }
    return out;
  }

  function parsePromoRedeems(events) {
    const out = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_PROMO_REDEEM) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_PROMO_REDEEM)) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'promo-redeem') continue;
      const code = String(data.code || '');
      const by = String(data.by || '');
      if (!CODE_RE.test(code) || !ID_RE.test(by)) continue;
      if (d !== D_PROMO_REDEEM + code + ':' + by) continue;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      const key = code + ':' + by;
      const prev = out.get(key);
      if (!prev || at < prev.at) out.set(key, { code, by, at, ev });
    }
    return out;
  }

  function readPromoCache() {
    try {
      const c = JSON.parse(lsGet(K_PROMOS, 'null'));
      if (c && Array.isArray(c.promos)) {
        return {
          at: Number(c.at) || 0,
          promos: c.promos.filter(p => p && CODE_RE.test(String(p.code || ''))).map(p => sanitizePromo(p)).filter(Boolean),
          redeems: (Array.isArray(c.redeems) ? c.redeems : []).filter(r => r && CODE_RE.test(String(r.code || '')) && ID_RE.test(String(r.by || '')))
            .map(r => ({ code: String(r.code), by: String(r.by), at: Number(r.at) || 0 })),
        };
      }
    } catch (e) {}
    return { at: 0, promos: [], redeems: [] };
  }
  function writePromoCache(promos, redeems) {
    try {
      lsSet(K_PROMOS, JSON.stringify({
        at: Date.now(),
        promos: (promos || []).slice(0, 300).map(p => sanitizePromo(p)).filter(Boolean),
        redeems: (redeems || []).slice(0, 1000).map(r => ({ code: r.code, by: r.by, at: r.at || 0 })),
      }));
    } catch (e) {}
  }

  /* опубликовать промокод (версия разработчика или выданный Dev-доступ) */
  async function publishPromo(input) {
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    const signer = adminSigner();
    if (signer.error) return { ok: false, error: signer.error };
    const now = Date.now();
    const p = sanitizePromo(Object.assign({}, input || {}, { at: now, revoked: !!(input && input.revoked) }));
    if (!p) return { ok: false, error: 'Проверь код и состав промокода' };
    if (!p.revoked && p.expiresAt && p.expiresAt <= now) return { ok: false, error: 'Срок действия уже истёк' };
    const sk = signer.sk;
    const tags = [['d', D_PROMO + p.code], ['t', 'cs2tycoon-promo']];
    if (p.to) tags.push(['p', p.to]);
    (p.toList || []).forEach(id => { if (id && id !== p.to) tags.push(['p', id]); });
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_PROMO,
        created_at: Math.floor(p.at / 1000),
        tags,
        content: JSON.stringify(p),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать: ' + (e && e.message || e) }; }
    const pub = await publishEvent(ev);
    if (!pub.ok) return { ok: false, error: 'Не удалось отправить в релеи. Проверь интернет и попробуй ещё раз.' };
    const c = readPromoCache();
    writePromoCache([p].concat(c.promos.filter(x => x.code !== p.code)), c.redeems);
    return { ok: true, code: p.code, at: p.at, promo: p, relays: pub.count };
  }

  /* все промокоды и их активации (для панели разработчика) */
  async function fetchPromos() {
    const res = await queryEvents([
      { kinds: [KIND_PROMO], limit: 500 },
      { kinds: [KIND_PROMO_REDEEM], '#t': ['cs2tycoon-promo-redeem'], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    const c = readPromoCache();
    if (!res.online) {
      return { online: false, promos: c.promos, redeems: c.redeems, error: res.error || 'offline' };
    }
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const pmap = new Map(c.promos.map(p => [p.code, p]));
    for (const p of parsePromoEvents(res.events, allowed).values()) {
      const old = pmap.get(p.code);
      if (!old || p.at >= old.at) pmap.set(p.code, p);
    }
    const rmap = new Map(c.redeems.map(r => [r.code + ':' + r.by, r]));
    for (const r of parsePromoRedeems(res.events).values()) rmap.set(r.code + ':' + r.by, r);
    const promos = [...pmap.values()].sort((a, b) => (b.at || 0) - (a.at || 0));
    const redeems = [...rmap.values()];
    writePromoCache(promos, redeems);
    return { online: true, promos, redeems, error: '' };
  }

  /* промокоды, которые должны прийти в уведомления этому игроку:
     персональные (to = мой ID) и общие с notify = true */
  async function fetchMyPromos() {
    if (!hasNostr()) return { ok: false, online: false, promos: [] };
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return { ok: false, online: false, promos: [] };
    const myId = G.state.playerId;
    const res = await queryEvents([
      { kinds: [KIND_PROMO], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) return { ok: false, online: false, promos: [] };
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const now = Date.now();
    const promos = [...parsePromoEvents(res.events, allowed).values()].filter(p => {
      if (p.revoked || (p.expiresAt && p.expiresAt <= now)) return false;
      const list = p.toList && p.toList.length ? p.toList : (p.to ? [p.to] : []);
      if (list.length) return list.includes(myId);
      return !!p.notify;
    });
    return { ok: true, online: true, promos };
  }

  async function findPromo(code) {
    code = normCode(code);
    if (!CODE_RE.test(code)) return { online: true, promo: null, redeems: [], error: 'format' };
    const res = await queryEvents([
      { kinds: [KIND_PROMO], '#d': [D_PROMO + code] },
      { kinds: [KIND_PROMO_REDEEM], '#t': ['cs2tycoon-promo-redeem'], limit: 500 },
      { kinds: [KIND_GRANT], '#t': [T_DELEG], limit: 500 },
    ]);
    if (!res.online) return { online: false, promo: null, redeems: [], error: res.error || 'offline' };
    const pack = parseDelegPack(res.events);
    const allowed = activeDelegPubs(pack);
    const promo = parsePromoEvents(res.events, allowed).get(code) || null;
    const redeems = [...parsePromoRedeems(res.events).values()].filter(r => r.code === code);
    return { online: true, promo, redeems, error: '' };
  }

  /* активация промокода игроком: публикуем подтверждение ключом игрока,
     затем вызывающий код начисляет награду (только после успешной публикации) */
  async function redeemPromo(code) {
    code = normCode(code);
    if (!CODE_RE.test(code)) return { ok: false, msg: 'Код должен быть из 12 символов (A–Z, 0–9)' };
    if (!hasNostr()) return { ok: false, msg: 'Нет модуля Nostr' };
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return { ok: false, msg: 'Нужен интернет: промокод проверяется через релеи Nostr' };
    const myId = G.state.playerId;
    const r = await findPromo(code);
    if (!r.online) return { ok: false, msg: 'Не удалось связаться с релеями. Проверь интернет и попробуй ещё раз.' };
    if (!r.promo || r.promo.revoked) return { ok: false, msg: 'Код не найден или недействителен' };
    const recipients = r.promo.toList && r.promo.toList.length ? r.promo.toList : (r.promo.to ? [r.promo.to] : []);
    if (recipients.length && !recipients.includes(myId)) return { ok: false, msg: 'Код выдан другому игроку' };
    if (r.promo.expiresAt && Date.now() > r.promo.expiresAt) return { ok: false, msg: 'Срок действия кода истёк' };
    if (r.redeems.some(x => x.by === myId)) return { ok: false, msg: 'Этот код уже активирован' };
    const uses = r.redeems.length;
    if (r.promo.maxUses > 0 && uses >= r.promo.maxUses) return { ok: false, msg: 'Код уже использован' };
    const sk = getSecret();
    if (!sk) return { ok: false, msg: 'Нет ключа игрока' };
    const now = Date.now();
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_PROMO_REDEEM,
        created_at: Math.floor(now / 1000),
        tags: [['d', D_PROMO_REDEEM + code + ':' + myId], ['t', 'cs2tycoon-promo-redeem']],
        content: JSON.stringify({ v: 1, t: 'promo-redeem', code, by: myId, at: now }),
      }, sk);
    } catch (e) { return { ok: false, msg: 'Не удалось подписать подтверждение' }; }
    const pub = await publishEvent(ev);
    if (!pub.ok) return { ok: false, msg: 'Нет связи с релеями. Код не потрачен — попробуй ещё раз.' };
    return { ok: true, code, at: now, promo: r.promo, uses: uses + 1 };
  }

  /* ---------- трейды скинов между игроками (kind 30083) ----------
     Событие подписывается ключом игрока; привязка ID ↔ ключ проверяется по
     подписанному снапшоту игрока (kind 30078, d=cs2tycoon-lb-v2): в снапшоте
     id игрока и pub = автор события. Стадии: offer (A → B), accept (B → A
     со встречными предметами), confirm (A подтверждает сделку), cancel. */
  const KIND_TRADE = 30083;
  const D_TRADE = 'cs2tycoon-trade-v1:';
  const T_TRADE = 'cs2tycoon-trade';

  function normTradeRow(row) {
    if (!Array.isArray(row) || row.length < 7) return null;
    const id = String(row[0] || '');
    if (!/^[a-z0-9_-]{3,40}$/i.test(id)) return null;
    if (G && G.items && !G.items.get(id)) return null;
    const wear = String(row[1] || '').toUpperCase();
    if (!/^(FN|MW|FT|WW|BS)$/.test(wear)) return null;
    const st = row[2] ? 1 : 0;
    const ph = row[3];
    const phase = ph == null || ph === '-' || ph === '' ? null : String(ph).slice(0, 24);
    const patN = row[4] == null || row[4] === '-' || row[4] === '' ? null : Number(row[4]);
    const pat = patN != null && isFinite(patN) ? Math.max(0, Math.min(999, Math.round(patN))) : null;
    const fltN = row[5] == null || row[5] === '-' || row[5] === '' ? null : Number(row[5]);
    const flt = fltN != null && isFinite(fltN) ? Math.max(0, Math.min(1, fltN)) : null;
    const count = Math.max(1, Math.min(99, Math.round(Number(row[6]) || 1)));
    return [id, wear, st, phase, pat, flt, count];
  }
  function normTradeRows(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    let total = 0;
    for (const r of raw) {
      const row = normTradeRow(r);
      if (!row) continue;
      total += row[6];
      if (total > 100) return null;
      out.push(row);
      if (out.length >= 40) break;
    }
    return out;
  }
  function genTradeOfferId() {
    return 'tr' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  async function publishTradeEvent(stage, offerId, body) {
    if (!hasNostr()) return { ok: false, error: 'Нет модуля Nostr' };
    if (!['offer', 'accept', 'confirm', 'cancel'].includes(stage)) return { ok: false, error: 'Неизвестная стадия сделки' };
    offerId = String(offerId || '');
    if (!/^[a-z0-9]{8,40}$/.test(offerId)) return { ok: false, error: 'Неверный ID сделки' };
    const sk = getSecret();
    if (!sk) return { ok: false, error: 'Нет ключа игрока' };
    const pub = getPub();
    const now = Date.now();
    const content = Object.assign({}, body || {}, { v: 1, t: 'trade', stage, offerId, fromPub: pub, at: now });
    let d = D_TRADE + stage + ':' + offerId;
    if (stage === 'cancel') d += ':' + String(content.fromId || '');
    let ev;
    try {
      ev = window.NostrTools.finalizeEvent({
        kind: KIND_TRADE,
        created_at: Math.floor(now / 1000),
        tags: [['d', d], ['t', T_TRADE]],
        content: JSON.stringify(content),
      }, sk);
    } catch (e) { return { ok: false, error: 'Не удалось подписать: ' + (e && e.message || e) }; }
    const r = await publishEvent(ev);
    if (!r.ok) return { ok: false, error: 'Не удалось отправить в релеи. Проверь интернет и попробуй ещё раз.' };
    return { ok: true, at: now, eventId: ev.id };
  }

  function parseTradePack(events) {
    const ids = new Map();
    const snaps = new Map();
    const offers = new Map(), accepts = new Map(), confirms = new Map(), cancels = new Map();
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND) continue;
      if (!verifyEv(ev)) continue;
      if (tagD(ev) !== D_TAG) continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || !ID_RE.test(String(data.id || ''))) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      if (String(data.pub || '').toLowerCase() !== pk) continue;
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      const prev = ids.get(String(data.id));
      if (!prev || at >= prev.at) { ids.set(String(data.id), { pub: pk, at }); snaps.set(String(data.id), data); }
    }
    const idPub = id => { const r = ids.get(String(id)); return r ? r.pub : ''; };
    for (const ev of events || []) {
      if (!ev || ev.kind !== KIND_TRADE) continue;
      if (!verifyEv(ev)) continue;
      const d = tagD(ev);
      if (!d.startsWith(D_TRADE)) continue;
      const parts = d.slice(D_TRADE.length).split(':');
      const stage = parts[0], offerId = parts[1] || '';
      if (!/^[a-z0-9]{8,40}$/.test(offerId)) continue;
      if (stage !== 'offer' && stage !== 'accept' && stage !== 'confirm' && stage !== 'cancel') continue;
      let data; try { data = JSON.parse(ev.content); } catch (e) { continue; }
      if (!data || data.t !== 'trade' || data.stage !== stage || data.offerId !== offerId) continue;
      const pk = String(ev.pubkey || '').toLowerCase();
      if (String(data.fromPub || '').toLowerCase() !== pk) continue;
      const fromId = String(data.fromId || '');
      if (!ID_RE.test(fromId)) continue;
      if (idPub(fromId) !== pk) continue;   // ID и ключ подписи должны совпадать по снапшоту
      const at = Number(data.at) || (Number(ev.created_at) * 1000) || 0;
      if (stage === 'offer') {
        const toId = String(data.toId || '');
        if (!ID_RE.test(toId) || toId === fromId) continue;
        const items = normTradeRows(data.items);
        if (!items || !items.length) continue;
        const prev = offers.get(offerId);
        if (!prev || at >= prev.at) offers.set(offerId, { offerId, fromId, fromPub: pk, toId, items, at });
      } else if (stage === 'accept') {
        const items = normTradeRows(data.items);
        if (!items) continue;
        const prev = accepts.get(offerId);
        if (!prev || at >= prev.at) accepts.set(offerId, { offerId, fromId, fromPub: pk, toId: String(data.toId || ''), items, at });
      } else if (stage === 'confirm') {
        const prev = confirms.get(offerId);
        if (!prev || at >= prev.at) confirms.set(offerId, { offerId, fromId, fromPub: pk, itemsB: normTradeRows(data.itemsB) || [], at });
      } else if (stage === 'cancel') {
        if (parts[2] && parts[2] !== fromId) continue;
        const arr = cancels.get(offerId) || [];
        if (!arr.some(c => c.fromId === fromId && c.fromPub === pk)) arr.push({ offerId, fromId, fromPub: pk, at });
        cancels.set(offerId, arr);
      }
    }
    return {
      ids,
      snaps,
      offers: [...offers.values()],
      accepts: [...accepts.values()],
      confirms: [...confirms.values()],
      cancels,
    };
  }

  async function fetchTrades() {
    const empty = { online: false, ids: new Map(), snaps: new Map(), offers: [], accepts: [], confirms: [], cancels: new Map(), error: '' };
    if (!hasNostr()) return Object.assign(empty, { error: 'no-nostr' });
    const online = (typeof navigator === 'undefined' || navigator.onLine !== false);
    if (!online) return Object.assign(empty, { error: 'offline' });
    const res = await queryEvents([
      { kinds: [KIND_TRADE], '#t': [T_TRADE], limit: 500 },
      { kinds: [KIND], '#d': [D_TAG], limit: 500 },
    ]);
    if (!res.online) return Object.assign(empty, { error: res.error || 'offline' });
    const pack = parseTradePack(res.events);
    pack.online = true;
    return pack;
  }

  /* ---------- друзья по ID ---------- */
  function friendsList() {
    try {
      const a = JSON.parse(lsGet(K_FRIENDS, '[]'));
      return Array.isArray(a) ? a.filter(x => typeof x === 'string' && ID_RE.test(x)) : [];
    } catch (e) { return []; }
  }
  function addFriend(id) {
    id = String(id || '').trim();
    if (!ID_RE.test(id)) return { ok: false, msg: 'ID — номер из 6 цифр, например 000001' };
    if (id === G.state.playerId) return { ok: false, msg: 'Это твой собственный ID' };
    const list = friendsList();
    if (list.includes(id)) return { ok: false, msg: 'Этот игрок уже в друзьях' };
    list.push(id);
    lsSet(K_FRIENDS, JSON.stringify(list));
    return { ok: true };
  }
  function removeFriend(id) {
    const list = friendsList().filter(x => x !== id);
    lsSet(K_FRIENDS, JSON.stringify(list));
  }

  function lastPublishAt() { return lastPublish; }

  return {
    RELAYS, D_TAG, KIND, KIND_GRANT, KIND_CMD, ADMIN_PUB, CODE_RE, GRANT_CODE_RE, GRANT_ANY_RE, ACCESS_MODES,
    hasNostr, getSecret, getPub,
    isDevBuild, devPub, adminPub,
    buildSnapshot, publishSnapshot, schedulePublish, fetchBoard, allocatePlayerId,
    normCode, normGrantCode, genCode, genGrantCode, publishGrant, fetchGrants, findGrant, redeemCode, fetchMyGrant, readGrantsCache,
    publishDelegation, publishDelegRequest, publishDelegUsed, findMyDelegation, fetchDelegations,
    publishCommand, fetchCommands, fetchMyCommands, appliedCmds, markCmdApplied,
    KIND_TRADE, D_TRADE, T_TRADE, normTradeRows, genTradeOfferId, publishTradeEvent, fetchTrades, parseTradePack,
    KIND_PROMO, KIND_PROMO_REDEEM, sanitizePromoReward, sanitizePromo,
    publishPromo, fetchPromos, fetchMyPromos, findPromo, redeemPromo, readPromoCache, writePromoCache,
    friendsList, addFriend, removeFriend,
    readCache, writeCache, clearCache, lastPublishAt,
  };
})();
