/* =========================================================
   РЫНОК: цены по износам, тренды, спред, история
   ========================================================= */
'use strict';

const MARKET = {
  FEE_BUY: 0.00,     // наценка к рыночной цене
  FEE_SELL: 0.05,    // комиссия при продаже
  VOLATILITY: 0.012, // случайное блуждание
  IMPACT: 0.0042,    // рост цены за каждую купленную копию
  IMPACT_SELL: 0.0034,
};

/* «давление» игрока на цену: покупки гонят цену вверх, продажи — вниз.
   pressure хранится в записи рынка и плавно рассасывается со временем. */
function pricePressure(id) {
  const m = G.state.market[id];
  if (!m || !m.pressure) return 1;
  return clamp(1 + m.pressure, 0.55, 2.4);
}

/* цена предмета конкретного износа с учётом StatTrak, фазы, шаблона и float */
function priceOf(it, wear, st, phase, pat, flt) {
  if (!it) return 0;
  const market = G.state.market[it.id];
  const mult = market ? market.mult : 1;
  const we = G.data.wear.find(w => w.code === (wear || 'FT')) || G.data.wear[2];
  let p = it.p * we.mult * mult * pricePressure(it.id);   // it.p = цена FN
  if (st) p *= 1.42;
  if (window.GamePatterns) {
    p *= window.GamePatterns.mult(it, wear, flt, pat, phase);
  } else if (phase) {
    p *= phaseMult(phase);
  }
  return Math.max(1, Math.round(p));
}

function phaseMult(phase) {
  if (window.GamePatterns) return window.GamePatterns.phaseMult(phase);
  const map = {
    'Ruby': 3.2, 'Sapphire': 4.1, 'Black Pearl': 5.2, 'Emerald': 3.6,
    'Doppler Phase 2': 1.25, 'Doppler Phase 4': 1.15,
    'Marble Fade': 1.4, 'Fire & Ice': 2.1,
  };
  return map[phase] || 1;
}

/* гарантированная запись рынка для предмета */
function ensureMarketEntry(id) {
  if (!G.state.market[id]) {
    G.state.market[id] = {
      mult: 1 + (Math.random() - 0.5) * 0.04,
      history: [],
    };
  }
  const m = G.state.market[id];
  if (!m.history.length) {
    // строим 60 точек истории вокруг текущей цены
    const base = m.mult;
    const pts = [];
    let v = base;
    for (let i = 0; i < 60; i++) {
      const noise = (Math.random() - 0.5) * 0.05;
      const drift = Math.sin(i / 9) * 0.012;
      v = clamp(v * (1 + noise + drift), 0.6, 1.8);
      pts.push(+v.toFixed(4));
    }
    pts[pts.length - 1] = +base.toFixed(4);
    m.history = pts;
  }
  return m;
}

function ensureMarket() {
  // лениво: только для тех предметов, что реально нужны
  if (!G._marketReady) {
    G.state.market = G.state.market || {};
    G._marketReady = true;
  }
}

function marketGet(id) { return ensureMarketEntry(id); }

function marketPrice(id, wear, st, phase, pat, flt) {
  const it = G.items.get(id);
  return priceOf(it, wear, st, phase, pat, flt);
}

function marketTrend(id) {
  const m = marketGet(id);
  const h = m.history;
  if (h.length < 2) return 0;
  const a = h[h.length - 6] || h[0];
  const b = h[h.length - 1];
  return ((b - a) / a) * 100;
}

function marketBuyPrice(id, wear, st, phase, pat, flt) {
  return Math.round(priceOf(G.items.get(id), wear, st, phase, pat, flt) * (1 + MARKET.FEE_BUY));
}

function marketSellPrice(id, wear, st, phase, pat, flt) {
  return Math.round(priceOf(G.items.get(id), wear, st, phase, pat, flt) * (1 - MARKET.FEE_SELL));
}

/* =========================================================
   СВОЯ ЦЕНА
   По умолчанию цена рыночная — сделка проходит мгновенно.
   Дороже рынка при продаже (или дешевле при покупке) —
   заявка в стакан: чем жаднее цена, тем дольше её не берут.
   ========================================================= */
