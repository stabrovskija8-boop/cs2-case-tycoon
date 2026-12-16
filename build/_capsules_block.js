/* =========================================================
   КОНТЕЙНЕРЫ
   Всё, что вскрывается: сувенирные наборы, стикер-капсулы,
   капсулы автографов, граффити-боксы, наборы нашивок,
   значки и музыкальные боксы.
   ========================================================= */
const capUI = { q: '', sort: 'price-asc', kind: 'all' };

const CONTAINER_KINDS = [
  ['all', 'Все'],
  ['souvenir', 'Сувениры'],
  ['sticker', 'Стикер-капсулы'],
  ['graffiti', 'Граффити'],
  ['patch', 'Нашивки'],
  ['pin', 'Значки'],
  ['music', 'Музыка'],
];

const CONTAINER_TABS_RU = {
  souvenir: 'Сувенирный набор', sticker: 'Стикер-капсула', graffiti: 'Граффити-бокс',
  patch: 'Набор нашивок', pin: 'Набор значков', music: 'Музыкальный бокс',
};

/* контейнер по id: новый каталог + старые сохранения с cap-* */
function containerById(id) {
  return G.containerMap.get(id) || G.capsuleMap.get(id) || null;
}

function containerCount(c) {
  if (c.count) return c.count;
  return (c.pool || []).reduce((s, g) => s + g.items.length, 0);
}

/* описание предмета из контейнера: скин, наклейка, граффити, нашивка, значок, музыка */
function contMeta(id) {
  const it = G.items.get(id);
  if (it) {
    const rr = rarityOf(it.r);
    return {
      kind: 'skin', id, img: itemImg(it), name: it.w + (it.s ? ' | ' + it.s : ''),
      price: it.p, color: rr.color, sub: rr.ru, it,
    };
  }
  const st = G.stickerMap.get(id);
  if (st) {
    return {
      kind: 'sticker', id, img: 'assets/img/' + st.img, name: stkNameRu(st),
      price: st.p, color: st.col || '#b0c3d9',
      sub: stkEffRu(st.eff) || STK_KIND_RU[st.tru] || 'Наклейка',
    };
  }
  const mi = G.miscMap.get(id);
  if (mi) {
    return {
      kind: mi.kind || 'misc', id, img: 'assets/img/' + mi.img, name: mi.n,
      price: mi.p, color: mi.col || '#b0c3d9', sub: mi.rar || '', misc: mi,
    };
  }
  const mu = G.musicMap.get(id);
  if (mu) {
    return {
      kind: 'music', id, img: 'assets/img/' + mu.img,
      name: mu.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, ''),
      price: mu.p, color: mu.st ? '#cf6a32' : '#ffc531',
      sub: mu.st ? 'StatTrak™ · музыка' : 'Музыкальный набор',
    };
  }
  return null;
}

/* случайный предмет из контейнера по весам редкостей */
function contRoll(c) {
  const pool = (c.pool || []).filter(g => g.items.length);
  if (!pool.length) return null;
  let total = pool.reduce((s, g) => s + (g.w || 1), 0);
  let r = Math.random() * total;
  let bucket = pool[pool.length - 1];
  for (const g of pool) {
    if (r < (g.w || 1)) { bucket = g; break; }
    r -= (g.w || 1);
  }
  const id = pick(bucket.items);
  const meta = contMeta(id);
  if (!meta) return null;
  const dict = (c.items || []).find(x => x.id === id);
  return { ...meta, rarity: bucket.r, wear: bucket.r === 'souvenir' ? null : 'FN', p: meta.price };
}

function contAllItems(c) {
  const seen = new Set();
  const out = [];
  for (const g of (c.pool || [])) {
    for (const id of g.items) {
      if (seen.has(id)) continue;
      seen.add(id);
      const m = contMeta(id);
      if (m) out.push({ ...m, rarity: g.r });
    }
  }
  out.sort((a, b) => b.price - a.price);
  return out;
}

