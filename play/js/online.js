/* =========================================================
   ОНЛАЙН-РЕЙТИНГ ИГРОКОВ (Nostr, kind 30078, d=cs2tycoon-lb-v1)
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
  const D_TAG = 'cs2tycoon-lb-v1';
  const KIND = 30078;
  const K_SK = 'cs2tycoon_nostr_sk';
  const K_FRIENDS = 'cs2tycoon_friends';
  const K_CACHE = 'cs2tycoon_lb_cache_v1';
  const PUB_MS = 45000;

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
    return !!(window.NostrTools && window.NostrTools.generateSecretKey && window.NostrTools.SimplePool && window.NostrTools.finalizeEvent);
  }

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
    return {
      v: 1,
      id: s.playerId,
      name: (s.profile && s.profile.name) || 'Игрок',
      wealth: Math.max(0, wealth),
      level: s.level || 1,
      opened: (s.stats && s.stats.opened) || 0,
      bestDrop,
      at: Date.now(),
    };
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
    RELAYS, D_TAG, KIND,
    hasNostr, getSecret, getPub,
    buildSnapshot, publishSnapshot, schedulePublish, fetchBoard,
    friendsList, addFriend, removeFriend,
    readCache, writeCache, clearCache, lastPublishAt,
  };
})();