const ORDER = { TICK_MS: 8000, MAX_PREMIUM: 0.5 };

function newOrderId() {
  return 'o' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function myOrders() {
  if (!Array.isArray(G.state.orders)) G.state.orders = [];
  return G.state.orders;
}

/* цена «как сейчас» для этого варианта */
function orderRef(kind, id, wear, st, phase, pat, flt) {
  return kind === 'sell'
    ? marketSellPrice(id, wear, st, phase, pat, flt)
    : marketBuyPrice(id, wear, st, phase, pat, flt);
}

/* шанс исполнения за один тик рынка (8 секунд) */
function fillChance(kind, price, ref) {
  if (!ref || ref <= 0) return 1;
  const p = Math.max(1, Math.round(price));
  // насколько цена жаднее рынка
  const premium = kind === 'sell' ? (p / ref - 1) : (ref / p - 1);
  if (premium <= 0.0005) return 1;            // по рынку — мгновенно
  // слишком далеко от рынка (дороже/дешевле более чем на 50%) — не купят вообще
  if (premium > ORDER.MAX_PREMIUM) return 0;
  return clamp(0.5 / (1 + Math.pow(premium * 18, 1.5)), 0.002, 1);
}

/* сколько в среднем ждать одну штуку, в секундах (Infinity — не купят) */
function waitSeconds(kind, price, ref) {
  const ch = fillChance(kind, price, ref);
  if (!ch) return Infinity;
  return Math.round(ORDER.TICK_MS / 1000 / ch);
}

function waitText(sec) {
  if (!isFinite(sec)) return 'не купят';
  if (sec <= 12) return 'сразу';
  if (sec < 120) return `≈ ${Math.max(1, Math.round(sec / 10)) * 10} сек`;
  if (sec < 5400) return `≈ ${Math.max(1, Math.round(sec / 60))} мин`;
  const h = sec / 3600;
  return h < 48 ? `≈ ${h.toFixed(h < 10 ? 1 : 0)} ч` : 'очень долго';
}

/* выставить лот: цена не выше рынка — продажа сразу */
function placeSell(id, wear, st, phase, count, price, pat, flt) {
  const it = G.items.get(id);
  if (!it) return false;
  if (it.nm) { toast('Не продаётся на рынке', 'Этот предмет нельзя выставить на рынок', 'bad'); return false; }
  const k = invKey(id, wear, st, phase, pat, flt);
  if (typeof isFavKey === 'function' && isFavKey(k)) { toast('Предмет в избранном', 'Убери его из избранного, чтобы продать', 'bad'); return false; }
  const have = G.state.inv[k] || 0;
  const rsv = typeof tradeReservedCount === 'function' ? tradeReservedCount(k) : 0;
  const freeForSale = Math.max(0, have - rsv);
  count = Math.min(count || 1, freeForSale);
  if (count <= 0) { toast('Нет предметов', rsv > 0 ? 'Предмет зарезервирован в трейде — дождись завершения или отмени сделку' : 'Этого варианта нет в инвентаре', 'bad'); return false; }

  const ref = marketSellPrice(id, wear, st, phase, pat, flt);
  const p = Math.max(1, Math.round(price || ref));
  if (p <= ref) return doSell(id, wear, st, phase, count, p, pat, flt);

  const rm = removeItemEx(k, count);
  if (!rm) { toast('Нет предметов', 'Этого варианта нет в инвентаре', 'bad'); return false; }
  myOrders().push({
    oid: newOrderId(), kind: 'sell', id, wear: wear || null,
    st: !!st, phase: phase || null, pat: pat != null ? pat : null, flt: flt != null ? flt : null,
    price: p, count, bound: rm.boundUsed, at: Date.now(),
  });
  saveGame();
  const maxOk = Math.round(ref * (1 + ORDER.MAX_PREMIUM));
  if (!fillChance('sell', p, ref)) {
    toast('Лот выставлен, но его не купят', `${it.w}${it.s ? ' | ' + it.s : ''} · ${fmtMoney(p)} — слишком дорого. Пока цена не станет ближе к рынку (до ${fmtMoney(maxOk)} ₽), лот покупать не будут.`, 'bad');
  } else {
    toast('Лот выставлен', `${it.w}${it.s ? ' | ' + it.s : ''} · ${count} шт. по ${fmtMoney(p)}`, 'gold');
  }
  return true;
}

/* заявка на покупку: цена не ниже рынка — покупаем сразу по рынку */
function placeBuy(id, wear, st, phase, count, price) {
  const it = G.items.get(id);
  if (!it) return false;
  if (it.nm) { toast('Не продаётся на рынке', 'Этот предмет нельзя купить на рынке', 'bad'); return false; }
  const ref = marketBuyPrice(id, wear, st, phase);
  const p = Math.max(1, Math.round(price || ref));
  if (p >= ref) return doBuy(id, wear, st, phase, count);

  const total = p * count;
  const pay = spendMoneyEx(total);
  if (!pay) { toast('Недостаточно средств', `Нужно ${fmtMoney(total)}`, 'bad'); return false; }
  myOrders().push({
    oid: newOrderId(), kind: 'buy', id, wear: wear || null,
    st: !!st, phase: phase || null, price: p, count,
    boundMoney: pay.boundUsed, at: Date.now(),
  });
  saveGame();
  const minOk = Math.ceil(ref / (1 + ORDER.MAX_PREMIUM));
  if (!fillChance('buy', p, ref)) {
    toast('Заявка создана, но её не исполнят', `${it.w}${it.s ? ' | ' + it.s : ''} · ${fmtMoney(p)} — слишком дёшево. Пока цена не станет ближе к рынку (от ${fmtMoney(minOk)} ₽), заявку исполнять не будут.`, 'bad');
  } else {
    toast('Заявка создана', `${it.w}${it.s ? ' | ' + it.s : ''} · ${count} шт. по ${fmtMoney(p)}`, 'gold');
  }
  return true;
}

function cancelOrder(oid) {
  const list = myOrders();
  const i = list.findIndex(o => o.oid === oid);
  if (i < 0) return false;
  const o = list[i];
  const it = G.items.get(o.id);
  if (o.kind === 'sell') {
    const nb = Math.min(o.count, Number(o.bound) || 0);
    for (let n = 0; n < o.count; n++) addItem(o.id, o.wear, o.st, o.phase, o.pat, o.flt, n < nb);
  } else {
    const total = o.price * o.count;
    refundMoney(total, Math.min(total, Number(o.boundMoney) || 0));
  }
  list.splice(i, 1);
  saveGame();
  toast('Заявка снята', it ? `${it.w}${it.s ? ' | ' + it.s : ''} · ${o.count} шт.` : '', 'info');
  return true;
}

/* исполнение лотов и заявок — раз в тик рынка */
function processOrders() {
  const list = myOrders();
  if (!list.length) return 0;
  let filled = 0;

  for (let i = list.length - 1; i >= 0; i--) {
    const o = list[i];
    const it = G.items.get(o.id);
    if (!it) { list.splice(i, 1); continue; }
    if (it.nm) {
      if (o.kind === 'sell') {
        const nb = Math.min(o.count, Number(o.bound) || 0);
        for (let n = 0; n < o.count; n++) addItem(o.id, o.wear, o.st, o.phase, o.pat, o.flt, n < nb);
      } else {
        const total = o.price * o.count;
        refundMoney(total, Math.min(total, Number(o.boundMoney) || 0));
      }
      list.splice(i, 1);
      saveGame();
      continue;
    }

    const ref = orderRef(o.kind, o.id, o.wear, o.st, o.phase, o.pat, o.flt);
    const ch = fillChance(o.kind, o.price, ref);
    if (!(ch > 0) || Math.random() > ch) continue;

    const m = marketGet(o.id);
    if (o.kind === 'sell') {
      /* ограниченные копии лота (их продаём первыми) дают ограниченные деньги */
      const bUnit = (Number(o.bound) || 0) > 0 ? 1 : 0;
      if (bUnit) o.bound = Math.max(0, (Number(o.bound) || 0) - 1);
      addMoney(o.price, bUnit ? o.price : 0);
      G.state.stats.sold = (G.state.stats.sold || 0) + 1;
      if (o.price > (G.state.stats.bestSell || 0)) G.state.stats.bestSell = o.price;
      m.pressure = clamp((m.pressure || 0) - MARKET.IMPACT_SELL * 2.1, -0.45, 1.4);
      m.mult = clamp(m.mult * (1 - 0.0018), 0.55, 2.2);
      incTask('sell', 1);
      try { incTask('sellsum', o.price); } catch (e) {}
      toast('Лот продан', `${it.w}${it.s ? ' | ' + it.s : ''} · +${fmtMoney(o.price)}`, 'good');
    } else {
      /* заявка тратит замороженные ограниченные деньги первыми */
      const bAvail = Math.max(0, Number(o.boundMoney) || 0);
      const bUse = bAvail > 0 ? Math.min(bAvail, o.price) : 0;
      if (bUse > 0) o.boundMoney = bAvail - bUse;
      addItem(o.id, o.wear, o.st, o.phase, o.pat, o.flt, bUse > 0);
      G.state.stats.bought = (G.state.stats.bought || 0) + 1;
      m.pressure = clamp((m.pressure || 0) + MARKET.IMPACT * 1.9, -0.45, 1.4);
      m.mult = clamp(m.mult * 1.0022, 0.6, 2.2);
      incTask('buy', 1);
      toast('Заявка исполнена', `${it.w}${it.s ? ' | ' + it.s : ''} · ${fmtMoney(o.price)}`, 'good');
    }
    m.history.push(+(m.mult * (1 + m.pressure)).toFixed(4));
    if (m.history.length > 80) m.history.shift();

    o.count -= 1;
    filled++;
    if (o.count <= 0) list.splice(i, 1);
  }

  if (filled) saveGame();
  return filled;
}

/* торговые операции */
function doBuy(id, wear, st, phase, count = 1) {
  const it = G.items.get(id);
  if (!it) return false;
  if (it.nm) { toast('Не продаётся на рынке', 'Этот предмет нельзя купить на рынке', 'bad'); return false; }
  // цена растёт по мере покупки: каждая следующая копия дороже
  let total = 0, unitAtStart = 0;
  const units = [];
  const m0 = marketGet(id);
  for (let i = 0; i < count; i++) {
    const unit = Math.round(priceOf(it, wear, st, phase) * (1 + i * MARKET.IMPACT));
    if (i === 0) unitAtStart = unit;
    units.push(unit);
    total += unit;
  }
  const pay = spendMoneyEx(total);
  if (!pay) { toast('Недостаточно средств', `Нужно ${fmtMoney(total)}`, 'bad'); return false; }
  /* каждая купленная копия получает свой шаблон и float;
     ограниченные деньги (тратятся первыми) помечают первые оплаченные ими копии */
  let acc = 0;
  for (let i = 0; i < count; i++) {
    const isB = pay.boundUsed > acc;
    acc += units[i];
    addItem(id, wear, st, phase, null, null, isB);
  }

  // покупка поднимает цену тем сильнее, чем больше куплено
  m0.pressure = clamp((m0.pressure || 0) + MARKET.IMPACT * Math.sqrt(count) * 1.9, -0.45, 1.4);
  m0.mult = clamp(m0.mult * (1 + 0.0022 * Math.sqrt(count)), 0.6, 2.2);
  m0.history.push(+(m0.mult * (1 + m0.pressure)).toFixed(4));
  if (m0.history.length > 80) m0.history.shift();

  G.state.stats.bought = (G.state.stats.bought || 0) + count;
  incTask('buy', count);
  saveGame();
  const avg = Math.round(total / count);
  const grew = count > 1 ? ` (средняя ${fmtMoney(avg)})` : '';
  toast(`Куплено ×${count}`, `${it.w} | ${it.s} · −${fmtMoney(total)}${grew}`, 'good');
  return true;
}

function doSell(id, wear, st, phase, count = 1, price = 0, pat, flt) {
  const it = G.items.get(id);
  if (!it) return false;
  if (it.nm) { toast('Не продаётся на рынке', 'Этот предмет нельзя продать на рынке', 'bad'); return false; }
  const k = invKey(id, wear, st, phase, pat, flt);
  if (typeof isFavKey === 'function' && isFavKey(k)) { toast('Предмет в избранном', 'Убери его из избранного, чтобы продать', 'bad'); return false; }
  const have = G.state.inv[k] || 0;
  const rsv = typeof tradeReservedCount === 'function' ? tradeReservedCount(k) : 0;
  count = Math.min(count, Math.max(0, have - rsv));
  if (count <= 0) { toast('Нет предметов', rsv > 0 ? 'Предмет зарезервирован в трейде' : '', 'bad'); return false; }

  // цена: по умолчанию рыночная (минус комиссия), иначе — своя, но не выше рынка
  const ref = Math.round(priceOf(it, wear, st, phase, pat, flt) * (1 - MARKET.FEE_SELL));
  const at = price > 0 ? Math.min(Math.round(price), ref) : ref;

  // продажа давит цену вниз: каждая следующая копия дешевле
  const units = [];
  let total = 0;
  for (let i = 0; i < count; i++) {
    const u = Math.round(at * (1 - i * MARKET.IMPACT_SELL));
    units.push(u);
    total += u;
  }
  const unit = Math.round(total / count);
  const rm = removeItemEx(k, count);
  if (!rm) { toast('Нет предметов', '', 'bad'); return false; }
  /* ограниченные копии списываются первыми и приносят ограниченные деньги */
  let boundMoney = 0;
  for (let i = 0; i < rm.boundUsed && i < units.length; i++) boundMoney += units[i];
  addMoney(total, boundMoney);

  const m = marketGet(id);
  m.pressure = clamp((m.pressure || 0) - MARKET.IMPACT_SELL * Math.sqrt(count) * 2.1, -0.45, 1.4);
  m.mult = clamp(m.mult * (1 - 0.0018 * Math.sqrt(count)), 0.55, 2.2);
  m.history.push(+(m.mult * (1 + m.pressure)).toFixed(4));
  if (m.history.length > 80) m.history.shift();

  G.state.stats.sold = (G.state.stats.sold || 0) + count;
  if (unit > (G.state.stats.bestSell || 0)) G.state.stats.bestSell = unit;
  incTask('sell', count);
  try { incTask('sellsum', total); } catch (e) {}
  saveGame();
  toast(`Продано ×${count}`, `${it.w} | ${it.s} · +${fmtMoney(total)}`, 'good');
  return true;
}

/* тик рынка — плавное изменение цен */
function marketTick() {
  const keys = Object.keys(G.state.market);
  if (!keys.length) return;
  for (const id of keys) {
    const m = G.state.market[id];
    if (!m) continue;
    const drift = (Math.random() - 0.5) * MARKET.VOLATILITY;
    // мягкий возврат к 1.0
    const back = (1 - m.mult) * 0.006;
    m.mult = clamp(m.mult * (1 + drift) + back, 0.55, 2.2);
    // давление от торговли постепенно рассасывается
    if (m.pressure) {
      m.pressure *= 0.93;
      if (Math.abs(m.pressure) < 0.0015) m.pressure = 0;
    }
    m.history.push(+(m.mult * (1 + (m.pressure || 0))).toFixed(4));
    if (m.history.length > 80) m.history.shift();
  }
}

/* ---------- шансы кейса ----------
   admin.chances — веса редкостей в процентах (100 = гарантированный дроп).
   Веса нормализуются по пулу кейса; если пул пуст — берутся базовые веса Valve. */
function caseWeights(c) {
  const pool = c.pool || [];
  const ad = (G.state && G.state.admin) || {};
  const ch = ad.chances || {};
  const v2 = ad.chancesV === 2;
  let weights = pool.map(p => {
    const b = ch[p.r];
    if (b == null) return v2 ? p.w * 100 : p.w;
    const n = Math.max(0, Number(b) || 0);
    return v2 ? n : p.w * n;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  if (!(total > 0)) {
    weights = pool.map(p => p.w);
    total = weights.reduce((a, b) => a + b, 0) || 1;
  }
  return { weights, total };
}

function caseOdds(caseId) {
  const c = G.cases.get(caseId);
  if (!c) return [];
  const { weights, total } = caseWeights(c);
  return c.pool.map((p, i) => ({
    r: p.r, base: p.w, weight: weights[i] !== undefined ? weights[i] : 0,
    pct: (weights[i] !== undefined ? weights[i] : 0) / total * 100,
  }));
}

/* случайный дроп из кейса */
function rollCase(caseId) {
  const c = G.cases.get(caseId);
  if (!c) return null;
  const pool = c.pool;
  const { weights, total: totalW } = caseWeights(c);

  // админский «удачный» шанс: с вероятностью luck% берём самый редкий пул
  const luck = G.state.admin && G.state.admin.luck != null ? G.state.admin.luck : 0;
  if (luck > 0 && Math.random() * 100 < luck) {
    let best = -1;
    for (let i = 0; i < pool.length; i++) {
      if (!(weights[i] > 0)) continue;
      if (best < 0 || weights[i] / totalW < weights[best] / totalW) best = i;
    }
    if (best < 0) best = pool.length - 1;
    return { id: pick(pool[best].items), rarity: pool[best].r };
  }

  let r = Math.random() * totalW;
  let bucket = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) {
    if (r < weights[i]) { bucket = pool[i]; break; }
    r -= weights[i];
  }
  const id = pick(bucket.items);
  return { id, rarity: bucket.r };
}

/* износ по реальному флоату */
function rollWearFor(it) {
  const min = it.fmin != null ? it.fmin : 0.0;
  const max = it.fmax != null ? it.fmax : 1.0;
  // распределение с уклоном в FT (как в реальных кейсах)
  let t = Math.random();
  t = Math.pow(t, 0.85);
  if (Math.random() < 0.35) t = 0.25 + Math.random() * 0.5;
  const f = clamp(min + t * (max - min), min, max);
  const wear = wearFromFloat(f);
  return { wear: wear.code, float: +f.toFixed(6) };
}

function wearFromFloat(f) {
  if (f < 0.07) return G.data.wear[0];
  if (f < 0.15) return G.data.wear[1];
  if (f < 0.38) return G.data.wear[2];
  if (f < 0.45) return G.data.wear[3];
  return G.data.wear[4];
}

function rollPhase(it) {
  if (window.GamePatterns) return window.GamePatterns.rollPhase(it);
  if (!it.phases || !it.phases.length) return null;
  return pick(it.phases);
}

/* полный ролл дропа: износ, float, шаблон, фаза Doppler, StatTrak */
function makeDrop(caseId) {
  const rolled = rollCase(caseId);
  if (!rolled) return null;
  const it = G.items.get(rolled.id);
  const w = rollWearFor(it);
  const st = !!it.st && Math.random() < 0.1;
  const pat = window.GamePatterns ? window.GamePatterns.rollTemplate() : null;
  const phase = rollPhase(it);
  return { it, wear: w.wear, float: w.float, st, phase, pat, rarity: rolled.rarity };
}

window.GameMarket = {
  priceOf, marketGet, marketPrice, marketTrend, marketBuyPrice, marketSellPrice,
  doBuy, doSell, marketTick, rollCase, makeDrop, rollWearFor, wearFromFloat, phaseMult,
  pricePressure, MARKET, caseOdds, caseWeights,
  placeSell, placeBuy, cancelOrder, processOrders, myOrders,
  fillChance, waitSeconds, waitText, orderRef, ORDER,
};