function capsuleWord(n) { return plural(n, 'контейнер', 'контейнера', 'контейнеров'); }

/* ---------- каталог контейнеров ---------- */
function renderCapsules() {
  const box = document.querySelector('#p-capsules');
  const all = G.containers.length ? G.containers : G.capsules;
  if (!all.length) {
    box.innerHTML = `<div class="empty-state" style="padding:60px">Контейнеры не загружены</div>`;
    return;
  }

  const q = capUI.q.trim().toLowerCase();
  let list = all.filter(c => {
    if (capUI.kind !== 'all' && c.kind !== capUI.kind) return false;
    if (!q) return true;
    return (c.n + ' ' + (c.en || '') + ' ' + (c.type || '')).toLowerCase().includes(q);
  });
  const sorters = {
    'price-asc': (a, b) => (a.p || 0) - (b.p || 0),
    'price-desc': (a, b) => (b.p || 0) - (a.p || 0),
    'name': (a, b) => a.n.localeCompare(b.n, 'ru'),
    'items': (a, b) => containerCount(b) - containerCount(a),
  };
  list = list.slice().sort(sorters[capUI.sort] || sorters['price-asc']);

  const owned = Object.values(G.state.capsuleStock || {}).reduce((a, b) => a + b, 0);
  const uniq = new Set(all.flatMap(c => (c.pool || []).flatMap(g => g.items))).size;

  box.innerHTML = `
    <div class="toolbar">
      <div class="search" style="max-width:320px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="cap-q" placeholder="Поиск: Cobblestone, Katowice, граффити…" value="${capUI.q}">
      </div>
      <select class="select" id="cap-sort">
        <option value="price-asc">Сначала дешёвые</option>
        <option value="price-desc">Сначала дорогие</option>
        <option value="name">По названию</option>
        <option value="items">Больше предметов</option>
      </select>
      <div class="pill">${list.length} ${capsuleWord(list.length)}${owned ? ` · у тебя ${owned}` : ''}</div>
      <div class="pill">${fmt(uniq)} предметов внутри</div>
    </div>

    <div class="seg" id="cap-kinds" style="margin-bottom:16px;flex-wrap:wrap">
      ${CONTAINER_KINDS.map(([k, n]) => {
        const cnt = k === 'all' ? all.length : all.filter(c => c.kind === k).length;
        if (!cnt) return '';
        return `<button data-ck="${k}" class="${capUI.kind === k ? 'on' : ''}">${n} <b style="opacity:.55">${cnt}</b></button>`;
      }).join('')}
    </div>

    <div class="cap-grid">
      ${list.map(c => {
        const have = G.state.capsuleStock[c.id] || 0;
        return `<div class="cap-card" data-cap="${c.id}">
          ${have ? `<div class="case-have">×${have}</div>` : ''}
          <div class="cap-img"><img src="assets/img/${c.img}" alt="" loading="lazy"></div>
          <div class="cap-name">${c.n}</div>
          <div class="cap-sub">${containerCount(c)} ${plural(containerCount(c), 'предмет', 'предмета', 'предметов')}${c.date ? ' · ' + String(c.date).split('/')[0] : ''}</div>
          <div class="cap-foot">
            <div class="case-price"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.6 8.4h4.8M9.6 11.2h4.8M12 8.4v7.2" stroke-linecap="round"/></svg>${fmt(c.p)}</div>
            <div class="cap-btns">
              <button class="btn ghost mini" data-cap-buy="${c.id}" title="Купить">
                <svg viewBox="0 0 24 24" style="width:13px;height:13px"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM6.2 5l1.5 8.4a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 5z" fill="currentColor"/></svg>
              </button>
              <button class="btn primary mini" data-cap-open="${c.id}" title="Открыть">Открыть</button>
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>
  `;

  const sq = document.querySelector('#cap-q');
  sq.oninput = () => {
    capUI.q = sq.value;
    const v = sq.value;
    renderCapsules();
    const n = document.querySelector('#cap-q');
    if (n) { n.focus(); n.setSelectionRange(v.length, v.length); }
  };
  const ss = document.querySelector('#cap-sort');
  ss.value = capUI.sort;
  ss.onchange = () => { capUI.sort = ss.value; renderCapsules(); };
  box.querySelectorAll('[data-ck]').forEach(b => b.onclick = () => {
    capUI.kind = b.dataset.ck;
    renderCapsules();
  });

  box.querySelectorAll('[data-cap]').forEach(card => {
    card.onclick = e => {
      if (e.target.closest('button')) return;
      showCapsuleDetail(card.dataset.cap);
    };
  });
  box.querySelectorAll('[data-cap-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyCapsuleFlow(b.dataset.capBuy);
  });
  box.querySelectorAll('[data-cap-open]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    openCapsuleFlow(b.dataset.capOpen);
  });
}

function buyCapsuleFlow(id) {
  const c = containerById(id);
  if (!c) return;
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, c.p)));
  askQty({
    title: 'Сколько купить?',
    info: `<b style="color:#fff">${c.n}</b> · ${fmtMoney(c.p)} за штуку`,
    unit: c.p,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = c.p * n;
      if (!spendMoney(total)) return;
      G.state.capsuleStock[id] = (G.state.capsuleStock[id] || 0) + n;
      G.state.stats.capsulesBought = (G.state.stats.capsulesBought || 0) + n;
      saveGame(); Audio2.click();
      toast(`Куплено ×${n}`, `${c.n} · −${fmtMoney(total)}`, 'good');
      incTask('buy', n);
      renderCapsules(); updateHeaderStats(); updateNavBadges();
      if (window.GameAch) window.GameAch.sync();
    },
  });
}

function openCapsuleFlow(id) {
  const c = containerById(id);
  if (!c) return;
  const have = G.state.capsuleStock[id] || 0;
  if (have < 1) {
    /* нет в запасе — предлагаем купить и сразу вскрыть */
    if (!spendMoney(c.p)) return;
    G.state.capsuleStock[id] = 1;
    G.state.stats.capsulesBought = (G.state.stats.capsulesBought || 0) + 1;
    saveGame();
    incTask('buy', 1);
    openContainers(id, 1);
    return;
  }
  if (have === 1) { openContainers(id, 1); return; }
  askQty({
    title: 'Сколько открыть?',
    info: `В наличии <b style="color:#fff">${have}</b> × ${c.n}`,
    unit: 0,
    max: have,
    total: () => 0,
    onBuy: n => openContainers(id, n),
  });
  const tot = document.querySelector('#qty-total');
  if (tot) tot.innerHTML = 'Вскрываем из инвентаря — бесплатно';
}

/* выдача награды в нужный инвентарь */
function contGive(drop) {
  const s = G.state;
  if (drop.kind === 'skin') {
    const w = GameMarket.rollWearFor(drop.it);
    addItem(drop.id, w.wear, false, null);
    return w.wear;
  }
  if (drop.kind === 'sticker') { addSticker(drop.id, 1); return null; }
  if (drop.kind === 'music') { s.musicOwned[drop.id] = (s.musicOwned[drop.id] || 0) + 1; return null; }
  s.miscInv[drop.id] = (s.miscInv[drop.id] || 0) + 1;
  return null;
}

/* ---------- анимация прокрутки (общая для кейсов и капсул) ---------- */
function runReelOpen(cfg) {
  const overlay = document.querySelector('#ov-open');
  document.querySelector('#open-eyebrow').textContent = cfg.eyebrow || 'Открытие';
  document.querySelector('#open-title').textContent = cfg.title || '';
  document.querySelector('#open-rate').innerHTML = (cfg.rates || []).map(r =>
    `<div class="rate-pill" style="color:${r.color}"><i></i>${r.label}</div>`).join('');
  const reels = document.querySelector('#reels');
  reels.innerHTML = '';
  const res = document.querySelector('#open-result');
  res.innerHTML = '';
  res.classList.remove('show');
  document.querySelector('#open-actions').innerHTML = `<button class="btn ghost" id="open-skip">Пропустить</button>`;
  openOverlay('ov-open');

  const winners = cfg.cards;
  const single = winners.length === 1;
  const reelEls = [];
  for (let i = 0; i < winners.length; i++) {
    const r = el('div', 'reel' + (single ? ' single' : ''));
    r.innerHTML = `<div class="reel-track"></div><div class="reel-fade-l"></div><div class="reel-fade-r"></div><div class="reel-needle"></div>`;
    reels.appendChild(r);
    reelEls.push(r);
  }

  let finished = 0;
  const skippable = [];
  const total = cfg.totalRuns;

  winners.forEach((win, idx) => {
    const reel = reelEls[idx];
    const track = reel.querySelector('.reel-track');
    const cardW = single ? 142 : 84;
    const gap = 8;
    const step = cardW + gap;
    const count = single ? 66 : 42;
    const winIndex = single ? 34 : 26;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const it = i === winIndex ? win : pick(cfg.filler);
      frag.appendChild(makeReelCardGeneric(it, i === winIndex, single));
    }
    track.appendChild(frag);

    const vw = reel.clientWidth;
    const winnerCenter = winIndex * step + cardW / 2;
    const jitter = (Math.random() * 2 - 1) * (cardW * 0.28);
    const targetX = vw / 2 - winnerCenter + jitter;
    const dur = single ? 5200 : 3800 + idx * 280;
    const start = performance.now();

    const state = { done: false };
    state.finalize = () => {
      if (state.done) return;
      state.done = true;
      track.style.transform = `translateX(${targetX}px)`;
      const winCard = track.children[winIndex];
      if (winCard) winCard.classList.add('win');
      finished++;
      if (finished >= winners.length) setTimeout(cfg.onDone, 650);
    };
    skippable.push(state);
    setTimeout(() => state.finalize(), dur + 900);

    function frame(now) {
      if (state.done) return;
      const p = Math.min((now - start) / dur, 1);
      const e = 1 - Math.pow(1 - p, 4.6);
      track.style.transform = `translateX(${targetX * e}px)`;
      if (1 - p > 0.06 && Math.random() < 0.28) Audio2.tick(900 + Math.random() * 500, 0.018, 0.028);
      if (p < 1) requestAnimationFrame(frame);
      else state.finalize();
    }
    requestAnimationFrame(frame);
  });

  document.querySelector('#open-skip').onclick = () => skippable.forEach(s => s.finalize());
  return { skip: () => skippable.forEach(s => s.finalize()) };
}

function makeReelCardGeneric(it, win, single) {
  const e = el('div', 'r-card', `
    <img src="${it.img}" alt="" loading="lazy">
    <div class="w">${it.w || ''}</div>
    <div class="bar" style="background:${it.color || '#b0c3d9'}"></div>
  `);
  e.style.setProperty('--c', it.color || '#b0c3d9');
  return e;
}

/* ---------- вскрытие ---------- */
function openContainers(id, n) {
  const c = containerById(id);
  if (!c) return;
  const have = G.state.capsuleStock[id] || 0;
  n = Math.min(n, have);
  if (n < 1) return;

  /* сначала выдаём всё, чтобы сейв был консистентен */
  G.state.capsuleStock[id] -= n;
  if (G.state.capsuleStock[id] <= 0) delete G.state.capsuleStock[id];

  const drops = [];
  for (let i = 0; i < n; i++) {
    let d = null;
    for (let t = 0; t < 8 && !d; t++) d = contRoll(c);
    if (!d) continue;
    d.wearGot = contGive(d);
    drops.push(d);
  }
  if (!drops.length) { toast('В наборе нет предметов', '', 'bad'); return; }

  G.state.stats.opened += drops.length;
  G.state.stats.capsulesOpened = (G.state.stats.capsulesOpened || 0) + drops.length;
  G.state.stats.miscBought = G.state.stats.miscBought || 0;
  addXP(6 * drops.length);
  if (window.GameAch) window.GameAch.sync(true);
  saveGame();
  updateHeaderStats(); updateNavBadges();

  const best = drops.slice().sort((a, b) => b.price - a.price)[0];

  const showResults = () => {
    Audio2.chime();
    document.querySelector('#open-eyebrow').textContent = 'Результат';
    document.querySelector('#open-title').textContent = `${c.n} · ${drops.length} шт.`;
    document.querySelector('#reels').innerHTML = '';
    const res = document.querySelector('#open-result');
    res.innerHTML = drops.slice(0, 24).map((d, i) => `
      <div class="res-card" style="--c:${d.color};animation-delay:${i * 45}ms">
        <img src="${d.img}" alt="">
        <div class="w">${d.name}</div>
        <div class="muted" style="font-size:9px;font-weight:800">${d.wearGot || d.sub || ''}</div>
        <div class="p">${fmt(d.price)} ₽</div>
      </div>`).join('');
    res.classList.add('show');
    const totalVal = drops.reduce((a, d) => a + d.price, 0);
    document.querySelector('#open-actions').innerHTML = `
      <div class="pill" style="font-size:12px">Всего: <b style="color:var(--acc);margin-left:4px">${fmtMoney(totalVal)}</b></div>
      <button class="btn ghost" id="open-inv">В инвентарь</button>
      <button class="btn primary" id="open-again">${(G.state.capsuleStock[id] || 0) > 0 ? 'Открыть ещё' : 'Купить ещё'}</button>
    `;
    if (best.price > 20000) toast('Крупная находка!', `${best.name} · ${fmtMoney(best.price)}`, 'gold');
    document.querySelector('#open-inv').onclick = () => { closeOverlay('ov-open'); go('inventory'); };
    document.querySelector('#open-again').onclick = () => {
      closeOverlay('ov-open');
      setTimeout(() => openCapsuleFlow(id), 140);
    };
    updateNavBadges(); updateHeaderStats();
    if (currentPage === 'capsules') renderCapsules();
    if (currentPage === 'inventory') renderInventory();
  };

  if (!G.state.settings.animations || G.state.settings.instantOpen) {
    Audio2.playOpen();
    if (G.state.settings.instantOpen) showResults();
    else { openOverlay('ov-open'); showResults(); }
    return;
  }

  Audio2.playOpen();
  const filler = contAllItems(c).slice(0, 60);
  runReelOpen({
    eyebrow: CONTAINER_TABS_RU[c.kind] || 'Открытие',
    title: n > 1 ? `${c.n} × ${n}` : c.n,
    rates: (c.pool || []).map(g => ({ color: rarityOf(g.r).color, label: `${rarityOf(g.r).ru} ${(g.w * 100).toFixed(g.w * 100 < 1 ? 2 : 1)}%` })),
    cards: drops.map(d => ({ img: d.img, w: d.name.split(' | ').slice(-1)[0], color: d.color })),
    filler: filler.length ? filler.map(f => ({ img: f.img, w: f.name.split(' | ').slice(-1)[0], color: f.color })) : [{ img: 'assets/img/' + c.img, w: '', color: '#b0c3d9' }],
    totalRuns: drops.length,
    onDone: showResults,
  });
}

/* ---------- детали контейнера ---------- */
function showCapsuleDetail(id) {
  const c = containerById(id);
  if (!c) return;
  const have = G.state.capsuleStock[id] || 0;
  const items = contAllItems(c);
  const best = items[0];
  const groups = {};
  for (const it of items) (groups[it.rarity] = groups[it.rarity] || []).push(it);
  const totalW = (c.pool || []).reduce((s, g) => s + (g.w || 1), 0) || 1;

  document.querySelector('#pack-modal').innerHTML = `
    <div class="pm-head">
      <div class="pm-case"><img src="assets/img/${c.img}" alt=""><div><h2>${c.n}</h2><p>${items.length} ${plural(items.length, 'предмет', 'предмета', 'предметов')} · ${fmtMoney(c.p)}${have ? ` · в инвентаре: ${have}` : ''}</p></div></div>
      <button class="icon-btn" data-close="ov-pack">✕</button>
    </div>
    <div class="pm-body">
      <div class="cap-detail-top">
        <img class="cap-detail-img" src="assets/img/${c.img}" alt="">
        <div class="cap-detail-info">
          <div class="db-l">Лучшее внутри</div>
          ${best ? `<div class="cap-best-row">
            <img src="${best.img}" alt="">
            <div><b>${best.name}</b><span>${fmtMoney(best.price)}</span></div>
          </div>` : ''}
          <div class="muted" style="font-size:11.5px;line-height:1.6;margin-top:8px">
            ${CONTAINER_TABS_RU[c.kind] || 'Контейнер'} · ${items.length} ${plural(items.length, 'предмет', 'предмета', 'предметов')}.
            Открытие даёт один случайный предмет.
          </div>
          <div class="pm-odds" style="margin-top:10px">
            ${(c.pool || []).map(g => {
              const rr = rarityOf(g.r);
              return `<span class="pill" style="color:${rr.color};border-color:${rr.color}44;background:${rr.color}10">${rr.ru} · ${((g.w / totalW) * 100).toFixed((g.w / totalW) * 100 < 1 ? 2 : 1)}%</span>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="section-title" style="margin:16px 0 10px"><h2 style="font-size:13px">Содержимое</h2><span class="muted" style="font-size:11px">${items.length > 48 ? 'топ-48 по цене' : 'по цене'}</span></div>
      <div class="stk-grid pack-scroll">
        ${items.slice(0, 48).map(s => `<div class="stk-tile" data-cont-item="${s.id}">
          <div class="stk-img"><img src="${s.img}" alt="" loading="lazy"></div>
          <div class="stk-nm">${s.name}</div>
          <div class="stk-meta">${s.sub || ''}</div>
          <div class="stk-foot"><span class="stk-price" style="color:${s.color}">${fmt(s.price)} ₽</span></div>
        </div>`).join('')}
      </div>
      ${items.length > 48 ? `<div class="muted" style="font-size:11px;margin-top:8px">Показаны 48 самых дорогих из ${items.length}. Остальные тоже могут выпасть.</div>` : ''}
    </div>
    <div class="pm-foot">
      <div class="pm-odds">
        <span class="pill">Предметов: ${items.length}</span>
        <span class="pill" style="color:#ffb020;border-color:#ffb02044">Цена: ${fmtMoney(c.p)}</span>
      </div>
      <div class="pm-btns">
        <button class="btn ghost" data-close="ov-pack">Закрыть</button>
        <button class="btn ghost" id="pack-buy">Купить</button>
        <button class="btn primary" id="pack-open">${have ? 'Открыть' : 'Купить и открыть'}</button>
      </div>
    </div>`;

  document.querySelectorAll('#ov-pack [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-pack'));
  document.querySelector('#pack-buy').onclick = () => { closeOverlay('ov-pack'); setTimeout(() => buyCapsuleFlow(id), 120); };
  document.querySelector('#pack-open').onclick = () => { closeOverlay('ov-pack'); setTimeout(() => openCapsuleFlow(id), 120); };

  document.querySelectorAll('#ov-pack [data-cont-item]').forEach(t => t.onclick = () => {
    const sid = t.dataset.contItem;
    const st = G.stickerMap.get(sid);
    if (st) { showStickerDetail(st); return; }
    const it = G.items.get(sid);
    if (it) { showItem(it, 'FT'); return; }
    const mu = G.musicMap.get(sid);
    if (mu) { showMusicDetail(sid); return; }
    const mi = G.miscMap.get(sid);
    if (mi && typeof showMiscDetail === 'function') showMiscDetail(sid);
  });
  openOverlay('ov-pack');
}
