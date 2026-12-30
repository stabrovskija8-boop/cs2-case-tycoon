/* =========================================================
   СТРАНИЦЫ И ИНТЕРФЕЙС
   ========================================================= */
'use strict';

const TITLES = {
  home: ['Главная', 'Твой путь к легендарным скинам'],
  cases: ['Кейсы', 'Открывай реальные кейсы CS2 — от «Фрактуры» до перчаток'],
  keys: ['Ключи', 'Ключи к кейсам — покупай пачкой и открывай без задержек'],
  market: ['Рынок', 'Цены привязаны к реальному рынку CS2, но живут своей жизнью'],
  skins: ['Скины', 'Каталог всех скинов из кейсов'],
  stickers: ['Наклейки', 'Коллекция наклеек — клей их на скины'],
  capsules: ['Стикер-капсулы', 'Вскрывай капсулы — внутри случайные наклейки'],
  agents: ['Агенты', 'Модели игроков CS2 — от рядовых до легенд'],
  music: ['Музыка', 'Музыкальные наборы — включай диски и слушай'],
  misc: ['Коллекционное', 'Граффити, нашивки, брелоки и значки CS2'],
  inventory: ['Инвентарь', 'Твоя коллекция'],
  trades: ['Трейды', 'Обмен скинами с игроками — без комиссии'],
  upgrade: ['Апгрейд', 'Обменяй скин на более ценный — с риском'],
  contracts: ['Контракты', 'Пять скинов одной редкости → один выше рангом'],
  wheel: ['Фортуна', 'Колесо удачи: деньги, кейсы и скины'],
  tasks: ['Задания', 'Выполняй и получай награды'],
  battlepass: ['Батл-пасс', '140 уровней наград: бесплатный и премиум-трек Gold Pass'],
  advent: ['Новогодний календарь', 'Адвент-календарь: 31 окошко с подарками — забирай по дню'],
  secret: ['Тайное', 'Секретная галерея новогодних работ игроков'],
  notif: ['Уведомления', 'Промокоды и подарки от администратора'],
  promos: ['Промокоды', 'Ввод кода и история получения'],
  tops: ['Топы', 'Лучшие игроки сервера — по кейсам, деньгам и дропам'],
  rating: ['Рейтинг', 'Общий рейтинг игроков по богатству · друзья по ID'],
  ach: ['Достижения', 'Список целей: открывай, торгуй, апгрейди — получай награды'],
  medals: ['Медали', 'Награды за достижения и медали на заказ'],
  profile: ['Профиль', 'Обои, рамка, аватар и медали — оформи себя'],
  settings: ['Настройки', 'Игра под тебя'],
  admin: ['Админ-панель', 'Управление шансами, деньгами и предметами'],
};

/* =========================================================
   НОВЫЙ ГОД: даты ивента, обратный отсчёт, скидки, адвент
   ========================================================= */
function nyDate() {
  const raw = window.__nyDate;
  const d = raw ? new Date(raw) : new Date();
  return isNaN(d.getTime()) ? new Date() : d;
}
/* ивент идёт весь декабрь и первые две недели января */
function isNY() {
  const d = nyDate();
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 14);
}
/* обратный отсчёт: до конца ивента (в сезон) или до его старта */
function nyCountdown() {
  const now = nyDate();
  let target, tail;
  if (isNY()) {
    const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    target = new Date(y, 0, 15, 0, 0, 0);
    tail = 'до конца ивента';
  } else {
    const y = now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
    target = new Date(y, 11, 1, 0, 0, 0);
    tail = 'до старта ивента';
  }
  const ms = Math.max(0, target - now);
  const sec = Math.floor(ms / 1000);
  const days = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return { tail, text: `${days} ${plural(days, 'день', 'дня', 'дней')} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` };
}
function nyCountdownText() { const c = nyCountdown(); return `${c.tail} ${c.text}`; }

/* какое окошко адвента доступно сегодня: в декабре — число, 1–14 января — все 31, иначе 0 */
function nyAdventToday() {
  if (!isNY()) return 0;
  const d = nyDate();
  if (d.getMonth() === 11) return Math.min(31, d.getDate());
  return 31;
}
function nyAdventClaimable() {
  const today = nyAdventToday();
  if (!today) return 0;
  const cl = (G.state.advent && G.state.advent.claimed) || {};
  let n = 0;
  for (let i = 1; i <= today; i++) if (!cl[i]) n++;
  return n;
}

/* небольшие новогодние скидки на кейсы: 10–25% (детерминированно по id кейса) */
function caseDiscount(c) {
  if (!c || !isNY()) return 0;
  let h = 0;
  const s = String(c.id || '');
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return [10, 15, 20, 25][h % 4];
}
function caseTotalDiscount(c) {
  return clamp(caseDiscount(c) + primeShopDiscount(), 0, 90);
}
function casePriceNow(c) {
  if (!c) return 0;
  const d = caseTotalDiscount(c);
  return d ? Math.max(1, Math.round(c.price * (100 - d) / 100)) : c.price;
}
/* цена покупки в магазине со скидкой Prime / Prime Elite (не влияет на продажу и оценку) */
function shopUnitPrice(base) {
  base = Math.max(0, Number(base) || 0);
  const d = primeShopDiscount();
  return d ? Math.max(1, Math.round(base * (100 - d) / 100)) : base;
}
function shopPriceHtml(base, money, noOld) {
  const d = primeShopDiscount();
  const f = money ? fmtMoney : fmt;
  if (!d) return f(base);
  if (noOld) return `<b class="case-now">${f(shopUnitPrice(base))}</b> <span class="prime-sale-tag">−${d}%</span>`;
  return `<s class="case-old">${f(base)}</s> <b class="case-now">${f(shopUnitPrice(base))}</b> <span class="prime-sale-tag">−${d}%</span>`;
}
function shopDiscountBanner() {
  const d = primeShopDiscount();
  if (!d) return '';
  return `<div class="shop-prime-sale">${primeBadgeHtml(primeTier())}<span>Скидка ${d}% в магазине: кейсы, ключи, контейнеры, агенты, музыка, наклейки и коллекционное</span></div>`;
}

/* награды адвент-календаря: 31 день, один подарок в день.
   Новогодние скины — только настоящие зимние скины CS2 из каталога.
   Если цена скина ниже старой награды, разницу выдаём деньгами (kind: 'combo'). */
const NY_ADVENT_TOTAL = 31;
const NY_GIFT_SVG = '<svg viewBox="0 0 24 24"><path d="M3 9h18v3H3zM4.5 12h15v8h-15zM10.5 9V7.3A2.3 2.3 0 1 0 8.2 9h2.3zm3 0h2.3a2.3 2.3 0 1 0-2.3-2.3V9zM11 12h2v8h-2z"/></svg>';
const NY_MUSIC_ID = 'music-ny2027';

/* новогодний набор: настоящий скин (или несколько) + денежная доплата */
function nyPack(item, extra, money, label, short) {
  return {
    kind: 'combo', item, wear: 'FT',
    extra: (extra || []).map(x => ({ item: x[0], wear: x[1] || 'FT' })),
    money: Math.max(0, Number(money) || 0),
    label: label || '', short: short || '',
  };
}
function nyMusicFree() { return isNY(); }
/* доступен ли музыкальный набор: купленный — всегда, новогодний — бесплатно в сезон, Prime-кит — по статусу */
function musicHave(id) {
  if (!id) return false;
  if (G.state && G.state.musicOwned && G.state.musicOwned[id] > 0) return true;
  const m = G.musicMap && G.musicMap.get(id);
  if (m && m.prime) return primeTier() >= (Number(m.prime) || 1);
  return id === NY_MUSIC_ID && nyMusicFree();
}

/* ---------- Prime / Prime Elite: общие хелперы интерфейса ---------- */
function primeBadgeHtml(tier) {
  tier = Number(tier) || 0;
  if (tier >= 2) return '<span class="prime-badge elite" title="Prime Elite">PRIME ELITE</span>';
  if (tier >= 1) return '<span class="prime-badge" title="Prime">PRIME</span>';
  return '';
}
function primeTierOfPf(pf) {
  if (!pf) return 0;
  const t = Number(pf.prime) || 0;
  return t >= 2 ? 2 : t >= 1 ? 1 : 0;
}
function primeNameCls(tier) {
  tier = Number(tier) || 0;
  return tier >= 2 ? 'prime-name elite' : tier >= 1 ? 'prime-name' : '';
}
function primeSinceText(ms) {
  ms = Number(ms) || 0;
  if (!ms) return '';
  try {
    const d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return `с ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  } catch (e) { return ''; }
}
/* сколько стоит покупка/повышение статуса (доплата разницы при переходе Prime → Elite) */
function primeCostFor(tier) {
  const cur = primeTier();
  tier = Number(tier) === 2 ? 2 : 1;
  if (cur >= tier) return 0;
  return tier === 1 ? PRIME_PRICE[1] : PRIME_PRICE[2] - (cur >= 1 ? PRIME_PRICE[1] : 0);
}
/* социальная витрина: место среди Prime-игроков из загруженного рейтинга (на рейтинг не влияет) */
function primePlayersInfo(tier) {
  tier = Number(tier) || 0;
  if (!tier) return { total: 0, place: 0 };
  const myId = G.state.playerId;
  const my = pfOwnSnap();
  const myW = my ? Math.max(0, Number(my.wealth) || 0) : 0;
  const map = new Map();
  ((ratingUI && ratingUI.entries) || []).forEach(e => {
    if (!e || !e.id) return;
    if (isTestEntry(e)) return;
    const pf = (e.id === myId && my) ? my.pf : pfOfEntry(e);
    if (primeTierOfPf(pf) >= 1) map.set(String(e.id), { id: String(e.id), w: Math.max(0, Number(e.wealth) || 0) });
  });
  if (!map.has(myId)) map.set(myId, { id: myId, w: myW });
  const list = Array.from(map.values()).sort((a, b) => b.w - a.w);
  const place = list.findIndex(x => x.id === myId) + 1;
  return { total: list.length, place };
}

/* ---------- Prime / Prime Elite: промо-окно, витрина и покупка ---------- */
const PRIME_OFFER_MAX = 3;
let primeUI = { pending: 0, mode: '' };
let primeOfferAutoTries = 0;

function primeOfferState() {
  const s = G.state;
  if (!s.primeOffer || typeof s.primeOffer !== 'object') {
    s.primeOffer = { shown: 0, never: false, last: 0, afford: false, rich: false };
  }
  const o = s.primeOffer;
  o.shown = Math.max(0, Math.min(PRIME_OFFER_MAX, Math.round(Number(o.shown) || 0)));
  if (typeof o.never !== 'boolean') o.never = !!o.never;
  o.last = Math.max(0, Number(o.last) || 0);
  if (typeof o.afford !== 'boolean') o.afford = !!o.afford;
  if (typeof o.rich !== 'boolean') o.rich = !!o.rich;
  return o;
}
function primeOfferCan() {
  const o = primeOfferState();
  return primeTier() === 0 && !o.never && o.shown < PRIME_OFFER_MAX;
}
function primeOfferMarkShown() {
  const o = primeOfferState();
  o.shown = Math.min(PRIME_OFFER_MAX, o.shown + 1);
  o.last = Date.now();
  const m = G.state.money || 0;
  if (m >= PRIME_PRICE[1]) o.afford = true;
  if (m >= PRIME_PRICE[2]) o.rich = true;
  saveGame();
}
function primeOfferDismiss() {
  const o = primeOfferState();
  o.never = true;
  saveGame();
  closeOverlay('ov-prime');
  toast('Больше не показывать', 'Окно статуса Prime больше не появится', 'info');
}

function primeModalPerks(tier) {
  tier = Number(tier) || 0;
  if (tier >= 2) {
    return [
      'Всё из PRIME + анимированный бейдж PRIME ELITE',
      '2 рамки Prime Elite и 3 своих обоев (плюс 2 рамки и 3 обоев Prime)',
      'Медаль «Prime Elite» и 7 слотов медалей (вместо 5)',
      '+10% XP и +2 бонусных спина колеса в неделю',
      'Ежедневно +3 задания (11 вместо 8, не считая сезонных), +20% к наградам и бонусу за все задания',
      'Апгрейд: +1,5 п.п. к шансу успеха',
      'Ежедневный кейс «Сны и кошмары» со 100% шансом',
      'Магазин: постоянная скидка 5% на кейсы, ключи, контейнеры, агентов, музыку, наклейки и коллекционное',
      'Доступ ко всей косметике и музыке обоих уровней',
    ];
  }
  if (tier === 1) {
    return [
      'Бейдж PRIME и золотая подсветка ника',
      '2 рамки Prime и 3 эксклюзивных обоев',
      'Медаль «Prime» и 6 слотов медалей (вместо 5)',
      '+5% XP и +1 бонусный спин колеса в неделю',
      'Ежедневно +1 задание (9 вместо 8, не считая сезонных), +10% к наградам и бонусу за все задания',
      'Апгрейд: +0,5 п.п. к шансу успеха',
      'Ежедневный кейс «Сны и кошмары» со 100% шансом',
      'Магазин: постоянная скидка 3% на кейсы, ключи, контейнеры, агентов, музыку, наклейки и коллекционное',
      'Личная строка-статус и музыкальный набор Prime',
    ];
  }
  return [];
}

function renderPrimeModal() {
  const box = document.querySelector('#prime-modal');
  if (!box) return;
  const s = G.state;
  const tier = primeTier();
  const money = s.money || 0;
  const pending = primeUI.pending;
  const promo = primeUI.mode === 'promo';
  const sinceTxt = primeSinceText(s.prime && s.prime.since);
  const head = (eyebrow, title, sub) => `<div class="prime-modal-head">
      <div class="prime-modal-crown"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"/></svg></div>
      <div class="prime-modal-eyebrow">${eyebrow}</div>
      <h3>${title}</h3>
      <p class="prime-modal-sub">${sub}</p>
      <div class="prime-modal-bal">Баланс: <b>${fmtMoney(money)}</b></div>
    </div>`;

  if (pending) {
    const t = pending === 2 ? 2 : 1;
    const cost = primeCostFor(t);
    const label = t === 2 ? 'PRIME ELITE' : 'PRIME';
    const isUp = tier >= 1 && t === 2;
    box.innerHTML = `${head('ПОДТВЕРЖДЕНИЕ ПОКУПКИ', label,
      isUp
        ? `Доплата разницы до <b>PRIME ELITE</b> — <b>${fmtMoney(cost)}</b>. Всего за статус: ${fmtMoney(PRIME_PRICE[2])}.`
        : `Разовая покупка навсегда — <b>${fmtMoney(cost)}</b>.`)}
      <div class="prime-modal-note">Покупка разовая и навсегда: после подтверждения деньги спишутся сразу, статус и все бонусы останутся с тобой.</div>
      <div class="prime-modal-btns">
        <button class="btn ghost" data-prime-cancel>Отмена</button>
        <button class="btn primary ${t === 2 ? 'elite-btn' : ''}" data-prime-confirm="${t}">Подтвердить · ${fmtMoney(cost)}</button>
      </div>`;
  } else {
    let body = '';
    if (tier >= 2) {
      body = `<div class="prime-modal-active elite">
          <div class="pma-title">PRIME ELITE активен${sinceTxt ? ' · ' + sinceTxt : ''}</div>
          <div class="pma-sub">Максимальный статус навсегда: анимированный бейдж, лучшая косметика, 7 слотов медалей, +10% XP, 2 бонусных спина в неделю, +3 задания, +1,5 п.п. к апгрейду, ежедневный кейс «Сны и кошмары» со 100% шансом и скидка 5% в магазине.</div>
          <ul class="prime-modal-list">${primeModalPerks(2).map(x => `<li>${x}</li>`).join('')}</ul>
        </div>`;
    } else if (tier === 1) {
      const upCost = primeCostFor(2);
      const lack = Math.max(0, upCost - money);
      body = `<div class="prime-modal-active">
          <div class="pma-title">PRIME активен${sinceTxt ? ' · ' + sinceTxt : ''}</div>
          <div class="pma-sub">Статус навсегда: бейдж, подсветка ника, косметика, медаль, скидка 3% в магазине, +1 задание, +0,5 п.п. к апгрейду и ежедневный кейс «Сны и кошмары» со 100% шансом.</div>
          <ul class="prime-modal-list">${primeModalPerks(1).map(x => `<li>${x}</li>`).join('')}</ul>
        </div>
        <div class="prime-modal-plan elite prime-modal-up">
          <div class="pmp-badge-top">СЛЕДУЮЩИЙ УРОВЕНЬ</div>
          <div class="pmp-head"><b>PRIME ELITE</b></div>
          <div class="pmp-price">${fmtMoney(upCost)} <small>доплата</small></div>
          <div class="pmp-once">всего за статус ${fmtMoney(PRIME_PRICE[2])} · навсегда</div>
          <ul class="pmp-list">${primeModalPerks(2).map(x => `<li>${x}</li>`).join('')}</ul>
          <button class="btn primary elite-btn pmp-btn" data-prime-buy="2" ${money < upCost ? 'disabled' : ''}>Доплатить и получить PRIME ELITE</button>
          ${money < upCost ? `<div class="pmp-lack">Не хватает ${fmtMoney(lack)}</div>` : ''}
        </div>`;
    } else {
      const lack1 = Math.max(0, PRIME_PRICE[1] - money);
      const lack2 = Math.max(0, PRIME_PRICE[2] - money);
      body = `<div class="prime-modal-plans">
        <div class="prime-modal-plan">
          <div class="pmp-head"><b>PRIME</b></div>
          <div class="pmp-price">${fmtMoney(PRIME_PRICE[1])}</div>
          <div class="pmp-once">разово · навсегда</div>
          <ul class="pmp-list">${primeModalPerks(1).map(x => `<li>${x}</li>`).join('')}</ul>
          <button class="btn primary pmp-btn" data-prime-buy="1" ${money < PRIME_PRICE[1] ? 'disabled' : ''}>Купить PRIME</button>
          ${lack1 > 0 ? `<div class="pmp-lack">Не хватает ${fmtMoney(lack1)}</div>` : `<div class="pmp-have">Можно купить прямо сейчас</div>`}
        </div>
        <div class="prime-modal-plan elite">
          <div class="pmp-badge-top">МАКСИМУМ</div>
          <div class="pmp-head"><b>PRIME ELITE</b></div>
          <div class="pmp-price">${fmtMoney(PRIME_PRICE[2])}</div>
          <div class="pmp-once">разово · навсегда</div>
          <ul class="pmp-list">${primeModalPerks(2).map(x => `<li>${x}</li>`).join('')}</ul>
          <button class="btn primary elite-btn pmp-btn" data-prime-buy="2" ${money < PRIME_PRICE[2] ? 'disabled' : ''}>Купить PRIME ELITE</button>
          ${lack2 > 0 ? `<div class="pmp-lack">Не хватает ${fmtMoney(lack2)}</div>` : `<div class="pmp-have">Можно купить прямо сейчас</div>`}
        </div>
      </div>`;
    }
    const foot = (promo && tier === 0)
      ? `<div class="prime-modal-foot">
          <button class="prime-never-btn" data-prime-never>Больше не показывать</button>
          <button class="btn ghost" data-prime-close>Позже</button>
        </div>`
      : `<div class="prime-modal-foot">
          <span class="prime-modal-hint">Статус, косметика и бонусы Prime / Prime Elite. Рейтинг и топы считаются по общим правилам.</span>
          <span class="prime-modal-foot-btns">
            <button class="btn ghost" data-prime-close>Закрыть</button>
            <button class="btn primary" data-prime-profile>Открыть профиль</button>
          </span>
        </div>`;
    box.innerHTML = `${head('СТАТУС · CS2 CASE TYCOON', 'PRIME <em>и</em> PRIME ELITE',
      'Бейдж, эксклюзивная косметика и расширенные бонусы — один раз и навсегда.')}
      ${tier === 0 ? `<div class="prime-modal-badges">${primeBadgeHtml(1)}${primeBadgeHtml(2)}</div>` : ''}
      ${body}
      ${foot}`;
  }

  box.querySelectorAll('[data-prime-buy]').forEach(b => b.onclick = () => {
    primeUI.pending = Number(b.dataset.primeBuy) === 2 ? 2 : 1;
    try { Audio2.click(); } catch (e) {}
    renderPrimeModal();
  });
  box.querySelectorAll('[data-prime-cancel]').forEach(b => b.onclick = () => {
    primeUI.pending = 0;
    try { Audio2.click(); } catch (e) {}
    renderPrimeModal();
  });
  box.querySelectorAll('[data-prime-confirm]').forEach(b => b.onclick = () => {
    const t = Number(b.dataset.primeConfirm) === 2 ? 2 : 1;
    const A = ACH();
    const ok = !!(A && A.buyPrime(t));
    primeUI.pending = 0;
    if (ok) {
      primeOfferState().never = true;
      saveGame();
      refreshPrimeUi();
    }
    renderPrimeModal();
  });
  box.querySelectorAll('[data-prime-close]').forEach(b => b.onclick = () => {
    primeUI.pending = 0;
    closeOverlay('ov-prime');
  });
  box.querySelectorAll('[data-prime-never]').forEach(b => b.onclick = () => {
    primeUI.pending = 0;
    primeOfferDismiss();
  });
  box.querySelectorAll('[data-prime-profile]').forEach(b => b.onclick = () => {
    primeUI.pending = 0;
    closeOverlay('ov-prime');
    go('profile');
  });
}

function refreshPrimeUi() {
  try { renderProfile(); } catch (e) {}
  try { updateHeaderStats(); } catch (e) {}
  try { updateNavBadges(); } catch (e) {}
  try { if (typeof PAGE_RENDERERS !== 'undefined' && PAGE_RENDERERS[currentPage]) PAGE_RENDERERS[currentPage](); } catch (e) {}
}

function openPrimeShop() {
  primeUI.pending = 0;
  primeUI.mode = 'shop';
  renderPrimeModal();
  openOverlay('ov-prime');
  try { Audio2.click(); } catch (e) {}
}

/* показать промо-окно Prime (не больше 3 раз за игру; «больше не показывать» отключает навсегда) */
function showPrimeOffer() {
  if (!primeOfferCan()) return false;
  if (isBlocked()) return false;
  if (typeof gameTour !== 'undefined' && gameTour.on) return false;
  if (document.querySelector('.overlay:not(.hidden)')) return false;
  if (document.querySelector('#block-screen:not(.hidden)')) return false;
  const o = primeOfferState();
  if (o.last && Date.now() - o.last < 60000) return false;
  primeUI.pending = 0;
  primeUI.mode = 'promo';
  renderPrimeModal();
  openOverlay('ov-prime');
  primeOfferMarkShown();
  try { Audio2.chime(); } catch (e) {}
  return true;
}

/* авто-показ при запуске: ждём, пока закроются ежедневный кейс и обучение */
function maybeStartPrimeOffer() {
  if (!primeOfferCan()) return;
  if (isBlocked()) return;
  if (document.querySelector('#block-screen:not(.hidden)')) return;
  const tourEl = (typeof gameTour !== 'undefined');
  const tourPending = tourEl && !gameTourSeen() && !gameTour.on;
  const busy = (tourEl && gameTour.on) || tourPending || document.querySelector('.overlay:not(.hidden)');
  if (busy) {
    if (++primeOfferAutoTries <= 60) setTimeout(maybeStartPrimeOffer, 1500);
    return;
  }
  showPrimeOffer();
}

/* внутри игры: предложить статус, когда баланс впервые позволяет купить Prime / Elite */
function primeOfferMoneyTick() {
  if (!primeOfferCan()) return false;
  const o = primeOfferState();
  const m = G.state.money || 0;
  if (!o.afford && m >= PRIME_PRICE[1]) return showPrimeOffer();
  if (!o.rich && m >= PRIME_PRICE[2]) return showPrimeOffer();
  return false;
}

function paintPrimeEntryPoints() {
  const tier = primeTier();
  const topBtn = document.querySelector('#top-prime');
  if (topBtn) {
    topBtn.classList.toggle('on', tier >= 1);
    topBtn.classList.toggle('elite', tier >= 2);
    const tx = topBtn.querySelector('#top-prime-txt');
    if (tx) tx.textContent = tier >= 2 ? 'ELITE' : 'PRIME';
    topBtn.title = tier >= 2 ? 'Prime Elite активен — подробнее'
      : tier === 1 ? `Prime активен — доплата до Prime Elite ${fmtMoney(primeCostFor(2))}`
      : `Статус Prime и Prime Elite — купить от ${fmtMoney(PRIME_PRICE[1])}`;
  }
  const sb = document.querySelector('#side-prime');
  if (sb) {
    sb.classList.toggle('on', tier >= 1);
    sb.classList.toggle('elite', tier >= 2);
    const t = document.querySelector('#side-prime-title');
    const sub = document.querySelector('#side-prime-sub');
    if (t) t.textContent = tier >= 2 ? 'PRIME ELITE' : tier === 1 ? 'PRIME активен' : 'PRIME / PRIME ELITE';
    if (sub) sub.textContent = tier >= 2 ? 'Статус активен навсегда'
      : tier === 1 ? `Доплатить до Elite · ${fmtMoney(primeCostFor(2))}`
      : `Купить статус · от ${fmtMoney(PRIME_PRICE[1])}`;
  }
}

const NY_ADVENT = [
  { kind: 'money', value: 10000 },                                            // 1
  { kind: 'key', value: 1, case: 'crate-4009' },                              // 2
  { kind: 'sticker', stickerId: 'stk-6602', value: 1 },                       // 3
  { kind: 'case', case: 'crate-4009' },                                       // 4
  { kind: 'money', value: 15000 },                                            // 5
  { kind: 'misc', miscId: 'chm-3' },                                          // 6
  nyPack('skin-2ee351c33f47', [['skin-2a4119de0db9', 'FT']], 718,
    'P90 | Glacier Mesh + Glock-18 | Winterized + 718 ₽', '2 скина + 718 ₽'), // 7
  { kind: 'key', value: 1, case: 'crate-4009' },                              // 8
  { kind: 'case', case: 'crate-4288' },                                       // 9
  { kind: 'money', value: 25000 },                                            // 10
  { kind: 'sticker', stickerId: 'stk-5948', value: 1 },                       // 11
  { kind: 'misc', miscId: 'ptc-4559' },                                       // 12
  { kind: 'container', containerId: 'cap-4890' },                             // 13
  nyPack('skin-f10cd3871578', [['skin-e027a11f0d46', 'FT']], 2306,
    'AK-47 | Ice Coaled + AK-47 | Wintergreen + 2 306 ₽', '2 AK + 2 306 ₽'),  // 14
  { kind: 'money', value: 30000 },                                            // 15
  { kind: 'key', value: 2, case: 'crate-4009' },                              // 16
  { kind: 'case', case: 'crate-ny2027' },                                     // 17 — Кейс «Новогодний рейд»
  { kind: 'sticker', stickerId: 'stk-2987', value: 1 },                       // 18
  { kind: 'misc', miscId: 'chm-52' },                                         // 19
  nyPack('skin-385ca2cb6f3c', [], 2421,
    'M249 | Blizzard Marbleized + 2 421 ₽', 'Blizzard + 2 421 ₽'),            // 20
  { kind: 'money', value: 40000 },                                            // 21
  { kind: 'case', case: 'crate-4018' },                                       // 22
  { kind: 'container', containerId: 'crate-4006' },                           // 23
  { kind: 'sticker', stickerId: 'stk-4727', value: 1 },                       // 24
  { kind: 'music', musicId: NY_MUSIC_ID },                                    // 25
  nyPack('skin-c747da872a60', [['skin-a5be0877a3d7', 'FT']], 220,
    'Sport Gloves | Frosty + AWP | Ice Coaled + 220 ₽', 'Frosty + AWP + 220 ₽'), // 26
  { kind: 'key', value: 3, case: 'crate-4009' },                              // 27
  { kind: 'case', case: 'crate-4003' },                                       // 28
  { kind: 'misc', miscId: 'pin-6125' },                                       // 29
  nyPack('skin-20f06d331186', [['skin-a5be0877a3d7', 'FT'], ['skin-f10cd3871578', 'FT'], ['skin-e027a11f0d46', 'FT'], ['skin-1322679348a3', 'FT']], 7517,
    'Tec-9 | Whiteout + AWP | Ice Coaled + AK-47 | Ice Coaled + AK-47 | Wintergreen + XM1014 | Frost Borre + 7 517 ₽', '5 скинов + 7 517 ₽'), // 30
  nyPack('skin-47bca40182d8', [['skin-2be72384c68f', 'FT'], ['skin-a5be0877a3d7', 'FT'], ['skin-1322679348a3', 'FT']], 11947,
    'USP-S | Whiteout + P250 | Whiteout + AWP | Ice Coaled + XM1014 | Frost Borre + 11 947 ₽', 'Гран-при · 4 скина + 11 947 ₽'), // 31
];

/* подарок в БП в новогодний сезон: 8 особых уровней меняем на зимние наборы
   той же стоимости, что и обычная награда (скины + доплата деньгами) */
const NY_BP_SKINS = {
  20: nyPack('skin-385ca2cb6f3c', [], 2421,
    'M249 | Blizzard Marbleized + 2 421 ₽', 'Blizzard + 2 421 ₽'),
  53: nyPack('skin-ab6ea82592f3', [], 1864,
    'Galil AR | Winter Forest + 1 864 ₽', 'Winter Forest + 1 864 ₽'),
  90: nyPack('skin-47bca40182d8', [], 7622,
    'USP-S | Whiteout + 7 622 ₽', 'Whiteout + 7 622 ₽'),
  100: nyPack('skin-c747da872a60', [], 0,
    'Sport Gloves | Frosty', 'Sport Gloves Frosty'),
  113: nyPack('skin-2be72384c68f', [['skin-1322679348a3', 'FT']], 11629,
    'P250 | Whiteout + XM1014 | Frost Borre + 11 629 ₽', '2 скина + 11 629 ₽'),
  121: nyPack('skin-2ee351c33f47', [], 372,
    'P90 | Glacier Mesh + 372 ₽', 'Glacier Mesh + 372 ₽'),
  125: nyPack('skin-a5be0877a3d7', [['skin-2a4119de0db9', 'FT']], 1874,
    'AWP | Ice Coaled + Glock-18 | Winterized + 1 874 ₽', '2 скина + 1 874 ₽'),
  139: nyPack('skin-8534b0492969', [], 20360,
    'MP7 | Whiteout + 20 360 ₽', 'Whiteout + 20 360 ₽'),
};

/* кейс «Новогодний рейд» в БП: в новогодний сезон один из особых уровней
   Gold-трека отдаёт этот кейс (ключ не нужен) */
const NY_BP_CASES = {
  121: { kind: 'case', case: 'crate-ny2027', label: 'Кейс «Новогодний рейд»' },
};

/* секретная галерея «Тайное»: новогодние работы игроков из интернета.
   Свои работы: положи картинку в assets/img/secret/ и добавь запись сюда
   (mine: true — пометка «работа автора игры»). */
const NY_SECRET_ART = [
  {
    img: 'secret/ny-art-1.jpg', title: 'HAPPY NEW YEAR | Showcase', author: 'SFL ®',
    kind: 'Карта CS2 для витрины скинов', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3631784239',
    note: 'Новогодняя карта-витрина: можно выставить любимые скины и стикеры на фоне салюта.',
  },
  {
    img: 'secret/ny-art-2.jpg', title: 'de_dust2_christmas', author: 'Slimi.lt',
    kind: 'Зимняя карта CS2', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3620630831',
    note: 'Классическая Dust II в снегу, с ёлками, гирляндами и праздничной атмосферой.',
  },
  {
    img: 'secret/ny-art-3.jpg', title: 'de_mirage_christmas', author: 'Slimi.lt',
    kind: 'Зимняя карта CS2', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3620635379',
    note: 'Mirage в новогоднем оформлении: снежные крыши, огни и зимнее настроение.',
  },
  {
    img: 'secret/ny-art-4.jpg', title: 'Nuke Christmas | DIMASERVER', author: 'Lion Doge',
    kind: 'Зимняя карта CS2', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3856526934',
    note: 'Nuke, украшенная к празднику: гирлянды, подарки и новогодний декор.',
  },
  {
    img: 'secret/ny-art-5.jpg', title: 'Lake Christmas', author: 'Washed and co.',
    kind: 'Зимняя карта CS2', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3376496698',
    note: 'Заснеженное озеро и праздничная деревня для новогодних матчей.',
  },
  {
    img: 'secret/ny-art-6.jpg', title: 'Kawaii Christmas CT (Paper)', author: 'Taxipfahrer',
    kind: 'Стикер сообщества', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3363400785',
    note: 'Милый спецназовец в колпаке Санты — работа для зимней коллекции стикеров.',
  },
  {
    img: 'secret/ny-art-7.jpg', title: 'Christmas Stickers', author: 'ReDeaM',
    kind: 'Коллекция стикеров', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=3364549669',
    note: 'Подборка рождественских стикеров от художников сообщества.',
  },
  {
    img: 'secret/ny-art-8.jpg', title: 'Merry Christmas (меню)', author: 'MXNSTRIX',
    kind: 'Новогоднее меню CS2', link: 'https://steamcommunity.com/sharedfiles/filedetails/?id=2682877173',
    note: 'Праздничная новогодняя заставка для главного меню игры.',
  },
];

/* ---------- профиль и шапка ---------- */
const ACH = () => window.GameAch;

/* склонение: 1 кейс / 2 кейса / 5 кейсов */
function plural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
const capsulesWord = n => plural(n, 'капсула', 'капсулы', 'капсул');
const stickersWord = n => plural(n, 'наклейка', 'наклейки', 'наклеек');

/* эмодзи → SVG-иконка (все иконки в интерфейсе — картинки, не смайлики) */
const ICO = (e, cls) => (window.GameIcons ? window.GameIcons.of(e, cls) : (e || ''));
const ISVG = (k, cls) => (window.GameIcons ? window.GameIcons.svg(k, cls) : '');
/* аватар: готовая разметка — оставляем, фото агента — показываем картинкой, иначе SVG-иконка */
const avaIcon = av => {
  if (!av) return '';
  if (av.img) return `<img src="assets/img/${av.img}" alt="" decoding="async">`;
  const s = av.icon || '';
  return s.charAt(0) === '<' ? s : ICO(s);
};
/* значок звания: настоящая картинка ранга CS2, размер — классом */
const rankGlyph = (rk, cls) => {
  if (!rk) return '';
  if (rk.img) {
    return `<span class="rk ${cls || ''}" style="--c:${rk.color}"><img src="assets/img/ranks/${rk.img}" alt="" loading="lazy" decoding="async"></span>`;
  }
  if (!rk.iconSvg) return '';
  return `<span class="rk ${cls || ''}" style="--c:${rk.color}">${rk.iconSvg}</span>`;
};

function renderProfile() {
  const s = G.state;
  const need = xpNeed(s.level);
  const fill = $('#xp-fill'), txt = $('#xp-text'), lvl = $('#lvl-num');
  if (fill) fill.style.width = clamp((s.xp / need) * 100, 0, 100) + '%';
  if (txt) txt.textContent = `${fmt(s.xp)} / ${fmt(need)} XP`;
  if (lvl) lvl.textContent = s.level;

  const p = s.profile || {};
  const nm = document.querySelector('#side-name');
  if (nm) {
    const rk = ACH() && ACH().rankOf(p.title);
    const tier = primeTier();
    nm.innerHTML = `<span class="${primeNameCls(tier)}">${(p.name || 'Игрок').replace(/[<>&]/g, '')}</span>${primeBadgeHtml(tier)}${rk ? `<span class="side-rank" style="--c:${rk.color}" title="${rk.name}">${rankGlyph(rk, 'xs')} ${rk.name}</span>` : ''}`;
  }
  const av = document.querySelector('#side-ava');
  const A = ACH();
  if (av && A) {
    const custom = A.customAv();
    if (custom) {
      av.innerHTML = `<img src="${custom}" alt="">`;
    } else {
      const raw = A.avaOf(p.av);
      /* если выбран агент, которого нет в коллекции — показываем нейтральную иконку */
      const a = (A.avaOwned && !A.avaOwned(raw)) ? { bg: 'linear-gradient(140deg,#2a3342,#141a23)', icon: ISVG('agent') } : raw;
      av.innerHTML = avaIcon(a);
      av.style.background = a.bg;
    }
    av.style.color = '#fff';
    av.style.fontSize = '21px';
    av.style.padding = '0';
    av.style.overflow = 'hidden';
    const f = A.frameOf(p.frame);
    av.style.boxShadow = f.css || '0 6px 18px rgba(255,150,20,.25)';
  }
  const sp = document.querySelector('#side-prof');
  if (sp && A) {
    const w = A.wallOf(p.wall);
    sp.style.background = A.wallCss(w);
    sp.style.backgroundSize = 'cover';
    sp.style.backgroundPosition = 'center';
  }

  /* два звания в шапке меню: за уровень и за открытия */
  const rb = document.querySelector('#side-rank-badge');
  if (rb && A) {
    const opened = openedTotal(s);
    const lvl = s.level || 1;

    const paintRow = (suffix, rank, next, valNow, valNeed, label, unitWord) => {
      const ic = document.querySelector('#srb-ic-' + suffix);
      const nm2 = document.querySelector('#srb-name-' + suffix);
      const pr = document.querySelector('#srb-prog-' + suffix);
      if (!ic || !nm2 || !pr) return;
      ic.innerHTML = rank ? rankGlyph(rank, 'xs') : ISVG('lock');
      nm2.textContent = rank ? rank.name : 'Ещё нет';
      ic.parentElement.classList.toggle('got', !!rank);
      if (next) {
        const left = Math.max(0, valNeed - valNow);
        pr.textContent = `до след. +${left} ${unitWord}`;
      } else {
        pr.textContent = 'максимум';
      }
    };

    const lvlRank = A.rankByLevel(s);
    const lvlNext = A.nextByLevel(s);
    paintRow('lvl', lvlRank, lvlNext, lvl, lvlNext ? lvlNext.lvl : lvl, 'Уровень', 'ур.');

    const openRank = A.rankByOpens(s);
    const openNext = A.nextByOpens(s);
    paintRow('open', openRank, openNext, opened, openNext ? openNext.opens : opened, 'Открытия', 'откр.');

    const worn = A.rankOf(p.title);
    rb.classList.toggle('on', !!(lvlRank || openRank));
    rb.style.setProperty('--c', (worn || lvlRank || openRank || { color: '#8a94a8' }).color);
    rb.title = worn ? `Надето: ${worn.name}` : 'Звание по уровню и по открытиям';
  }
  try { paintPrimeEntryPoints(); } catch (e) {}
}

function updateHeaderStats() {
  const v = document.querySelector('#inv-value');
  if (v) v.textContent = fmt(invValue());
  try { paintPrimeEntryPoints(); } catch (e) {}
}

function updateNavBadges() {
  const inv = document.querySelector('#nav-inv');
  if (inv) inv.textContent = invCount() || '';
  const stk = document.querySelector('#nav-stk');
  if (stk) stk.textContent = stickerInvCount() || '';
  const t = document.querySelector('#nav-tasks');
  if (t) {
    const ready = G.state.tasks.filter(x => !x.claimed && x.prog >= x.target).length;
    t.textContent = ready || '';
  }
  const a = document.querySelector('#nav-ach');
  const A = ACH();
  if (a && A) {
    const n = A.doneCount();
    a.textContent = n ? `${n}/${A.total}` : '';
  }
  const bp = document.querySelector('#nav-bp');
  if (bp && G.state.bp) {
    const n = bpClaimable();
    bp.textContent = n || '';
  }
  const k = document.querySelector('#nav-keys');
  if (k) {
    const n = Object.values(G.state.keyStock || {}).reduce((a, b) => a + b, 0);
    k.textContent = n || '';
  }
  const tr = document.querySelector('#nav-trades');
  if (tr) {
    let n = 0;
    try { n = tradeDerive().list.filter(o => o.isB && o.status === 'pending').length; } catch (e) {}
    tr.textContent = n || '';
  }
  /* новогодний адвент: бейджи доступных подарков */
  const advN = (typeof isNY === 'function' && isNY()) ? nyAdventClaimable() : 0;
  [['#nav-advent', advN ? String(advN) : ''], ['#top-ny-badge', advN ? String(advN) : ''], ['#ny-side-badge', advN ? '×' + advN : '']].forEach(([sel, val]) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = val;
  });
  updateNotifBadge();
}

/* ---------- навигация ---------- */
let currentPage = 'home';

function go(page) {
  if (!TITLES[page]) page = 'home';
  /* ушёл с админки — панель снова под паролем; авто-проверку кода пройдём заново */
  if (page !== 'admin') {
    if (page !== currentPage) { try { consumeDevOnce(); } catch (e) {} }
    if (adminTour.on) adminTourClose(false);
    adminUnlocked = false;
    adminCodeState.autoKey = '';
    adminCodeState.autoBusy = false;
  }
  currentPage = page;
  if (page !== 'battlepass') bpUI.vis = false;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('on', n.dataset.p === page));
  // активный пункт всегда раскрывает свою группу
  document.querySelectorAll('.nav-group').forEach(g => {
    const head = g.querySelector('.nav-group-head');
    const active = g.querySelector('.nav-item.on');
    g.classList.toggle('has-active', !!active);
    if (active) {
      g.classList.add('opened');
      try { localStorage.setItem('navg_' + g.dataset.g, '1'); } catch (e) {}
    }
  });
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + page));
  const [t, sub] = TITLES[page];
  const pt = document.querySelector('#ptitle'), ps = document.querySelector('#psub');
  if (pt) pt.textContent = t;
  if (ps) ps.textContent = sub;
  const content = document.querySelector('#content');
  if (content) content.scrollTop = 0;

  const render = PAGE_RENDERERS[page];
  if (render) render();
  updateHeaderStats();
  updateNavBadges();
}

/* ---------- хелперы отрисовки ---------- */
function rarityOf(key) { return G.data.rarity[key] || G.data.rarity.milspec; }
const RAR_LIST = ['contraband', 'extraordinary', 'covert', 'classified', 'restricted', 'milspec', 'industrial', 'consumer'];
function wearOf(code) { return G.data.wear.find(w => w.code === code) || G.data.wear[2]; }
function itemImg(it) { return 'assets/img/' + it.img; }
function rarityBadge(r) {
  const rr = rarityOf(r);
  return `<span class="pill" style="color:${rr.color};border-color:${rr.color}55;background:${rr.color}14"><i style="width:6px;height:6px;border-radius:50%;background:${rr.color};box-shadow:0 0 6px ${rr.color}"></i>${rr.ru}</span>`;
}
function catName(c) { return c === 'knife' ? 'Нож' : c === 'gloves' ? 'Перчатки' : 'Оружие'; }
/* строка для поиска: и русское, и оригинальное название */
function nameHay(it) {
  const en = it._en ? (it._en.n + ' ' + it._en.w + ' ' + it._en.s) : '';
  return (it.n + ' ' + it.w + ' ' + (it.s || '') + ' ' + en).toLowerCase();
}
/* зимние эксклюзивные скины из кейса «Новогодний рейд» (ny): их нельзя
   выдавать через админку и использовать в апгрейде и контрактах.
   Сам кейс crate-ny2027 остаётся доступным как кейс. */
function isWinterExclusive(it) {
  return !!(it && (it.ny || /^skin-ny2027-/.test(String(it.id || ''))));
}

const priceOfEx = (it, w, st, ph, pat, flt) => GameMarket.priceOf(it, w, st, ph, pat, flt);
const sellPriceEx = (it, w, st, ph, pat, flt) => GameMarket.marketSellPrice(it.id, w, st, ph, pat, flt);
const buyPriceEx = (it, w, st, ph, pat, flt) => GameMarket.marketBuyPrice(it.id, w, st, ph, pat, flt);
/* сколько единиц покупки по равной цене unit помечаются ограниченными,
   если оплата прошла частично ограниченными рублями (boundUsed) */
const boundUnits = (n, unit, boundUsed) => Math.min(n, Math.ceil(Math.max(0, boundUsed || 0) / Math.max(1, unit || 1)));

/* паттерн/float: компактные подписи для карточек и модалок */
function patBadge(it, wear, flt, pat, phase) {
  return window.GamePatterns ? window.GamePatterns.badge(it, wear, flt, pat, phase) : '';
}
function patText(it, wear, flt, pat, phase) {
  return window.GamePatterns ? window.GamePatterns.clearText(it, wear, flt, pat, phase) : '';
}
function itemPatLine(it, e) {
  return patBadge(it, e.wear, e.flt, e.pat, e.phase);
}

/* копирование ID / текста в буфер (работает и в WebView2, и в браузере) */
function copyToClipboard(txt, okMsg) {
  const done = () => toast(okMsg || 'Скопировано', String(txt).slice(0, 40), 'good');
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove(); done();
    } catch (e) { toast('Не удалось скопировать', String(txt), 'bad'); }
  };
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(fallback);
    } else fallback();
  } catch (e) { fallback(); }
}
function copyPlayerId() { copyToClipboard(G.state.playerId || '', 'ID скопирован'); }

/* =========================================================
   УВЕДОМЛЕНИЯ И ПРОМОКОДЫ
   ========================================================= */
const NOTIF_BELL = '<svg viewBox="0 0 24 24"><path d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22zm7-6v-5a7 7 0 0 0-5.2-6.8V3.5a1.8 1.8 0 0 0-3.6 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>';

function notifList() {
  if (!Array.isArray(G.state.notifications)) G.state.notifications = [];
  return G.state.notifications;
}
function unreadNotifs() {
  return notifList().filter(n => n && !n.read).length;
}
function updateNotifBadge() {
  const n = unreadNotifs();
  const txt = n ? String(n > 99 ? '99+' : n) : '';
  document.querySelectorAll('#notif-badge, #nav-notif').forEach(el => { el.textContent = txt; });
  const btn = document.querySelector('.top-quick.top-notif');
  if (btn) btn.classList.toggle('has-unread', n > 0);
}
function notifTime(ts) {
  const d = new Date(Number(ts) || 0);
  if (!ts || !isFinite(d.getTime())) return '';
  const now = new Date();
  const p = n => String(n).padStart(2, '0');
  const hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
  if (d.toDateString() === now.toDateString()) return hm;
  const y = new Date(now.getTime() - 86400000);
  if (d.toDateString() === y.toDateString()) return 'вчера ' + hm;
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${hm}`;
}
function addNotification(entry) {
  const list = notifList();
  const e = entry || {};
  const id = e.id ? String(e.id) : ('n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7));
  if (list.some(x => x && x.id === id)) return false;
  list.unshift({
    id,
    kind: e.kind === 'promo' ? 'promo' : 'info',
    code: String(e.code || ''),
    title: String(e.title || 'Уведомление').slice(0, 140),
    sub: String(e.sub || '').slice(0, 260),
    at: Number(e.at) || Date.now(),
    read: !!e.read,
    personal: !!e.personal,
    activated: !!e.activated,
  });
  if (list.length > 100) list.length = 100;
  saveGame();
  updateNotifBadge();
  return true;
}
function markNotifsRead() {
  let changed = false;
  notifList().forEach(x => { if (x && !x.read) { x.read = true; changed = true; } });
  if (changed) { saveGame(); updateNotifBadge(); }
}

/* краткое описание награды промокода (общее для игрока и админки) */
function promoRewardSummary(reward) {
  const r = reward || {};
  const out = [];
  const qtyOf = v => Math.max(1, Math.min(999, Math.round(Number(v) || 1)));
  const money = Math.round(Number(r.money) || 0);
  if (money > 0) out.push(fmtMoney(money));
  if (r.bp) out.push('Gold Pass — батл-пасс');
  if (r.item && r.item.id) {
    const it = G.items.get(String(r.item.id));
    if (it) {
      const w = wearOf(r.item.wear || 'FT');
      const q = qtyOf(r.item.qty);
      out.push(`${it.n}${r.item.st ? ' (StatTrak™)' : ''}${w && w.short ? ' · ' + w.short : ''}${q > 1 ? ' ×' + q : ''}`);
    }
  }
  if (Number(r.stickers) > 0) {
    const q = qtyOf(r.stickers);
    out.push(q + ' ' + plural(q, 'случайная наклейка', 'случайные наклейки', 'случайных наклеек'));
  }
  if (r.case && r.case.id) {
    const c = G.cases.get(String(r.case.id));
    if (c) {
      const q = qtyOf(r.case.qty);
      out.push((c.nru || c.n || c.id) + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.key && r.key.id) {
    const c = G.cases.get(String(r.key.id));
    if (c) {
      const q = qtyOf(r.key.qty);
      out.push((c.keyName || ('Ключ к кейсу «' + (c.nru || c.n || c.id) + '»')) + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.container && r.container.id) {
    let c = null;
    try { c = containerById(String(r.container.id)); } catch (e) { c = null; }
    if (c) {
      const q = qtyOf(r.container.qty);
      out.push('Контейнер «' + (c.n || c.id) + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.agent && r.agent.id) {
    const a = G.agentMap.get(String(r.agent.id));
    if (a) {
      const q = qtyOf(r.agent.qty);
      out.push('Агент «' + a.n + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.music && r.music.id) {
    const m = G.musicMap.get(String(r.music.id));
    if (m) {
      const q = qtyOf(r.music.qty);
      out.push('Музыка «' + m.n + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  return out;
}

/* начислить награду промокода игроку; возвращает список выданного */
function applyPromoReward(reward) {
  const s = G.state;
  const r = reward || {};
  const out = [];
  const qtyOf = v => Math.max(1, Math.min(999, Math.round(Number(v) || 1)));
  const money = Math.round(Number(r.money) || 0);
  if (money > 0) {
    addMoney(money, true);   // награда промокода от админа — ограниченные средства
    out.push(fmtMoney(money));
  }
  if (r.bp) {
    if (!s.bp || typeof s.bp !== 'object') s.bp = { claimed: {}, premium: false };
    if (!s.bp.claimed || typeof s.bp.claimed !== 'object') s.bp.claimed = {};
    s.bp.premium = true;
    s.bp.premiumBound = true;   // Gold Pass от админа — награды ограниченные
    out.push('Gold Pass — батл-пасс');
  }
  if (r.item && r.item.id) {
    const it = G.items.get(String(r.item.id));
    if (it) {
      const q = qtyOf(r.item.qty);
      const wear = /^(FN|MW|FT|WW|BS)$/.test(String(r.item.wear || '')) ? String(r.item.wear) : 'FT';
      for (let i = 0; i < q; i++) addItem(it.id, wear, !!r.item.st, null, null, null, true);
      out.push(`${it.n}${r.item.st ? ' (StatTrak™)' : ''}${wear ? ' · ' + wear : ''}${q > 1 ? ' ×' + q : ''}`);
    }
  }
  if (Number(r.stickers) > 0) {
    const q = qtyOf(r.stickers);
    const pool = (G.stickers || []).filter(st => st && st.id);
    for (let i = 0; i < q; i++) {
      const st = pool[(Math.random() * pool.length) | 0];
      if (st) addSticker(st.id, 1, true);
    }
    if (pool.length) out.push(q + ' ' + plural(q, 'случайная наклейка', 'случайные наклейки', 'случайных наклеек'));
  }
  if (r.case && r.case.id) {
    const c = G.cases.get(String(r.case.id));
    if (c) {
      const q = qtyOf(r.case.qty);
      addStock('cases', c.id, q, true);
      out.push((c.nru || c.n || c.id) + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.key && r.key.id) {
    const c = G.cases.get(String(r.key.id));
    if (c) {
      const q = qtyOf(r.key.qty);
      addStock('keys', c.id, q, true);
      out.push((c.keyName || ('Ключ к кейсу «' + (c.nru || c.n || c.id) + '»')) + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.container && r.container.id) {
    let c = null;
    try { c = containerById(String(r.container.id)); } catch (e) { c = null; }
    if (c) {
      const q = qtyOf(r.container.qty);
      addStock('capsules', c.id, q, true);
      out.push('Контейнер «' + (c.n || c.id) + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.agent && r.agent.id) {
    const a = G.agentMap.get(String(r.agent.id));
    if (a) {
      const q = qtyOf(r.agent.qty);
      addStock('agents', a.id, q, true);
      out.push('Агент «' + a.n + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  if (r.music && r.music.id) {
    const m = G.musicMap.get(String(r.music.id));
    if (m) {
      const q = qtyOf(r.music.qty);
      addStock('music', m.id, q, true);
      out.push('Музыка «' + m.n + '»' + (q > 1 ? ' ×' + q : ''));
    }
  }
  saveGame();
  try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  try { updateHeaderStats(); updateNavBadges(); renderProfile(); } catch (e) {}
  try { const O = window.GameOnline; if (O && O.publishSnapshot) O.publishSnapshot(false); } catch (e) {}
  return out;
}

let promoActivating = {};
async function activatePromoCode(rawCode, source) {
  const O = window.GameOnline;
  const norm = O && O.normCode ? O.normCode(rawCode) : '';
  if (!norm) {
    toast('Неверный код', 'Код должен быть из 12 символов (A–Z, 0–9)', 'bad');
    return { ok: false, msg: 'Код должен быть из 12 символов (A–Z, 0–9)' };
  }
  const s = G.state;
  if (s.usedPromos && s.usedPromos[norm]) {
    toast('Код уже активирован', norm, 'info');
    return { ok: false, msg: 'Этот код уже активирован' };
  }
  if (promoActivating[norm]) return { ok: false, msg: 'Код уже активируется, подожди…' };
  if (!O || !O.redeemPromo) {
    toast('Промокоды недоступны', 'Нет модуля Nostr', 'bad');
    return { ok: false, msg: 'Промокоды недоступны' };
  }
  promoActivating[norm] = true;
  let res;
  try { res = await O.redeemPromo(norm); } catch (e) { res = { ok: false, msg: String(e && e.message || e) }; }
  delete promoActivating[norm];
  if (!res || !res.ok) {
    toast('Промокод не активирован', (res && res.msg) || 'Попробуй позже', 'bad');
    return res || { ok: false, msg: 'Ошибка' };
  }
  s.usedPromos = s.usedPromos || {};
  const usedAt = res.at || Date.now();
  s.usedPromos[norm] = usedAt;
  const parts = applyPromoReward(res.promo && res.promo.reward);
  s.promoLog = s.promoLog || {};
  s.promoLog[norm] = { at: usedAt, parts: parts.slice(), source: source || 'input' };
  notifList().forEach(n => {
    if (n && n.code === norm) { n.read = true; n.activated = true; }
  });
  saveGame();
  updateNotifBadge();
  if (currentPage === 'notif') renderNotifications();
  else if (currentPage === 'promos') renderPromos();
  if (currentPage === 'battlepass') { try { renderBattlepass(); } catch (e) {} }
  try { Audio2.chime(); } catch (e) {}
  toast('Промокод активирован!', parts.length ? parts.join(' · ') : 'Награда получена', 'good');
  return { ok: true, promo: res.promo, parts };
}

/* добавить уведомление о промокоде, если он адресован этому игроку (или общий с notify) */
function notifyPromo(p, silent) {
  if (!p || !p.code || p.revoked) return false;
  const s = G.state;
  s.promosSeen = s.promosSeen || {};
  if (s.promosSeen[p.code]) return false;
  const recipients = (p.toList && p.toList.length) ? p.toList : (p.to ? [p.to] : []);
  const mine = recipients.includes(s.playerId);
  if (!mine && (recipients.length || !p.notify)) return false;
  if (s.usedPromos && s.usedPromos[p.code]) return false;
  s.promosSeen[p.code] = Date.now();
  const parts = promoRewardSummary(p.reward);
  const sub = (p.note ? p.note + ' · ' : '') + (parts.join(' · ') || 'Награда');
  const added = addNotification({
    id: 'promo:' + p.code,
    kind: 'promo',
    code: p.code,
    title: (mine ? 'Тебе подарок: промокод ' : 'Промокод ') + p.code,
    sub,
    at: Date.now(),
    personal: mine,
  });
  if (added && !silent) {
    saveGame();
    try { Audio2.chime(); toast('Новое уведомление', 'Промокод ' + p.code + ' ждёт в разделе «Уведомления»', 'gold'); } catch (e) {}
  }
  return added;
}

/* проверка промокодов для этого игрока (личные и общие с уведомлением) */
let promoSyncBusy = false, promoLastTry = 0;
async function syncPromos(force) {
  const O = window.GameOnline;
  if (!O || !O.fetchMyPromos) return 0;
  if (promoSyncBusy) return 0;
  if (!force && Date.now() - promoLastTry < 15000) return 0;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
  promoSyncBusy = true; promoLastTry = Date.now();
  let res = null;
  try { res = await O.fetchMyPromos(); } catch (e) { res = null; }
  promoSyncBusy = false;
  if (!res || !res.ok) return 0;
  let added = 0;
  for (const p of res.promos || []) {
    if (notifyPromo(p, true)) added++;
  }
  if (added) {
    saveGame();
    updateNotifBadge();
    if (currentPage === 'notif') renderNotifications();
    else if (currentPage === 'promos') renderPromos();
    try {
      if (added === 1) toast('Новое уведомление', 'Промокод ждёт в разделе «Уведомления»', 'gold');
      else toast('Новые уведомления', added + ' промокодов ждут в «Уведомлениях»', 'gold');
      Audio2.chime();
    } catch (e) {}
  }
  return added;
}

/* общие карточки и кнопки промокодов: используются и в «Уведомлениях», и во вкладке «Промокоды» */
function promoActivateCardHtml(prefix, desc) {
  const p = prefix === 'promos' ? 'promos' : 'notif';
  return `<div class="set-card notif-code-card">
    <h3>${ISVG('gift')}Активировать промокод</h3>
    <p class="muted adm-mini" style="margin-bottom:10px">${desc || 'Введи код из <b>12 символов</b> (буквы и цифры, без дефиса).'}</p>
    <div class="admin-row">
      <input class="admin-input notif-code-in" id="${p}-code" placeholder="XXXXXXXXXXXX" maxlength="12" autocomplete="off" spellcheck="false">
      <button class="btn primary" id="${p}-code-go">Активировать</button>
    </div>
    <div class="admin-lock-err" id="${p}-code-err"></div>
    <div class="notif-hint">Активация проверяется онлайн через релеи Nostr: один и тот же код нельзя использовать повторно, а персональный код привязан к твоему ID <b>${adminEsc(G.state.playerId)}</b>.</div>
  </div>`;
}

function bindPromoActivateCard(box, prefix) {
  if (!box) return;
  const p = prefix === 'promos' ? 'promos' : 'notif';
  const inp = box.querySelector('#' + p + '-code');
  const goBtn = box.querySelector('#' + p + '-code-go');
  const err = box.querySelector('#' + p + '-code-err');
  const submit = async () => {
    if (!goBtn || goBtn.disabled) return;
    const O = window.GameOnline;
    const code = O && O.normCode ? O.normCode(inp ? inp.value : '') : '';
    if (!code) { if (err) err.textContent = 'Код должен быть из 12 символов (A–Z, 0–9)'; return; }
    if (err) err.textContent = '';
    goBtn.disabled = true;
    const old = goBtn.textContent;
    goBtn.textContent = 'Проверяю…';
    const res = await activatePromoCode(code, 'input');
    if (!(res && res.ok)) {
      if (goBtn.isConnected) { goBtn.disabled = false; goBtn.textContent = old; }
      if (err && err.isConnected) err.textContent = (res && res.msg) || 'Не удалось активировать код';
    }
  };
  if (inp) {
    inp.oninput = () => {
      const v = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      inp.value = v;
      if (err) err.textContent = '';
    };
    inp.onkeydown = e => { if (e.key === 'Enter') submit(); };
  }
  if (goBtn) goBtn.onclick = submit;
}

function promoNotifHtml(n, unread) {
  const used = G.state.usedPromos || {};
  const code = String(n.code || '');
  const active = !!(used[code] || n.activated);
  return `<div class="notif-item promo ${unread ? 'unread' : ''} ${active ? 'is-done' : ''}">
    <div class="notif-ic promo">${ISVG('gift')}</div>
    <div class="notif-main">
      <div class="notif-head">
        <b class="notif-title">${adminEsc(n.title || ('Промокод ' + code))}</b>
        ${n.personal ? '<span class="notif-tag personal">лично тебе</span>' : '<span class="notif-tag">промокод</span>'}
        ${unread ? '<i class="notif-dot" title="Новое"></i>' : ''}
        <span class="notif-time">${adminEsc(notifTime(n.at))}</span>
      </div>
      <div class="notif-sub">${adminEsc(n.sub || '')}</div>
      <div class="notif-act">
        <b class="notif-code">${adminEsc(code)}</b>
        ${active
          ? `<span class="notif-done">${ISVG('check')} Активирован</span>`
          : `<button class="btn primary small" data-promo-act="${adminEsc(code)}">Активировать</button>`}
        <button class="btn ghost small" data-promo-copy="${adminEsc(code)}">Копировать код</button>
      </div>
    </div>
  </div>`;
}

function bindPromoItemButtons(box) {
  if (!box) return;
  box.querySelectorAll('[data-promo-copy]').forEach(b => b.onclick = () => copyToClipboard(b.dataset.promoCopy, 'Код скопирован'));
  box.querySelectorAll('[data-promo-act]').forEach(b => b.onclick = async () => {
    if (b.disabled) return;
    b.disabled = true;
    const old = b.textContent;
    b.textContent = 'Активирую…';
    const res = await activatePromoCode(b.dataset.promoAct, 'notif');
    if (!(res && res.ok) && b.isConnected) { b.disabled = false; b.textContent = old; }
  });
}

async function refreshPromosClick(btn, page) {
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  const old = btn.textContent;
  btn.textContent = 'Проверяю…';
  const n = await syncPromos(true);
  if (!btn.isConnected) return;
  btn.disabled = false; btn.textContent = old;
  if (currentPage === page && PAGE_RENDERERS[page]) PAGE_RENDERERS[page]();
  if (!n) toast('Новых уведомлений нет', 'Проверено только что', 'info');
}

function renderNotifications() {
  const box = document.querySelector('#p-notif');
  if (!box) return;
  const list = notifList();
  const wasUnread = new Set(list.filter(n => n && !n.read).map(n => n.id));
  const items = list.map(n => {
    if (!n) return '';
    const unread = wasUnread.has(n.id);
    if (n.kind === 'promo') return promoNotifHtml(n, unread);
    return `<div class="notif-item ${unread ? 'unread' : ''}">
      <div class="notif-ic">${NOTIF_BELL}</div>
      <div class="notif-main">
        <div class="notif-head">
          <b class="notif-title">${adminEsc(n.title || 'Уведомление')}</b>
          ${unread ? '<i class="notif-dot" title="Новое"></i>' : ''}
          <span class="notif-time">${adminEsc(notifTime(n.at))}</span>
        </div>
        <div class="notif-sub">${adminEsc(n.sub || '')}</div>
      </div>
    </div>`;
  }).join('');
  box.innerHTML = `
    <div class="notif-grid">
      ${promoActivateCardHtml('notif', 'Введи код из <b>12 символов</b> (буквы и цифры, без дефиса). Личные промокоды от администратора приходят сюда автоматически — их можно активировать кнопкой в уведомлении.')}
      <div class="notif-list-head">
        <span>${list.length ? `Уведомлений: <b>${list.length}</b>` : 'Уведомлений пока нет'}</span>
        <button class="btn ghost small" id="notif-refresh">Проверить новые</button>
      </div>
    </div>
    <div class="notif-list">
      ${items}
      ${list.length ? '' : `<div class="notif-empty"><div class="notif-empty-ic">${NOTIF_BELL}</div><b>Пока тихо</b><span>Когда администратор создаст для тебя промокод или подарит батл-пасс, уведомление появится здесь. Общий код можно ввести вручную выше.</span></div>`}
    </div>`;

  bindPromoActivateCard(box, 'notif');
  const ref = box.querySelector('#notif-refresh');
  if (ref) ref.onclick = () => refreshPromosClick(ref, 'notif');
  bindPromoItemButtons(box);
  markNotifsRead();
}

/* история ввода и получения промокодов: полученные уведомления + активированные коды */
function promoHistoryEntries() {
  const s = G.state;
  const used = s.usedPromos || {};
  const log = s.promoLog || {};
  const map = new Map();
  notifList().forEach(n => {
    if (!n || n.kind !== 'promo' || !n.code) return;
    const code = String(n.code);
    const usedAt = Number(used[code]) || 0;
    map.set(code, {
      code,
      receivedAt: Number(n.at) || 0,
      usedAt,
      activated: !!(usedAt || n.activated),
      personal: !!n.personal,
      sub: String(n.sub || ''),
      title: String(n.title || ''),
    });
  });
  Object.keys(used).forEach(code => {
    const usedAt = Number(used[code]) || 0;
    const lg = log[code] || null;
    const cur = map.get(code) || { code, receivedAt: 0, usedAt: 0, activated: true, personal: false, sub: '', title: '' };
    cur.usedAt = usedAt;
    cur.activated = true;
    if (lg && Array.isArray(lg.parts) && lg.parts.length) cur.reward = lg.parts.join(' · ');
    else if (lg && typeof lg.parts === 'string') cur.reward = lg.parts;
    if (lg && lg.source) cur.source = lg.source;
    map.set(code, cur);
  });
  return [...map.values()].map(e => {
    const received = !!e.receivedAt;
    const at = Math.max(e.usedAt || 0, e.receivedAt || 0);
    return Object.assign(e, { at, reward: e.reward || e.sub || '', received });
  }).sort((a, b) => (b.at || 0) - (a.at || 0));
}

/* вкладка «Промокоды»: только строка ввода и история ввода/получения наград */
function renderPromos() {
  const box = document.querySelector('#p-promos');
  if (!box) return;
  const entries = promoHistoryEntries();
  const historyHtml = entries.length
    ? entries.slice(0, 40).map(e => {
        const origin = e.received
          ? `<span class="notif-tag${e.personal ? ' personal' : ''}">${e.personal ? 'получен лично' : 'получен'}</span>`
          : '<span class="notif-tag">введён вручную</span>';
        const status = e.activated ? '<span class="notif-tag">активирован</span>' : '';
        const when = e.activated && e.usedAt ? e.usedAt : (e.receivedAt || e.at);
        return `<div class="notif-item promo${e.activated ? ' is-done' : ''}">
          <div class="notif-ic promo">${e.activated ? ISVG('check') : ISVG('gift')}</div>
          <div class="notif-main">
            <div class="notif-head">
              <b class="notif-title">Промокод ${adminEsc(e.code)}</b>
              ${origin}${status}
              <span class="notif-time">${adminEsc(notifTime(when))}</span>
            </div>
            ${e.reward ? `<div class="notif-sub">${adminEsc(e.reward)}</div>` : ''}
            <div class="notif-act">
              <b class="notif-code">${adminEsc(e.code)}</b>
              ${e.activated
                ? `<span class="notif-done">${ISVG('check')} Награда получена</span>`
                : `<button class="btn primary small" data-promo-act="${adminEsc(e.code)}">Активировать</button>`}
            </div>
          </div>
        </div>`;
      }).join('') + (entries.length > 40 ? `<div class="muted notif-hint">Показаны последние 40 из ${entries.length}.</div>` : '')
    : `<div class="notif-empty"><div class="notif-empty-ic">${ISVG('gift')}</div><b>Пока пусто</b><span>Введи промокод выше — здесь появится история ввода и получения наград.</span></div>`;
  box.innerHTML = `
    <div class="set-card promo-tab-card">
      <div class="promo-line">
        <input class="admin-input notif-code-in" id="promos-code" placeholder="XXXXXXXXXXXX" maxlength="12" autocomplete="off" spellcheck="false" aria-label="Промокод из 12 символов">
        <button class="btn primary" id="promos-code-go">Активировать</button>
      </div>
      <div class="admin-lock-err" id="promos-code-err"></div>
      <div class="notif-list-head promo-log-head"><span>История ввода и получения</span></div>
      <div class="notif-list">${historyHtml}</div>
    </div>`;

  bindPromoActivateCard(box, 'promos');
  bindPromoItemButtons(box);
}

/* =========================================================
   ГЛАВНАЯ
   ========================================================= */
function renderHome() {
  const box = document.querySelector('#p-home');
  const s = G.state;
  const featured = G.caseList.find(c => c.price > 600) || G.caseList[G.caseList.length - 1];
  const recent = s.recent.slice(-6).reverse();
  const best = s.stats.bestDrop;
  const bestItem = best ? G.items.get(best.id) : null;
  const totalCaseVal = Object.keys(s.caseStock).reduce((acc, id) => acc + (s.caseStock[id] || 0) * (G.cases.get(id)?.price || 0), 0);

  box.innerHTML = `
    <div class="hero">
      <div class="hero-text">
        <div class="hero-tag">● Реальные скины CS2 · ${G.caseList.length} ${plural(G.caseList.length, 'кейс', 'кейса', 'кейсов')} · ${G.itemList.length} ${plural(G.itemList.length, 'скин', 'скина', 'скинов')}</div>
        <h2>Открывай кейсы.<br>Собирай <em>легендарное</em>.</h2>
        <p>Настоящие кейсы, реальные цены и честные шансы. Начни с 25 000 ₽ и доберись до «Керамбита» с «Гамма-волнами».</p>
        <div class="hero-btns">
          <button class="btn primary" data-go="cases">Открыть кейс</button>
          <button class="btn ghost" data-go="market">Рынок</button>
        </div>
      </div>
      <div class="hero-img" style="background-image:url('assets/img/${featured.img}')"></div>
    </div>

    ${isNY() ? (() => {
      const av = nyAdventClaimable();
      return `<div class="ny-home-strip">
        <div class="nys-ic">${NY_GIFT_SVG}</div>
        <div class="nys-t">
          <b>Новогодний ивент · скидки на кейсы до 25% · зимняя фортуна</b>
          <span>${av > 0 ? `В адвент-календаре тебя ждут ${av} ${plural(av, 'подарок', 'подарка', 'подарков')}` : 'Адвент-календарь открыт до 14 января'} · новогодняя музыка бесплатно · медали и задания</span>
        </div>
        <button class="btn primary" data-go="advent">Открыть календарь</button>
        <button class="btn ghost" data-go="wheel">Зимняя фортуна</button>
        <button class="btn ghost" data-go="music">Новогодняя музыка</button>
      </div>`;
    })() : ''}

    ${(() => {
      const tier = primeTier();
      const sinceTxt = primeSinceText(G.state.prime && G.state.prime.since);
      const title = tier >= 2
        ? 'PRIME ELITE активен — максимум возможностей'
        : tier === 1
          ? 'PRIME активен — доступна доплата до PRIME ELITE'
          : 'Статус PRIME и PRIME ELITE — бейдж, косметика и бонусы навсегда';
      const sub = tier >= 2
        ? `Анимированный бейдж, 7 слотов медалей, +10% XP, 2 спина колеса, +3 задания и +20% к наградам, +1,5 п.п. к апгрейду, ежедневный кейс «Сны и кошмары» со 100% шансом и скидка 5% в магазине${sinceTxt ? ' · ' + sinceTxt : ''}`
        : tier === 1
          ? `Доплати ${fmtMoney(primeCostFor(2))} и получи +10% XP, 2 спина колеса, +3 задания и +20% к наградам, +1,5 п.п. к апгрейду, ежедневный кейс «Сны и кошмары» со 100% шансом и скидку 5%`
          : `Разовая покупка навсегда: PRIME — ${fmtMoney(PRIME_PRICE[1])} (+1 задание, +0,5 п.п. к апгрейду, скидка 3%), PRIME ELITE — ${fmtMoney(PRIME_PRICE[2])} (+3 задания, +1,5 п.п., ежедневный кейс «Сны и кошмары» со 100% шансом, скидка 5%).`;
      const btn = tier >= 2 ? 'Подробнее' : tier === 1 ? `До PRIME ELITE · ${fmtMoney(primeCostFor(2))}` : 'Выбрать статус';
      return `<div class="prime-home-strip ${tier >= 2 ? 'elite' : tier === 1 ? 'on' : ''}">
        <div class="phs-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5z"/></svg></div>
        <div class="phs-t"><b>${title}</b><span>${sub}</span></div>
        <button class="btn primary ${tier >= 2 ? 'elite-btn' : ''}" data-open-prime>${btn}</button>
      </div>`;
    })()}

    <div class="quick-grid">
      <div class="quick" data-go="cases">
        <svg viewBox="0 0 24 24"><path d="M20 7h-3V6a3 3 0 0 0-3-3h-4a3 3 0 0 0-3 3v1H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM9 6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1H9V6z"/></svg>
        <b>Кейсы</b><span>${G.caseList.length} ${plural(G.caseList.length, 'коллекция', 'коллекции', 'коллекций')} на выбор</span>
      </div>
      <div class="quick" data-go="capsules">
        <svg viewBox="0 0 24 24"><path d="M7.5 2A5.5 5.5 0 0 0 2 7.5v9A5.5 5.5 0 0 0 7.5 22h9a5.5 5.5 0 0 0 5.5-5.5v-9A5.5 5.5 0 0 0 16.5 2h-9zm0 2h9A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-9A3.5 3.5 0 0 1 7.5 4z"/></svg>
        <b>Контейнеры</b><span>${G.containers.length} ${capsuleWord(G.containers.length)} · сувениры и капсулы</span>
      </div>
      <div class="quick" data-go="market">
        <svg viewBox="0 0 24 24"><path d="M3.5 18.5l6-6 4 4L22 8l-1.4-1.4-7.1 7.1-4-4L2 17.1z"/></svg>
        <b>Рынок</b><span>Купить и продать скины</span>
      </div>
      <div class="quick" data-go="upgrade">
        <svg viewBox="0 0 24 24"><path d="M12 3l6 7h-4v11h-4V10H6z"/></svg>
        <b>Апгрейд</b><span>Повышай ценность</span>
      </div>
      <div class="quick" data-go="agents">
        <svg viewBox="0 0 24 24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.2 0-8 2.1-8 4.7V21h16v-2.3c0-2.6-3.8-4.7-8-4.7z"/></svg>
        <b>Агенты</b><span>${G.agents.length} ${plural(G.agents.length, 'модель', 'модели', 'моделей')}</span>
      </div>
      <div class="quick" data-go="music">
        <svg viewBox="0 0 24 24"><path d="M12 3v10.6a3.4 3.4 0 1 0 2 3.1V7h5V3h-7z"/></svg>
        <b>Музыка</b><span>${G.music.length} ${plural(G.music.length, 'набор', 'набора', 'наборов')}</span>
      </div>
    </div>

    <div class="home-cols">
      <div class="card drops-card">
        <div class="section-title"><h2>Последние дропы</h2><button class="btn ghost" style="padding:6px 12px;font-size:11px" data-go="inventory">Инвентарь</button></div>
        <div class="drop-row">
          ${recent.length ? recent.map(d => {
            const it = G.items.get(d.id);
            if (!it) return '';
            const rr = rarityOf(it.r);
            return `<div class="mini-drop" style="--c:${rr.color}" data-item="${it.id}" data-w="${d.wear || ''}" data-st="${d.st ? 1 : 0}" data-ph="${d.phase || ''}" data-pat="${d.pat != null ? d.pat : ''}" data-flt="${d.flt != null ? d.flt : ''}">
              <img src="${itemImg(it)}" alt="">
              <div class="nm">${it.w}</div>
              <div class="pr">${fmt(priceOfEx(it, d.wear, d.st, d.phase, d.pat, d.flt))} ₽</div>
              ${d.pat != null || d.flt != null ? `<div class="pat-line">${patBadge(it, d.wear, d.flt, d.pat, d.phase)}</div>` : ''}
            </div>`;
          }).join('') : `<div class="empty-state" style="padding:34px">Пока пусто — открой первый кейс</div>`}
        </div>
      </div>
      <div class="card stat-card">
        <div class="section-title" style="margin-bottom:2px"><h2>Статистика</h2></div>
        <div class="stat-line"><span>Открыто кейсов</span><b>${fmt(s.stats.opened)}</b></div>
        <div class="stat-line"><span>Скинов в инвентаре</span><b>${fmt(invCount())}</b></div>
        <div class="stat-line"><span>Стоимость инвентаря</span><b class="gold">${fmtMoney(invValue())}</b></div>
        <div class="stat-line"><span>Кейсов в запасе</span><b>${Object.values(s.caseStock).reduce((a, b) => a + b, 0)} <span class="muted" style="font-size:11px">(${fmtMoney(totalCaseVal)})</span></b></div>
        <div class="stat-line"><span>Лучший дроп</span><b class="green">${bestItem ? `${bestItem.w}${bestItem.s ? ' | ' + bestItem.s : ''}` : '—'}</b></div>
      </div>
    </div>

    ${homeRanksHtml()}
  `;
  bindCommon(box);
}

/* ---- звания на главной: два пути, как в CS ---- */
function homeRanksHtml() {
  const A = ACH();
  if (!A) return '';
  const s = G.state;
  const lvl = s.level || 1;
  const opened = openedTotal(s);

  const rows = [
    {
      key: 'lvl',
      cap: 'За уровень',
      val: lvl,
      unit: 'ур.',
      rank: A.rankByLevel(s),
      next: A.nextByLevel(s),
      icon: 'levelup',
    },
    {
      key: 'open',
      cap: 'За открытия кейсов и капсул',
      val: opened,
      unit: 'откр.',
      rank: A.rankByOpens(s),
      next: A.nextByOpens(s),
      icon: 'open',
    },
  ];

  const card = r => {
    const cur = r.rank;
    const next = r.next;
    const curVal = cur ? (r.key === 'lvl' ? cur.lvl : cur.opens) : 0;
    const nextVal = next ? (r.key === 'lvl' ? next.lvl : next.opens) : curVal || 1;
    const span = Math.max(1, nextVal - curVal);
    const pct = next ? clamp(((r.val - curVal) / span) * 100, 0, 100) : 100;
    const left = next ? Math.max(0, nextVal - r.val) : 0;
    const color = (cur || next || { color: '#8a94a8' }).color;

    return `<div class="hrk" style="--c:${color}">
      <div class="hrk-ic">${cur ? rankGlyph(cur, 'lg') : ISVG('lock')}</div>
      <div class="hrk-body">
        <div class="hrk-cap">${r.cap}</div>
        <div class="hrk-name">${cur ? cur.name : 'Ещё не получено'}</div>
        <div class="hrk-bar"><i style="width:${Math.max(pct, 3)}%"></i></div>
        <div class="hrk-foot">
          <span><b>${fmt(r.val)}</b>${next ? ' / ' + fmt(nextVal) : ''} ${r.unit}</span>
          <span>${next ? `дальше — «${next.name}»` : 'максимум достигнут'}</span>
        </div>
      </div>
    </div>`;
  };

  return `<div class="card home-ranks-card">
    <div class="section-title">
      <h2>Твои звания</h2>
      <button class="btn ghost" style="padding:6px 12px;font-size:11px" data-go="profile">Все звания</button>
    </div>
    <div class="home-ranks">${rows.map(card).join('')}</div>
  </div>`;
}

/* бюджетный склад и другие бесплатные кейсы открываются без ключа */
const caseNeedsKey = c => !!(c && c.keyPrice > 0);

/* --- бесплатные кейсы (награда за вход): лежат в caseStock, но ключ для них не нужен --- */
const caseFreeCnt = id => (G.state.caseFree && G.state.caseFree[id]) || 0;
const caseTotalCnt = id => (G.state.caseStock[id] || 0);
/* сколько кейсов реально можно открыть: бесплатные + те, на которые есть ключи */
function caseOpenable(id) {
  const c = G.cases.get(id);
  if (!c) return 0;
  const have = caseTotalCnt(id);
  if (!caseNeedsKey(c)) return have;
  const free = Math.min(have, caseFreeCnt(id));
  return Math.min(have, free + (G.state.keyStock[id] || 0));
}
/* выдать кейс бесплатно (за вход) — ключ не нужен */
function grantFreeCase(id, n = 1) {
  G.state.caseStock[id] = caseTotalCnt(id) + n;
  G.state.caseFree = G.state.caseFree || {};
  G.state.caseFree[id] = caseFreeCnt(id) + n;
}

/* =========================================================
   КЕЙСЫ
   ========================================================= */
let caseFilter = { q: '', sort: 'price-asc' };

function caseOddsLine(c) {
  return (GameMarket.caseOdds(c.id) || []).map(o => ({ r: o.r, w: o.pct / 100, pct: o.pct }));
}

function renderCases() {
  const box = document.querySelector('#p-cases');
  let list = G.caseList.slice();
  const q = caseFilter.q.trim().toLowerCase();
  if (q) list = list.filter(c => c.nru.toLowerCase().includes(q));
  const sorters = {
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    'date-new': (a, b) => String(b.date).localeCompare(String(a.date)),
    'date-old': (a, b) => String(a.date).localeCompare(String(b.date)),
    'name': (a, b) => a.nru.localeCompare(b.nru, 'ru'),
  };
  list.sort(sorters[caseFilter.sort] || sorters['price-asc']);

  /* донат-кейсы выносим отдельной витриной сверху — иначе они теряются в конце длинного списка */
  const donatList = (caseFilter.sort === 'price-asc' && !caseFilter.q)
    ? list.filter(c => c.donate)
    : [];
  const gridList = donatList.length ? list.filter(c => !c.donate) : list;

  const caseCardHtml = c => {
    const have = G.state.caseStock[c.id] || 0;
    const needsKey = caseNeedsKey(c);
    const keys = needsKey ? (G.state.keyStock[c.id] || 0) : 0;
    const freeN = caseFreeCnt(c.id);
    const nyDisc = caseDiscount(c);
    const disc = caseTotalDiscount(c);
    const nowPrice = casePriceNow(c);
    return `<div class="case-card ${c.donate ? 'donate' : ''} ${needsKey ? '' : 'free-case'} ${disc ? 'sale' : ''}" data-case="${c.id}" ${c.donate ? `style="--don:${c.donateTone || '#ffb020'}"` : ''}>
      <div class="case-tags">
        ${disc ? `<div class="case-sale" title="${nyDisc && primeShopDiscount() ? 'Скидка Нового года и статуса' : nyDisc ? 'Новогодняя скидка' : 'Скидка статуса Prime'}">−${disc}%</div>` : ''}
        ${have ? `<div class="case-have">×${have}</div>` : ''}
        ${keys ? `<div class="case-keys" title="Ключи в инвентаре">${ISVG('key')}${keys}</div>` : ''}
        ${c.donate ? `<div class="case-donat">${ISVG('star') || ''}Донат</div>` : ''}
        ${freeN ? `<div class="case-nokey" title="Подарок за вход — открывается без ключа">${ISVG('gift') || ''}Бесплатный${freeN > 1 ? ' ×' + freeN : ''}</div>` : (needsKey ? '' : '<div class="case-nokey">Без ключа</div>')}
      </div>
      <div class="case-img"><img src="assets/img/${c.img}" alt="" decoding="async"></div>
      <div class="case-name">${c.nru}</div>
      ${c.tag ? `<div class="case-sub">${c.tag}</div>` : ''}
      <div class="case-foot">
        ${disc
          ? `<div class="case-price has-sale"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.6 8.4h4.8M9.6 11.2h4.8M12 8.4v7.2" stroke-linecap="round"/></svg><s class="case-old">${fmt(c.price)}</s><b class="case-now">${fmt(nowPrice)}</b></div>`
          : `<div class="case-price"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.6 8.4h4.8M9.6 11.2h4.8M12 8.4v7.2" stroke-linecap="round"/></svg>${fmt(c.price)}</div>`}
        <div class="case-count">${c.pool.reduce((a, p) => a + p.items.length, 0)} шт.</div>
      </div>
      <div class="case-buy-row">
        ${needsKey
          ? `<button class="btn ghost mini" data-case-buykey="${c.id}" title="Купить только ключ">Ключ · ${fmt(shopUnitPrice(c.keyPrice))}</button>`
          : ''}
        <button class="btn primary mini" data-case-buy="${c.id}">Купить</button>
      </div>
    </div>`;
  };

  box.innerHTML = `
    ${shopDiscountBanner()}
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="case-q" placeholder="Поиск кейса" value="${caseFilter.q}">
      </div>
      <select class="select" id="case-sort">
        <option value="price-asc">Сначала дешёвые</option>
        <option value="price-desc">Сначала дорогие</option>
        <option value="date-new">Сначала новые</option>
        <option value="date-old">Сначала старые</option>
        <option value="name">По названию</option>
      </select>
      <div class="pill">${list.length} ${plural(list.length, 'кейс', 'кейса', 'кейсов')}</div>
    </div>

    <div class="key-shop">
      <div class="ks-l">
        <svg viewBox="0 0 24 24"><path d="M14 2a6 6 0 0 0-5.7 8L2 16.3V22h5.7l1.2-1.2V19h1.8l1.2-1.2v-1.8h1.8l1.4-1.4A6 6 0 1 0 14 2zm2.5 5.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>
        <div><b>Ключи отдельно</b><span>Ключ нужен для открытия кейса. Покупай сразу пачкой.</span></div>
      </div>
      <div class="ks-r">
        <select class="select" id="key-case">
          ${G.caseList.filter(caseNeedsKey).slice().sort((a, b) => a.keyPrice - b.keyPrice).map(c =>
            `<option value="${c.id}">${c.nru.replace(/^Кейс /, '')} — ${fmt(shopUnitPrice(c.keyPrice))} ₽</option>`).join('')}
        </select>
        <button class="btn ghost mini" data-keybuy="1">1 ключ</button>
        <button class="btn ghost mini" data-keybuy="5">5</button>
        <button class="btn primary mini" data-keybuy="10">10</button>
      </div>
    </div>
    ${donatList.length ? `
    <div class="donat-shelf">
      <div class="ds-head">
        <div class="ds-ic">${ISVG('crown')}</div>
        <div class="ds-t">
          <h2>Донат-кейсы</h2>
          <p>Авторские обложки и самый дорогой дроп в игре — редкие скины, ножи и перчатки.</p>
        </div>
        <div class="ds-badge">${donatList.length} ${plural(donatList.length, 'кейс', 'кейса', 'кейсов')}</div>
      </div>
      <div class="case-grid donat-grid">
        ${donatList.map(caseCardHtml).join('')}
      </div>
    </div>` : ''}

    ${gridList.length ? `<div class="case-grid">
      ${gridList.map(caseCardHtml).join('')}
    </div>` : `<div class="empty-state">Ничего не найдено</div>`}
  `;
  const si = document.querySelector('#case-sort');
  si.value = caseFilter.sort;
  si.onchange = () => { caseFilter.sort = si.value; renderCases(); };
  const qi = document.querySelector('#case-q');
  qi.oninput = () => { caseFilter.q = qi.value; const v = qi.value; renderCases(); const n = document.querySelector('#case-q'); n.focus(); n.setSelectionRange(v.length, v.length); };

  box.querySelectorAll('[data-case]').forEach(card => {
    const id = card.dataset.case;
    card.onclick = e => {
      if (e.target.closest('button')) return;
      showCaseContents(id);
    };
    card.title = 'ЛКМ — содержимое · кнопки — покупка';
  });
  box.querySelectorAll('[data-case-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyCaseFlow(b.dataset.caseBuy, true);
  });
  box.querySelectorAll('[data-case-buykey]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyKeysFlow(b.dataset.caseBuykey, 1);
  });
  box.querySelectorAll('[data-keybuy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const sel = document.querySelector('#key-case');
    if (!sel) return;
    buyKeysFlow(sel.value, Number(b.dataset.keybuy) || 1);
  });
}

/* =========================================================
   КЛЮЧИ — отдельная витрина
   ========================================================= */
let keyFilter = { q: '', only: 'all' };

function keyImgOf(c) {
  return 'assets/img/' + (c.keyImg || c.img);
}

function renderKeys() {
  const box = document.querySelector('#p-keys');
  if (!box) return;
  const s = G.state;
  const q = keyFilter.q.trim().toLowerCase();
  /* только кейсы, у которых есть ключ: у бесплатных (Бюджетный склад) ключа нет */
  let list = G.caseList.filter(caseNeedsKey);
  if (q) list = list.filter(c => (c.nru + ' ' + (c.keyName || '')).toLowerCase().includes(q));
  if (keyFilter.only === 'owned') list = list.filter(c => (s.keyStock[c.id] || 0) > 0);
  list.sort((a, b) => a.keyPrice - b.keyPrice);

  const ownedCases = Object.keys(s.keyStock || {}).filter(id => (s.keyStock[id] || 0) > 0);
  const totalKeys = ownedCases.reduce((a, id) => a + (s.keyStock[id] || 0), 0);
  const keysVal = ownedCases.reduce((acc, id) => {
    const c = G.cases.get(id);
    return acc + (c ? c.keyPrice * (s.keyStock[id] || 0) : 0);
  }, 0);
  const cheapest = list.length ? list[0] : null;
  const uniqueKeys = new Set(list.map(c => c.keyId).filter(Boolean)).size;

  box.innerHTML = `
    <div class="keys-hero">
      <div class="keys-hero-ic">${ISVG('key')}</div>
      <div class="keys-hero-info">
        <h2>Ключи к кейсам</h2>
        <p>У каждого кейса свой ключ — такой же, как в CS2. Купи нужный и открывай. Бюджетному складу ключ не нужен.</p>
      </div>
      <div class="keys-hero-stats">
        <div><span>Ключей на складе</span><b>${fmt(totalKeys)}</b></div>
        <div><span>Их стоимость</span><b class="gold">${fmtMoney(keysVal)}</b></div>
        <div><span>Видов ключей</span><b>${fmt(uniqueKeys)}</b></div>
        <div><span>Самый дешёвый</span><b>${cheapest ? shopPriceHtml(cheapest.keyPrice, false, true) + ' ₽' : '—'}</b></div>
      </div>
    </div>

    ${shopDiscountBanner()}
    <div class="toolbar">
      <div class="search">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="key-q" placeholder="Поиск: киловатт, фрактура…" value="${keyFilter.q}">
      </div>
      <div class="seg" id="key-only">
        <button data-only="all" class="${keyFilter.only === 'all' ? 'on' : ''}">Все ключи</button>
        <button data-only="owned" class="${keyFilter.only === 'owned' ? 'on' : ''}">Только мои (${ownedCases.length})</button>
      </div>
      <div class="pill">${list.length} ${plural(list.length, 'ключ', 'ключа', 'ключей')}</div>
    </div>

    ${ownedCases.length ? `
    <div class="keys-have">
      <div class="kh-head">${ISVG('inbox')} На складе</div>
      <div class="kh-grid">
        ${ownedCases.map(id => {
          const c = G.cases.get(id);
          if (!c) return '';
          const n = s.keyStock[id];
          return `<div class="kh-card" data-key-open="${id}" title="Открыть кейс этим ключом">
            <div class="kh-img"><img src="${keyImgOf(c)}" alt="" decoding="async"></div>
            <div class="kh-info"><b>${c.nru.replace(/^Кейс /, '')}</b><span>${shopPriceHtml(c.keyPrice, false, true)} ₽ за ключ</span></div>
            <div class="kh-have">×${n}</div>
          </div>`;
        }).join('')}
      </div>
    </div>` : ''}

    <div class="key-grid">
      ${list.map(c => {
        const n = s.keyStock[c.id] || 0;
        const cases = s.caseStock[c.id] || 0;
        return `<div class="key-card" style="--c:${c.donate ? '#ffb020' : '#8a94a8'}" data-key-own="${c.id}">
          ${n ? `<div class="kc-badge">×${n}</div>` : ''}
          ${c.donate ? '<div class="kc-donat">Донат</div>' : ''}
          <div class="kc-img"><img src="${keyImgOf(c)}" alt="" decoding="async"></div>
          <div class="kc-nm">${c.keyName || ('Ключ · ' + c.nru.replace(/^Кейс /, ''))}</div>
          <div class="kc-case">${c.nru.replace(/^Кейс /, '')}</div>
          <div class="kc-price">${shopPriceHtml(c.keyPrice, false, true)} ₽</div>
          <div class="kc-sub">${cases ? `кейсов на складе: ${cases}` : 'кейса нет — купи в «Кейсах»'}</div>
          <div class="kc-btns">
            <button class="btn ghost mini" data-key-buy="${c.id}" data-n="1">×1</button>
            <button class="btn ghost mini" data-key-buy="${c.id}" data-n="5">×5</button>
            <button class="btn primary mini" data-key-buy="${c.id}" data-n="10">×10</button>
          </div>
        </div>`;
      }).join('') || `<div class="empty-state">Ничего не найдено</div>`}
    </div>
  `;

  const qi = box.querySelector('#key-q');
  if (qi) {
    qi.oninput = () => {
      const v = qi.value;
      keyFilter.q = v;
      renderKeys();
      const n = box.querySelector('#key-q');
      if (n) { n.focus(); n.setSelectionRange(v.length, v.length); }
    };
  }
  box.querySelectorAll('[data-only]').forEach(b => b.onclick = () => {
    keyFilter.only = b.dataset.only;
    renderKeys();
  });
  box.querySelectorAll('[data-key-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyKeysFlow(b.dataset.keyBuy, +b.dataset.n || 1);
  });
  box.querySelectorAll('[data-key-open]').forEach(card => card.onclick = () => {
    const id = card.dataset.keyOpen;
    if (!(s.keyStock[id] > 0)) { toast('Нет ключа', 'Купи ключ для этого кейса', 'bad'); return; }
    if (!(s.caseStock[id] > 0)) {
      go('cases');
      toast('Кейс нужен тоже', 'Ключ есть, но кейса нет — купи его в «Кейсах»', 'bad');
      return;
    }
    openCaseFlow(id);
  });
}

/* покупка только ключей — сразу, без модалки «сколько кейсов» */
function buyKeysFlow(caseId, count = 1) {
  const c = G.cases.get(caseId);
  if (!c) return;
  if (!caseNeedsKey(c)) {
    toast('Этому кейсу ключ не нужен', `${c.nru} открывается сразу`, 'bad');
    return;
  }
  const n = Math.max(1, Math.floor(count));
  const unit = shopUnitPrice(c.keyPrice);
  const total = unit * n;
  const pay = spendMoneyEx(total);
  if (!pay) {
    toast('Не хватает денег', `Нужно ${fmtMoney(total)}`, 'bad');
    return;
  }
  G.state.keyStock[caseId] = (G.state.keyStock[caseId] || 0) + n;
  const bq = boundUnits(n, unit, pay.boundUsed);
  if (bq) boundAdd('keys', caseId, bq);
  G.state.stats.keysBought = (G.state.stats.keysBought || 0) + n;
  Audio2.purchase ? Audio2.purchase() : Audio2.click();
  saveGame();
  toast(`Ключей куплено: ${n}`, `${c.nru.replace(/^Кейс /, '')} · −${fmtMoney(total)}`, 'good');
  incTask('buy', n);
  if (currentPage === 'cases') renderCases();
  if (currentPage === 'keys') renderKeys();
  updateNavBadges(); updateHeaderStats();
  if (window.GameAch) window.GameAch.sync();
}

/* покупка кейсов пачкой (опционально с ключами) */
function buyCaseFlow(caseId, withKey = true) {
  const c = G.cases.get(caseId);
  if (!c) return;
  const needsKey = caseNeedsKey(c);
  const addKey = withKey && needsKey;
  const disc = caseTotalDiscount(c);
  const base = casePriceNow(c);
  const keyUnit = addKey ? shopUnitPrice(c.keyPrice) : 0;
  const unit = base + keyUnit;
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: addKey ? 'Сколько кейсов с ключами?' : 'Сколько кейсов купить?',
    info: `<b style="color:#fff">${c.nru}</b><br>кейс ${disc ? `<s class="case-old">${fmtMoney(c.price)}</s> <b class="case-now">${fmtMoney(base)}</b> <span class="case-sale-inline">−${disc}%</span>` : fmtMoney(base)}${addKey ? ` + ключ ${fmtMoney(keyUnit)}` : needsKey ? '' : ' · ключ не нужен'}`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => buyCase(caseId, n, withKey),
  });
}

function buyCase(caseId, count = 1, withKey = true) {
  const c = G.cases.get(caseId);
  if (!c) return;
  const needsKey = caseNeedsKey(c);
  const addKey = withKey && needsKey;
  const caseUnit = casePriceNow(c);
  const unit = caseUnit + (addKey ? shopUnitPrice(c.keyPrice) : 0);
  const total = unit * count;
  const pay = spendMoneyEx(total);
  if (!pay) return;
  G.state.caseStock[caseId] = (G.state.caseStock[caseId] || 0) + count;
  if (addKey) G.state.keyStock[caseId] = (G.state.keyStock[caseId] || 0) + count;
  /* ограниченная оплата распределяется последовательно: сначала кейс, затем ключ */
  let bCases = 0, bKeys = 0;
  for (let i = 0; i < count; i++) {
    const before = i * unit;
    if (pay.boundUsed > before) bCases++;
    if (addKey && pay.boundUsed > before + caseUnit) bKeys++;
  }
  if (bCases) boundAdd('cases', caseId, bCases);
  if (bKeys) boundAdd('keys', caseId, bKeys);
  G.state.stats.casesBought = (G.state.stats.casesBought || 0) + count;
  Audio2.click();
  saveGame();
  toast(`Куплено ×${count}`, `${c.nru}${addKey ? ' + ключ' : ''} · −${fmtMoney(total)}`, 'good');
  if (currentPage === 'cases') renderCases();
  if (currentPage === 'keys') renderKeys();
  updateNavBadges(); updateHeaderStats();
  if (window.GameAch) window.GameAch.sync();
}

/* ---------- содержимое кейса ---------- */
function showCaseContents(caseId) {
  const c = G.cases.get(caseId);
  if (!c) return;
  /* во время прокрутки второе окно только мешает — и раньше из него
     можно было открыть кейс ещё раз и получить лишний дроп */
  if (openBusy) return;
  const groups = {};
  const odds = {};
  (GameMarket.caseOdds(caseId) || []).forEach(o => { odds[o.r] = o.pct; });
  c.pool.forEach(p => { groups[p.r] = { w: p.w, pct: odds[p.r] != null ? odds[p.r] : p.w * 100, ids: p.items }; });
  const order = RAR_LIST;
  const have = G.state.caseStock[caseId] || 0;
  const keys = caseNeedsKey(c) ? (G.state.keyStock[caseId] || 0) : 0;
  const openable = caseOpenable(caseId);
  const freeN = caseFreeCnt(caseId);

  document.querySelector('#cm-img').src = 'assets/img/' + c.img;
  document.querySelector('#cm-title').textContent = c.nru;
  const totalItems = c.pool.reduce((a, p) => a + p.items.length, 0);
  const nyDiscC = caseDiscount(c);
  const prDiscC = primeShopDiscount();
  document.querySelector('#cm-sub').textContent =
    `${totalItems} скинов · ${c.date}${nyDiscC ? ` · новогодняя скидка −${nyDiscC}%` : ''}${prDiscC ? ` · скидка статуса −${prDiscC}%` : ''}${have ? ` · в инвентаре: ${have}` : ''}${keys ? ` · ключей: ${keys}` : ''}${freeN ? ` · бесплатных: ${freeN}` : ''}${c.desc ? ' · ' + c.desc : ''}`;
  document.querySelector('#cm-odds').innerHTML = order.filter(r => groups[r]).map(r => {
    const rr = rarityOf(r);
    return `<span class="pill" style="color:${rr.color};border-color:${rr.color}44;background:${rr.color}10">${rr.ru} · ${groups[r].pct.toFixed(groups[r].pct < 1 ? 2 : 1)}%</span>`;
  }).join('');

  const body = document.querySelector('#cm-body');
  body.innerHTML = order.filter(r => groups[r]).map(r => {
    const rr = rarityOf(r);
    return `<div style="margin-bottom:18px">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:9px">
        <span style="width:8px;height:8px;border-radius:50%;background:${rr.color};box-shadow:0 0 8px ${rr.color}"></span>
        <b style="font-size:12px;letter-spacing:.3px;color:${rr.color}">${rr.ru}</b>
        <span class="muted" style="font-size:10.5px;font-weight:700">${groups[r].pct.toFixed(groups[r].pct < 1 ? 2 : 1)}% · ${groups[r].ids.length} шт.</span>
      </div>
      <div class="skins-grid">
        ${groups[r].ids.map(id => {
          const it = G.items.get(id);
          if (!it) return '';
          return `<div class="skin-tile" style="--c:${rr.color}" data-item="${id}">
            <img src="${itemImg(it)}" alt="" decoding="async">
            <div class="w">${it.w}</div>
            <div class="s">${it.s}</div>
            ${it.nm ? '' : `<div class="p">${fmt(priceOfEx(it, 'FT', false, null))} ₽</div>`}
          </div>`;
        }).join('')}
      </div>
    </div>`;
  }).join('');

  const btn = document.querySelector('#cm-open');
  const needsKey = caseNeedsKey(c);
  const keyUnit = needsKey ? shopUnitPrice(c.keyPrice) : 0;
  const priceFull = casePriceNow(c) + keyUnit;
  btn.textContent = openable > 0
    ? `Открыть · ${openable} шт.`
    : `Купить и открыть · ${fmt(priceFull)} ₽`;
  btn.onclick = () => {
    closeOverlay('ov-contents');
    if (openable < 1) {
      const pay = spendMoneyEx(priceFull);
      if (!pay) return;
      const caseUnit = casePriceNow(c);
      G.state.caseStock[caseId] = (G.state.caseStock[caseId] || 0) + 1;
      if (needsKey) G.state.keyStock[caseId] = (G.state.keyStock[caseId] || 0) + 1;
      if (pay.boundUsed > 0) boundAdd('cases', caseId, 1);
      if (needsKey && pay.boundUsed > caseUnit) boundAdd('keys', caseId, 1);
      toast(needsKey ? 'Кейс и ключ куплены' : 'Кейс куплен', 'Открываем…');
    }
    setTimeout(() => openCaseFlow(caseId), 120);
  };

  body.querySelectorAll('[data-item]').forEach(t => t.onclick = () => showItem(t.dataset.item, null, false));
  openOverlay('ov-contents');
}

/* =========================================================
   РЫНОК
   ========================================================= */
const marketUI = {
  q: '', rarity: 'all', cat: 'all', sort: 'price-desc', wear: 'FT', page: 1, per: 60,
  weapon: 'all',      // конкретное оружие: AK-47, AWP, Karambit…
  st: 'any',          // any | only | no — StatTrak™
  minP: '', maxP: '', // цена в рублях
  owned: 'any',       // any | yes | no — есть ли у меня
  floats: false,      // только с известным float
  trend: 'any',       // any | up | down
  adv: false,         // раскрыты ли расширенные фильтры
};

/* сколько всего на рынке по текущим фильтрам — для счётчиков в фильтрах */
function marketWeaponList() {
  const map = new Map();
  for (const it of G.itemList) { if (it.nm) continue; map.set(it.w, (map.get(it.w) || 0) + 1); }
  return [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ru'));
}

const MARKET_ACTIVE = () => {
  let n = 0;
  if (marketUI.rarity !== 'all') n++;
  if (marketUI.cat !== 'all') n++;
  if (marketUI.weapon !== 'all') n++;
  if (marketUI.st !== 'any') n++;
  if (marketUI.owned !== 'any') n++;
  if (marketUI.trend !== 'any') n++;
  if (marketUI.floats) n++;
  if (String(marketUI.minP).trim()) n++;
  if (String(marketUI.maxP).trim()) n++;
  return n;
};

function renderMarket() {
  const box = document.querySelector('#p-market');
  renderProfile();
  const filtered = filterMarketItems();
  const shown = filtered.slice(0, marketUI.page * marketUI.per);

  const rarCount = {};
  const catCount = {};
  let all = G.itemList.filter(i => !i.nm);
  all.forEach(i => { rarCount[i.r] = (rarCount[i.r] || 0) + 1; catCount[i.c] = (catCount[i.c] || 0) + 1; });

  const weapons = marketWeaponList();
  const active = MARKET_ACTIVE();
  const anyFilter = active > 0 || !!marketUI.q.trim();

  box.innerHTML = `
    <div class="market-layout">
      <div class="filters">
        <div class="f-head">
          <h3>Фильтры${active ? ` <b class="f-cnt">${active}</b>` : ''}</h3>
          ${anyFilter ? '<button class="f-reset" id="m-reset">Сбросить</button>' : ''}
        </div>

        <div class="f-group">
          <h4>Поиск по названию</h4>
          <div class="search f-search">
            <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
            <input id="m-q" placeholder="AK-47, Karambit, Printstream…" value="${marketUI.q.replace(/"/g, '&quot;')}">
          </div>
        </div>

        <div class="f-group">
          <h4>Оружие <span class="f-mini">${weapons.length}</span></h4>
          <select class="select f-select" id="m-weapon">
            <option value="all">Любое оружие</option>
            ${weapons.map(([w, c]) => `<option value="${w}" ${marketUI.weapon === w ? 'selected' : ''}>${w} · ${c}</option>`).join('')}
          </select>
        </div>

        <div class="f-group">
          <h4>Цена, ₽</h4>
          <div class="f-price">
            <input class="f-inp" id="m-minp" type="number" min="0" placeholder="от" value="${marketUI.minP}">
            <span>—</span>
            <input class="f-inp" id="m-maxp" type="number" min="0" placeholder="до" value="${marketUI.maxP}">
          </div>
          <div class="f-chips">
            ${[[0, 500], [500, 2000], [2000, 10000], [10000, 100000], [100000, 0]].map(([a, b]) => {
              const on = String(marketUI.minP) === String(a) && String(marketUI.maxP) === (b ? String(b) : '');
              const lbl = b ? `${a}–${b >= 1000 ? (b / 1000) + 'к' : b}` : `${a >= 1000 ? (a / 1000) + 'к' : a}+`;
              return `<button class="f-chip ${on ? 'on' : ''}" data-pr="${a}:${b}">${lbl}</button>`;
            }).join('')}
          </div>
        </div>

        <div class="f-group">
          <h4>Редкость</h4>
          <div class="rarity-list">
            <div class="f-item ${marketUI.rarity === 'all' ? 'on' : ''}" data-r="all"><span class="f-dot" style="background:#8e9ab0"></span>Все<span class="cnt">${all.length}</span></div>
            ${RAR_LIST.map(r => {
              const rr = rarityOf(r);
              return `<div class="f-item ${marketUI.rarity === r ? 'on' : ''}" data-r="${r}"><span class="f-dot" style="background:${rr.color};color:${rr.color}"></span>${rr.ru}<span class="cnt">${rarCount[r] || 0}</span></div>`;
            }).join('')}
          </div>
        </div>

        <div class="f-group">
          <h4>Категория</h4>
          <div class="rarity-list">
            ${[['all', 'Все', all.length], ['knife', 'Ножи', catCount.knife || 0], ['gloves', 'Перчатки', catCount.gloves || 0], ['weapon', 'Оружие', catCount.weapon || 0]].map(([k, n, c]) =>
              `<div class="f-item ${marketUI.cat === k ? 'on' : ''}" data-c="${k}">${n}<span class="cnt">${c}</span></div>`).join('')}
          </div>
        </div>

        <div class="f-group">
          <h4>Осмотр</h4>
          <div class="rarity-list">
            ${G.data.wear.map(w => `<div class="f-item ${marketUI.wear === w.code ? 'on' : ''}" data-w="${w.code}"><span class="f-dot" style="background:${w.color};color:${w.color}"></span>${w.ru}<span class="cnt">${w.short}</span></div>`).join('')}
          </div>
        </div>

        <div class="f-group">
          <h4>Дополнительно</h4>
          <div class="f-toggle ${marketUI.st === 'only' ? 'on' : ''}" data-st="only"><span class="f-sw"></span>Только StatTrak™</div>
          <div class="f-toggle ${marketUI.st === 'no' ? 'on' : ''}" data-st="no"><span class="f-sw"></span>Без StatTrak™</div>
          <div class="f-toggle ${marketUI.owned === 'yes' ? 'on' : ''}" data-owned="yes"><span class="f-sw"></span>Есть в инвентаре</div>
          <div class="f-toggle ${marketUI.owned === 'no' ? 'on' : ''}" data-owned="no"><span class="f-sw"></span>Нет в инвентаре</div>
          <div class="f-toggle ${marketUI.trend === 'up' ? 'on' : ''}" data-trend="up"><span class="f-sw"></span>Растёт в цене</div>
          <div class="f-toggle ${marketUI.trend === 'down' ? 'on' : ''}" data-trend="down"><span class="f-sw"></span>Падает в цене</div>
          <div class="f-toggle ${marketUI.floats ? 'on' : ''}" data-floats="1"><span class="f-sw"></span>Только с float</div>
        </div>
      </div>

      <div>
        <div class="toolbar">
          <select class="select" id="m-sort">
            <option value="price-desc">Дорогие</option>
            <option value="price-asc">Дешёвые</option>
            <option value="trend-desc">Растут сильнее</option>
            <option value="trend-asc">Падают сильнее</option>
            <option value="name">По названию</option>
            <option value="rarity">По редкости</option>
            <option value="wear">По quality</option>
          </select>
          <div class="pill">${filtered.length} лотов · ${wearOf(marketUI.wear).short}</div>
          ${active ? `<div class="pill accent">${active} ${plural(active, 'фильтр', 'фильтра', 'фильтров')}</div>` : ''}
        </div>
        ${marketOrdersHtml()}
        <div class="mkt-grid" id="m-grid">
          ${shown.map(it => marketCard(it)).join('') || `<div class="empty-state">Ничего не найдено</div>`}
        </div>
        ${filtered.length > shown.length ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="m-more">Показать ещё ${Math.min(marketUI.per, filtered.length - shown.length)}</button></div>` : ''}
      </div>
    </div>
  `;

  const ms = document.querySelector('#m-sort'); ms.value = marketUI.sort;
  ms.onchange = () => { marketUI.sort = ms.value; marketUI.page = 1; renderMarket(); };

  /* поиск */
  const mq = document.querySelector('#m-q');
  mq.oninput = () => {
    marketUI.q = mq.value; marketUI.page = 1;
    const v = mq.value; renderMarket();
    const n = document.querySelector('#m-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); }
  };

  /* оружие */
  const mw = document.querySelector('#m-weapon');
  if (mw) mw.onchange = () => { marketUI.weapon = mw.value; marketUI.page = 1; renderMarket(); };

  /* цена от/до: сетка перерисовывается сразу (без потери фокуса),
     счётчики и кнопки — после паузы в наборе */
  const minI = document.querySelector('#m-minp');
  const maxI = document.querySelector('#m-maxp');
  let priceTimer = 0;
  const repaintGrid = () => {
    const g = document.querySelector('#m-grid');
    if (!g) return;
    const f = filterMarketItems();
    g.innerHTML = f.slice(0, marketUI.page * marketUI.per).map(marketCard).join('')
      || '<div class="empty-state">Ничего не найдено</div>';
    bindMarketCards();
  };
  const onPriceInput = () => {
    marketUI.minP = minI ? minI.value : marketUI.minP;
    marketUI.maxP = maxI ? maxI.value : marketUI.maxP;
    marketUI.page = 1;
    repaintGrid();
    clearTimeout(priceTimer);
    priceTimer = setTimeout(() => {
      if (!document.querySelector('#p-market')) return;
      const focused = document.activeElement && document.activeElement.id;
      const pos = document.activeElement && document.activeElement.selectionStart;
      renderMarket();
      const n = focused ? document.querySelector('#' + focused) : null;
      if (n && n.focus) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
    }, 700);
  };
  if (minI) minI.oninput = onPriceInput;
  if (maxI) maxI.oninput = onPriceInput;
  if (minI) minI.onchange = onPriceInput;
  if (maxI) maxI.onchange = onPriceInput;

  /* быстрые диапазоны цены */
  box.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => {
    const [a, z] = b.dataset.pr.split(':');
    marketUI.minP = a === '0' ? '' : a;
    marketUI.maxP = z === '0' ? '' : z;
    marketUI.page = 1; renderMarket();
  });

  /* редкость / категория / осмотр */
  box.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { marketUI.rarity = x.dataset.r; marketUI.page = 1; renderMarket(); });
  box.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { marketUI.cat = x.dataset.c; marketUI.page = 1; renderMarket(); });
  box.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { marketUI.wear = x.dataset.w; marketUI.page = 1; renderMarket(); });

  /* переключатели: повторный клик по включённому — выключить */
  box.querySelectorAll('[data-st]').forEach(x => x.onclick = () => {
    marketUI.st = marketUI.st === x.dataset.st ? 'any' : x.dataset.st;
    marketUI.page = 1; renderMarket();
  });
  box.querySelectorAll('[data-owned]').forEach(x => x.onclick = () => {
    marketUI.owned = marketUI.owned === x.dataset.owned ? 'any' : x.dataset.owned;
    marketUI.page = 1; renderMarket();
  });
  box.querySelectorAll('[data-trend]').forEach(x => x.onclick = () => {
    marketUI.trend = marketUI.trend === x.dataset.trend ? 'any' : x.dataset.trend;
    marketUI.page = 1; renderMarket();
  });
  box.querySelectorAll('[data-floats]').forEach(x => x.onclick = () => {
    marketUI.floats = !marketUI.floats; marketUI.page = 1; renderMarket();
  });

  /* сброс всех фильтров */
  const rst = document.querySelector('#m-reset');
  if (rst) rst.onclick = () => {
    marketUI.q = ''; marketUI.rarity = 'all'; marketUI.cat = 'all'; marketUI.weapon = 'all';
    marketUI.st = 'any'; marketUI.minP = ''; marketUI.maxP = ''; marketUI.owned = 'any';
    marketUI.floats = false; marketUI.trend = 'any'; marketUI.page = 1;
    renderMarket();
  };

  const more = document.querySelector('#m-more');
  if (more) more.onclick = () => { marketUI.page++; renderMarket(); };

  bindMarketCards();
}

/* карточки рынка перерисовываются отдельно (фильтр по цене) — вешаем обработчик каждый раз */
function bindMarketCards() {
  document.querySelectorAll('#p-market .mkt-card').forEach(card => {
    card.onclick = () => showItem(card.dataset.id, marketUI.wear, true);
  });
  document.querySelectorAll('#p-market [data-ord-x]').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      if (GameMarket.cancelOrder(b.dataset.ordX)) renderMarket();
    };
  });
  document.querySelectorAll('#p-market [data-ord-open]').forEach(r => {
    r.onclick = () => {
      const o = GameMarket.myOrders().find(x => x.oid === r.dataset.ordOpen);
      if (o) showItem(o.id, o.wear, true, o.st, o.phase, o.pat, o.flt);
    };
  });
}

/* активные лоты и заявки со своей ценой */
function marketOrdersHtml() {
  const list = GameMarket.myOrders();
  if (!list.length) return '';
  const rows = list.map(o => {
    const it = G.items.get(o.id);
    if (!it) return '';
    const rr = rarityOf(it.r);
    const ref = GameMarket.orderRef(o.kind, o.id, o.wear, o.st, o.phase, o.pat, o.flt);
    const sec = GameMarket.waitSeconds(o.kind, o.price, ref);
    const never = !isFinite(sec);
    const isSell = o.kind === 'sell';
    const oit = it;
    return `<div class="ord-row" style="--c:${rr.color}" data-ord-open="${o.oid}">
      <div class="ord-img"><img src="${itemImg(it)}" alt="" decoding="async"></div>
      <div class="ord-body">
        <div class="ord-name">${it.w}${it.s ? ' | ' + it.s : ''}</div>
        <div class="ord-sub">
          <span class="ord-tag ${isSell ? 'sell' : 'buy'}">${isSell ? 'Лот' : 'Заявка'}</span>
          ${o.wear ? `<span>${wearOf(o.wear).short}</span>` : ''}
          ${o.st ? '<span style="color:#ff8a4c">ST</span>' : ''}
          ${o.phase ? `<span>${o.phase}</span>` : ''}
          ${o.pat != null || o.flt != null ? `<span class="pat-line">${patBadge(oit, o.wear, o.flt, o.pat, o.phase)}</span>` : ''}
          <span>×${o.count}</span>
        </div>
      </div>
      <div class="ord-right">
        <div class="ord-price">${fmt(o.price)} ₽</div>
        <div class="ord-wait">${never ? 'не купят: цена далеко от рынка' : 'ждать ' + GameMarket.waitText(sec)}</div>
      </div>
      <button class="ord-x" data-ord-x="${o.oid}" title="Снять">${ISVG('cross')}</button>
    </div>`;
  }).join('');

  const sells = list.filter(o => o.kind === 'sell').length;
  const buys = list.length - sells;

  return `<div class="ord-box">
    <div class="ord-head">
      <h4>Твои заявки <span>${list.length}</span></h4>
      <div class="ord-tot">
        ${sells ? `<span>лотов: ${sells}</span>` : ''}
        ${buys ? `<span>покупок: ${buys}</span>` : ''}
      </div>
    </div>
    <div class="ord-list">${rows}</div>
  </div>`;
}

function filterMarketItems() {
  const q = marketUI.q.trim().toLowerCase();
  const minP = parseFloat(String(marketUI.minP).replace(/[^\d.]/g, '')) || 0;
  const maxP = parseFloat(String(marketUI.maxP).replace(/[^\d.]/g, '')) || 0;
  const w = marketUI.wear;
  let list = G.itemList.filter(it => {
    if (it.nm) return false;
    if (marketUI.rarity !== 'all' && it.r !== marketUI.rarity) return false;
    if (marketUI.cat !== 'all' && it.c !== marketUI.cat) return false;
    if (marketUI.weapon !== 'all' && it.w !== marketUI.weapon) return false;
    if (marketUI.st === 'only' && !it.st) return false;
    if (marketUI.st === 'no' && it.st) return false;
    if (q && !nameHay(it).includes(q)) return false;
    if (marketUI.owned === 'yes' && ownedCountOf(it.id) < 1) return false;
    if (marketUI.owned === 'no' && ownedCountOf(it.id) > 0) return false;
    if (marketUI.floats && !(it.fmin > 0 || it.fmax > 0)) return false;
    const price = priceOfEx(it, w, false, null);
    if (minP && price < minP) return false;
    if (maxP && price > maxP) return false;
    if (marketUI.trend === 'up' && GameMarket.marketTrend(it.id) < 0) return false;
    if (marketUI.trend === 'down' && GameMarket.marketTrend(it.id) > 0) return false;
    return true;
  });
  const price = it => priceOfEx(it, w, false, null);
  const sorters = {
    'price-desc': (a, b) => price(b) - price(a),
    'price-asc': (a, b) => price(a) - price(b),
    'trend-desc': (a, b) => GameMarket.marketTrend(b.id) - GameMarket.marketTrend(a.id),
    'trend-asc': (a, b) => GameMarket.marketTrend(a.id) - GameMarket.marketTrend(b.id),
    'name': (a, b) => (a.w + a.s).localeCompare(b.w + b.s, 'ru'),
    'rarity': (a, b) => (rarityOf(b.r).ord - rarityOf(a.r).ord) || price(b) - price(a),
    'wear': (a, b) => (b.fmin || 0) - (a.fmin || 0),
  };
  list.sort(sorters[marketUI.sort] || sorters['price-desc']);
  return list;
}

function marketCard(it) {
  const rr = rarityOf(it.r);
  const p = priceOfEx(it, marketUI.wear, false, null);
  const tr = GameMarket.marketTrend(it.id);
  const owned = ownedCountOf(it.id);
  return `<div class="mkt-card" style="--c:${rr.color}" data-id="${it.id}">
    ${owned ? `<div class="mkt-own">×${owned}</div>` : ''}
    <div class="mkt-img"><img src="${itemImg(it)}" alt="" decoding="async"></div>
    <div class="mkt-w">${it.w}</div>
    <div class="mkt-s">${it.s}</div>
    <div class="mkt-row">
      <div class="mkt-price">${fmt(p)} ₽</div>
      <div class="mkt-chg ${tr >= 0 ? 'up' : 'down'}">${tr >= 0 ? '+' : ''}${tr.toFixed(1)}%</div>
    </div>
  </div>`;
}

function ownedCountOf(id) {
  let n = 0;
  for (const k in G.state.inv) {
    if (parseKey(k).id === id) n += G.state.inv[k];
  }
  return n;
}

/* =========================================================
   КАТАЛОГ СКИНОВ
   ========================================================= */
const skinsUI = { q: '', cat: 'all', rarity: 'all', page: 1, per: 80 };

function renderSkins() {
  const box = document.querySelector('#p-skins');
  const q = skinsUI.q.trim().toLowerCase();
  let list = G.itemList.filter(it => {
    if (skinsUI.cat !== 'all' && it.c !== skinsUI.cat) return false;
    if (skinsUI.rarity !== 'all' && it.r !== skinsUI.rarity) return false;
    if (q && !nameHay(it).includes(q)) return false;
    return true;
  }).sort((a, b) => rarityOf(b.r).ord - rarityOf(a.r).ord || b.p - a.p);
  const shown = list.slice(0, skinsUI.page * skinsUI.per);

  box.innerHTML = `
    <div class="toolbar">
      <div class="search" style="max-width:380px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="s-q" placeholder="Поиск скина" value="${skinsUI.q}">
      </div>
      <div class="seg" id="s-cat">
        ${[['all', 'Все'], ['weapon', 'Оружие'], ['knife', 'Ножи'], ['gloves', 'Перчатки']].map(([k, n]) => `<button data-c="${k}" class="${skinsUI.cat === k ? 'on' : ''}">${n}</button>`).join('')}
      </div>
      <div class="pill">${list.length} ${plural(list.length, 'скин', 'скина', 'скинов')}</div>
    </div>
    <div class="chips" id="s-rar">
      <div class="chip ${skinsUI.rarity === 'all' ? 'on' : ''}" data-r="all">Все редкости</div>
      ${RAR_LIST.map(r => {
        const rr = rarityOf(r);
        return `<div class="chip ${skinsUI.rarity === r ? 'on' : ''}" data-r="${r}" style="${skinsUI.rarity === r ? '' : 'color:' + rr.color}">${rr.ru}</div>`;
      }).join('')}
    </div>
    <div class="skins-grid">
      ${shown.map(it => {
        const rr = rarityOf(it.r);
        return `<div class="skin-tile" style="--c:${rr.color}" data-id="${it.id}">
          <img src="${itemImg(it)}" alt="" decoding="async">
          <div class="w">${it.w}</div>
          <div class="s">${it.s}</div>
          <div class="p">${fmt(priceOfEx(it, 'FT', false, null))} ₽</div>
        </div>`;
      }).join('') || `<div class="empty-state">Ничего не найдено</div>`}
    </div>
    ${list.length > shown.length ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="s-more">Показать ещё</button></div>` : ''}
  `;

  const sq = document.querySelector('#s-q');
  sq.oninput = () => { skinsUI.q = sq.value; skinsUI.page = 1; const v = sq.value; renderSkins(); const n = document.querySelector('#s-q'); n.focus(); n.setSelectionRange(v.length, v.length); };
  box.querySelectorAll('#s-cat button').forEach(b => b.onclick = () => { skinsUI.cat = b.dataset.c; skinsUI.page = 1; renderSkins(); });
  box.querySelectorAll('#s-rar .chip').forEach(b => b.onclick = () => { skinsUI.rarity = b.dataset.r; skinsUI.page = 1; renderSkins(); });
  const more = document.querySelector('#s-more');
  if (more) more.onclick = () => { skinsUI.page++; renderSkins(); };
  box.querySelectorAll('.skin-tile').forEach(t => t.onclick = () => showItem(t.dataset.id, 'FT', true));
}

/* =========================================================
   НАКЛЕЙКИ
   ========================================================= */
const stkUI = { q: '', type: 'all', tab: 'catalog', target: null, page: 1, per: 60 };

function renderStickers() {
  const box = document.querySelector('#p-stickers');
  if (!G.stickers.length) {
    box.innerHTML = `<div class="empty-state" style="padding:60px">Наклейки не загружены</div>`;
    return;
  }
  const q = stkUI.q.trim().toLowerCase();
  const own = stickerEntries();
  const types = [...new Set(G.stickers.map(s => s.tru))];

  let list, total;
  if (stkUI.tab === 'own') {
    list = own.filter(e => !q || e.st.n.toLowerCase().includes(q) || (e.st.tour || '').toLowerCase().includes(q));
    total = list.length;
  } else {
    let all = G.stickers.filter(s => {
      if (stkUI.type !== 'all' && s.tru !== stkUI.type) return false;
      if (q && !(s.n + ' ' + (s.tour || '')).toLowerCase().includes(q)) return false;
      return true;
    });
    all.sort((a, b) => b.p - a.p);
    total = all.length;
    list = all.slice(0, stkUI.page * stkUI.per);
  }

  const target = stkUI.target;
  const targetHtml = target ? `
    <div class="stk-target">
      <div class="stk-target-visual" id="stk-preview"></div>
      <div class="stk-target-info">
        <div class="lbl">Наклеиваю на</div>
        <div class="nm">${target.it.w}${target.it.s ? ' | ' + target.it.s : ''}</div>
        <div class="wt">${wearOf(target.wear).short}${target.st ? ' · StatTrak™' : ''}${target.pat != null || target.flt != null ? ' · ' + patText(target.it, target.wear, target.flt, target.pat, target.phase) : ''} · ${fmtMoney(priceOfEx(target.it, target.wear, target.st, target.phase, target.pat, target.flt))}</div>
        <div class="muted" style="font-size:11px;margin-top:8px">${stickerInvCount()
          ? (stkUI.tab === 'own' ? 'Выбери наклейку ниже — она сразу появится на оружии' : 'Купи наклейку — она сразу ляжет на этот скин')
          : 'Сначала купи наклейку в каталоге'}</div>
        ${stickerInvCount() ? '' : `<button class="btn primary" style="margin-top:10px;padding:6px 14px;font-size:11.5px" id="stk-go-cat">Открыть каталог</button>`}
        <button class="btn ghost" style="margin-top:10px;padding:6px 12px;font-size:11.5px" id="stk-untarget">Отменить выбор</button>
      </div>
    </div>` : `
    <div class="stk-hint">
      <svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
      Выбери скин во вкладке «Применить», чтобы увидеть, как ляжет наклейка
    </div>`;

  box.innerHTML = `
    <div class="stk-head">
      <div class="seg" id="stk-tabs">
        <button data-t="catalog" class="${stkUI.tab === 'catalog' ? 'on' : ''}">Каталог (${G.stickers.length})</button>
        <button data-t="own" class="${stkUI.tab === 'own' ? 'on' : ''}">Мои наклейки (${stickerInvCount()})</button>
        <button data-t="apply" class="${stkUI.tab === 'apply' ? 'on' : ''}">Применить</button>
      </div>
      <div class="stk-stats">
        <div class="stk-stat"><span>В коллекции</span><b>${stickerInvCount()}</b></div>
        <div class="stk-stat"><span>Стоимость</span><b class="gold">${fmtMoney(stickerInvValue())}</b></div>
      </div>
    </div>

    ${stkUI.tab === 'apply' ? renderStickerApply() : `
      ${stkUI.tab === 'catalog' ? shopDiscountBanner() : ''}
      ${targetHtml}
      <div class="toolbar" style="margin-top:14px">
        <div class="search" style="max-width:360px">
          <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
          <input id="stk-q" placeholder="Поиск: команда, игрок, турнир" value="${stkUI.q}">
        </div>
        ${stkUI.tab === 'catalog' ? `<select class="select" id="stk-type">
          <option value="all">Все типы</option>
          ${types.map(t => `<option value="${t}" ${stkUI.type === t ? 'selected' : ''}>${STK_KIND_RU[t] || t}</option>`).join('')}
        </select>` : ''}
        <div class="pill">${total} ${stickersWord(total)}</div>
      </div>
      ${list.length ? `<div class="stk-grid" id="stk-grid">
        ${list.map(e => stkTile(e)).join('')}
      </div>` : `<div class="empty-state" style="padding:50px">
        ${stkUI.tab === 'own' ? 'У тебя пока нет наклеек' : 'Ничего не найдено'}
        ${stkUI.tab === 'own' ? `<div style="margin-top:14px"><button class="btn primary stk-cat-btn" id="stk-go-cat-empty">Открыть каталог</button></div>` : ''}
      </div>`}
      ${list.length && list.length < total ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="stk-more">Показать ещё</button></div>` : ''}
    `}
  `;

  document.querySelectorAll('#stk-tabs button').forEach(b => b.onclick = () => {
    stkUI.tab = b.dataset.t; stkUI.page = 1; renderStickers();
  });

  const sq = document.querySelector('#stk-q');
  if (sq) sq.oninput = () => {
    stkUI.q = sq.value; stkUI.page = 1;
    const v = sq.value; renderStickers();
    const n = document.querySelector('#stk-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); }
  };
  const sel = document.querySelector('#stk-type');
  if (sel) sel.onchange = () => { stkUI.type = sel.value; stkUI.page = 1; renderStickers(); };
  const more = document.querySelector('#stk-more');
  if (more) more.onclick = () => { stkUI.page++; renderStickers(); };
  ['#stk-go-cat', '#stk-go-cat-empty'].forEach(s => {
    const b = document.querySelector(s);
    if (b) b.onclick = () => { stkUI.tab = 'catalog'; stkUI.page = 1; stkUI.q = ''; renderStickers(); };
  });
  const unt = document.querySelector('#stk-untarget');
  if (unt) unt.onclick = () => { stkUI.target = null; renderStickers(); };

  box.querySelectorAll('.stk-tile').forEach(t => {
    t.onclick = () => onStickerClick(t.dataset.id, t.dataset.k || null);
  });

  if (stkUI.tab === 'apply') bindStickerApply();
  else if (target) drawStickerPreview();
}

function stkTile(e) {
  const own = e.count != null;
  const s = own ? e.st : e;
  const count = own ? e.count : (G.state.stickerInv[s.id] || 0);
  const canApply = stkUI.target && count > 0;
  const foot = canApply
    ? `<span class="stk-apply">Наклеить</span>`
    : (own ? '' : (count ? `<span class="stk-owned">В коллекции</span>` : ''));
  return `<div class="stk-tile ${canApply ? 'can-apply' : ''}" data-id="${s.id}" data-k="${own ? e.k || '' : ''}" title="${s.n}">
    ${count ? `<div class="stk-cnt">×${count}</div>` : ''}
    <div class="stk-img"><img src="assets/img/${s.img}" alt="" decoding="async"></div>
    <div class="stk-nm">${stkNameRu(s)}</div>
    <div class="stk-meta">${STK_KIND_RU[s.tru] || s.tru}${s.tour ? ' · ' + s.tour : ''}</div>
    <div class="stk-foot">
      <span class="stk-price">${own ? fmt(s.p) + ' ₽' : shopPriceHtml(s.p, false, true) + ' ₽'}</span>
      ${foot}
    </div>
  </div>`;
}

function onStickerClick(id, k) {
  const s = G.stickerMap.get(id);
  if (!s) return;
  if (stkUI.target && G.state.stickerInv[id] > 0) {
    applyStickerToTarget(id);
    return;
  }
  showStickerDetail(s);
}

/* превью: оружие + наклейки поверх */
function drawStickerPreview(highlightId) {
  const host = document.querySelector('#stk-preview');
  const t = stkUI.target;
  if (!host || !t) return;
  const rr = rarityOf(t.it.r);
  const list = appliedStickers(t.k);
  host.innerHTML = `
    <div class="stk-gun" style="--c:${rr.color}">
      <img src="${itemImg(t.it)}" alt="">
      <div class="stk-overlay">
        ${list.map(a => `<img class="stk-on-gun" src="assets/img/${a.st.img}" alt=""
          style="left:${a.x}%;top:${a.y}%;transform:translate(-50%,-50%) rotate(${a.rot}deg) scale(${a.scale || 1})"
          title="${a.st.n}">`).join('')}
      </div>
    </div>
    <div class="stk-gun-meta">
      <b>${t.it.w}${t.it.s ? ' | ' + t.it.s : ''}</b>
      <span>${list.length ? list.length + ' ' + stickersWord(list.length) + ' · ' + fmtMoney(appliedValue(t.k)) : 'Наклеек нет'}</span>
    </div>`;
}

function applyStickerToTarget(id) {
  const s = G.stickerMap.get(id);
  const t = stkUI.target;
  if (!s || !t) return;
  // максимум 4 наклейки (как в CS2) — но по слотам
  const slots = [
    { x: 41, y: 43, rot: -4, scale: 1 },
    { x: 59, y: 40, rot: 5, scale: 1 },
    { x: 46, y: 58, rot: -2, scale: .92 },
    { x: 62, y: 60, rot: 7, scale: .92 },
  ];
  const cur = G.state.applied[t.k] || [];
  if (cur.length >= 4) {
    toast('Уже 4 наклейки', 'Больше на один скин не клеится', 'bad');
    return;
  }
  const slot = slots[cur.length];
  const rm = removeStickerEx(id, 1);
  if (!rm) { toast('Наклейка не найдена', '', 'bad'); return; }
  /* ограниченная наклейка, наклеенная на скин, делает и скин ограниченным */
  if (rm.boundUsed > 0) boundAdd('inv', t.k, 1);
  cur.push({ id, x: slot.x, y: slot.y, rot: slot.rot, scale: slot.scale, wear: 0 });
  G.state.applied[t.k] = cur;
  G.state.stats.stickersApplied = (G.state.stats.stickersApplied || 0) + 1;
  saveGame();
  Audio2.click();
  toast('Наклейка наклеена', s.n, 'good');
  if (window.GameAch) window.GameAch.sync();
  renderStickers();
}

/* русское описание наклейки вместо обрезанного английского текста из API */
const STK_EFF_RU = {
  Holo: 'Голографическая', Foil: 'Фольгированная', Gold: 'Золотая',
  Glitter: 'С блёстками', Lenticular: 'Лентикулярная', Embroidered: 'Вышитая',
  Other: 'Особая',
};
const STK_KIND_RU = {
  Team: 'Командная наклейка', Autograph: 'Автограф игрока',
  'Событие': 'Наклейка события', 'Другая': 'Особые наклейки', 'Наклейка': 'Обычная наклейка',
};

function stkDescRu(s) {
  const kind = STK_KIND_RU[s.tru] || 'Наклейка';
  const eff = (STK_EFF_RU[s.eff] || '').toLowerCase();
  const head = [kind, eff].filter(Boolean).join(' ');
  const tour = s.tour ? ` с турнира <b>${s.tour}</b>` : '';
  const lines = [`${head[0].toUpperCase() + head.slice(1)}${tour}.`];
  lines.push('Клеится на любое оружие из инвентаря — до 4 наклеек на один скин. Соскобленная наклейка выглядит более потёртой.');
  return lines.join(' ');
}

/* эффект наклейки по-русски: Holo → Голография, Foil, Ranked → Фольга, с рейтингом */
function stkEffRu(eff) {
  if (!eff) return '';
  return eff.split(',').map(p => {
    const k = p.trim();
    const map = {
      Holo: 'Голография', Foil: 'Фольга', Gold: 'Золото', Glitter: 'Блёстки',
      Lenticular: 'Лентикуляр', Embroidered: 'Вышивка', Ranked: 'с рейтингом',
      Other: 'Особая',
    };
    return map[k] || k;
  }).join(', ');
}

/* название наклейки: переводим только маркеры эффектов, имена команд/игроков оставляем */
function stkNameRu(s) {
  return s.n.replace(/^Sticker \| /, '')
    .replace(/\((Holo|Foil|Gold|Glitter|Lenticular|Embroidered|Ranked|Other)(,\s*(Ranked))?\)/g, (m, a, b) =>
      '(' + stkEffRu(b ? a + ', Ranked' : a) + ')');
}

function showStickerDetail(s) {
  const count = G.state.stickerInv[s.id] || 0;
  const ov = document.querySelector('#ov-sticker');
  const canApply = !!stkUI.target;
  document.querySelector('#stk-detail').innerHTML = `
    <div class="stk-d-head">
      <div class="stk-d-img"><img src="assets/img/${s.img}" alt=""></div>
      <div>
        <h2>${stkNameRu(s)}</h2>
        <div class="muted" style="font-size:12px;margin-top:4px">${STK_KIND_RU[s.tru] || s.tru}${s.tour ? ' · ' + s.tour : ''}</div>
        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
          <span class="pill" style="color:${s.col};border-color:${s.col}55;background:${s.col}14">${stkEffRu(s.eff) || s.t}</span>
          ${count ? `<span class="pill" style="color:var(--green);border-color:rgba(47,209,107,.4)">В коллекции: ${count}</span>` : ''}
        </div>
      </div>
      <button class="icon-btn" data-close="ov-sticker">${ISVG('cross')}</button>
    </div>
    <div class="stk-d-body">
      <div class="stk-d-price">${shopPriceHtml(s.p, true)}</div>
      ${`<p class="muted" style="font-size:11.5px;line-height:1.6;margin-top:8px">${stkDescRu(s)}</p>`}
      <div class="stk-d-actions">
        <button class="btn primary" id="stk-buy">${canApply ? 'Купить и наклеить' : 'Купить'} · ${fmtMoney(shopUnitPrice(s.p))}</button>
        ${count ? `<button class="btn ghost" id="stk-sell">Продать · ${fmtMoney(Math.round(s.p * 0.75))}</button>` : ''}
      </div>
    </div>`;
  document.querySelector('#stk-buy').onclick = () => {
    buyStickerFlow(s, canApply);
  };
  const sellBtn = document.querySelector('#stk-sell');
  if (sellBtn) sellBtn.onclick = () => {
    const rm = removeStickerEx(s.id, 1);
    if (!rm) return;
    const sellSum = Math.round(s.p * 0.75);
    addMoney(sellSum, rm.boundUsed > 0 ? sellSum : 0);
    G.state.stats.earned += sellSum;
    saveGame(); Audio2.click();
    toast('Наклейка продана', '+' + fmtMoney(sellSum), 'good');
    closeOverlay('ov-sticker'); renderStickers();
  };
  document.querySelectorAll('#ov-sticker [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-sticker'));
  openOverlay('ov-sticker');
}

/* покупка наклеек пачкой */
function buyStickerFlow(s, canApply) {
  closeOverlay('ov-sticker');
  const unit = shopUnitPrice(s.p);
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: 'Сколько наклеек купить?',
    info: `<b style="color:#fff">${stkNameRu(s)}</b><br>${shopPriceHtml(s.p, true)} за штуку${canApply ? '<br><span style="color:#2fd16b">Одна сразу ляжет на скин</span>' : ''}`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = unit * n;
      const pay = spendMoneyEx(total);
      if (!pay) return;
      addSticker(s.id, n);
      const bq = boundUnits(n, unit, pay.boundUsed);
      if (bq) boundAdd('stickers', s.id, bq);
      saveGame(); Audio2.click();
      incTask('buy', n);
      if (canApply) {
        const t = stkUI.target;
        if (G.state.stickerInv[s.id] > 0) applyStickerToTarget(s.id);
        toast('Наклейка наклеена', `${stkNameRu(s)} → ${t ? t.it.w : ''}`, 'good');
      } else {
        toast(`Куплено ×${n}`, `${stkNameRu(s)} · −${fmtMoney(total)}`, 'good');
        renderStickers();
      }
      updateHeaderStats(); updateNavBadges();
      if (window.GameAch) window.GameAch.sync();
    },
  });
}

/* вкладка «Применить»: выбрать скин из инвентаря */
function renderStickerApply() {
  const entries = invEntries().filter(e => e.it.c === 'weapon');
  const t = stkUI.target;
  return `
    ${t ? `<div class="stk-target">
      <div class="stk-target-visual" id="stk-preview"></div>
      <div class="stk-target-info">
        <div class="lbl">Наклеиваю на</div>
        <div class="nm">${t.it.w}${t.it.s ? ' | ' + t.it.s : ''}</div>
        <div class="wt">${wearOf(t.wear).short}${t.st ? ' · StatTrak™' : ''}</div>
        <div class="muted" style="font-size:11px;margin-top:8px">${stickerInvCount() ? 'Перейди во вкладку «Мои наклейки» и выбери наклейку' : 'Сначала купи наклейку в каталоге'}</div>
        ${stickerInvCount() ? '' : `<button class="btn primary" style="margin-top:10px;padding:6px 14px;font-size:11.5px" id="stk-go-cat">В каталог наклеек</button>`}
      </div>
    </div>
    <div class="stk-applied-list">
      ${(G.state.applied[t.k] || []).map((a, i) => {
        const st = G.stickerMap.get(a.id);
        return `<div class="stk-applied-row">
          <img src="assets/img/${st.img}" alt="">
          <div class="n">${stkNameRu(st)}</div>
          <div class="p">${fmtMoney(st.p)}</div>
          <button class="btn ghost" style="padding:5px 10px;font-size:11px" data-remove="${i}">Снять</button>
        </div>`;
      }).join('') || `<div class="muted" style="font-size:12px;margin-top:10px">На этом скине пока нет наклеек</div>`}
    </div>` : ''}
    <div class="section-title" style="margin:18px 0 12px"><h2 style="font-size:14px">Выбери скин</h2><span class="muted" style="font-size:11.5px">${entries.length} в инвентаре</span></div>
    <div class="stk-gun-grid">
      ${entries.map(e => {
        const rr = rarityOf(e.it.r);
        const cnt = (G.state.applied[e.k] || []).length;
        return `<div class="stk-gun-tile ${t && t.k === e.k ? 'sel' : ''}" style="--c:${rr.color}" data-gk="${encodeURIComponent(e.k)}">
          <img src="${itemImg(e.it)}" alt="" decoding="async">
          <div class="w">${e.it.w}</div>
          <div class="s">${e.it.s}</div>
          <div class="f">${wearOf(e.wear).short}${cnt ? ` · ${cnt} накл.` : ''}</div>
        </div>`;
      }).join('') || `<div class="empty-state" style="padding:40px">В инвентаре нет оружия — открой кейс</div>`}
    </div>`;
}

function bindStickerApply() {
  const pv = document.querySelector('#stk-preview');
  if (pv) drawStickerPreview();
  document.querySelectorAll('[data-gk]').forEach(el => el.onclick = () => {
    const k = decodeURIComponent(el.dataset.gk);
    const p = parseKey(k);
    stkUI.target = { k, ...p, it: G.items.get(p.id) };
    stkUI.tab = 'own';
    renderStickers();
  });
  document.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
    const t = stkUI.target;
    if (!t) return;
    const arr = G.state.applied[t.k] || [];
    const idx = +b.dataset.remove;
    const rm = arr.splice(idx, 1)[0];
    if (rm) addSticker(rm.id, 1, boundCount('inv', t.k) > 0);
    if (!arr.length) delete G.state.applied[t.k];
    saveGame();
    toast('Наклейка снята', '', 'good');
    renderStickers();
  });
}

/* =========================================================
   ПОКУПКА НЕСКОЛЬКИХ ШТУК (общая модалка)
   ========================================================= */
let qtyState = { title: '', info: '', unit: 0, qty: 1, max: 999, onBuy: null, total: null };

function askQty(opts) {
  qtyState = {
    title: opts.title || 'Сколько купить?',
    info: opts.info || '',
    unit: opts.unit || 0,
    qty: 1,
    max: opts.max || 999,
    onBuy: opts.onBuy,
    total: opts.total || null,   // своя функция подсчёта суммы (для набора «кейс+ключ»)
  };
  const t = document.querySelector('#qty-title');
  if (t) t.textContent = qtyState.title;
  const i = document.querySelector('#qty-info');
  if (i) i.innerHTML = qtyState.info;

  const presets = document.querySelector('#qty-presets');
  presets.innerHTML = [1, 5, 10, 25].filter(n => n <= qtyState.max)
    .map(n => `<button class="btn ghost" data-qty="${n}">${n}</button>`).join('');

  const inp = document.querySelector('#qty-input');
  inp.max = String(qtyState.max);
  inp.value = '1';

  const paint = () => {
    const el = document.querySelector('#qty-total');
    const sum = qtyState.total ? qtyState.total(qtyState.qty) : qtyState.unit * qtyState.qty;
    el.innerHTML = `Итого: <b>${fmtMoney(sum)}</b>`;
    document.querySelector('#qty-input').value = String(qtyState.qty);
    document.querySelector('#qty-buy').disabled = qtyState.qty < 1 || qtyState.qty > qtyState.max;
  };
  qtyState.paint = paint;

  inp.oninput = () => {
    qtyState.qty = clamp(parseInt(inp.value) || 1, 1, qtyState.max);
    paint();
  };
  document.querySelector('#qty-minus').onclick = () => { qtyState.qty = clamp(qtyState.qty - 1, 1, qtyState.max); paint(); };
  document.querySelector('#qty-plus').onclick = () => { qtyState.qty = clamp(qtyState.qty + 1, 1, qtyState.max); paint(); };
  presets.querySelectorAll('[data-qty]').forEach(b => b.onclick = () => {
    qtyState.qty = clamp(+b.dataset.qty, 1, qtyState.max); paint();
  });
  document.querySelector('#qty-buy').onclick = () => {
    const n = qtyState.qty;
    closeOverlay('ov-qty');
    if (qtyState.onBuy) qtyState.onBuy(n);
  };
  paint();
  openOverlay('ov-qty');
}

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
  ['agent', 'Агенты'],
  ['graffiti', 'Граффити'],
  ['patch', 'Нашивки'],
  ['pin', 'Значки'],
  ['music', 'Музыка'],
];

const CONTAINER_TABS_RU = {
  souvenir: 'Сувенирный набор', sticker: 'Стикер-капсула', graffiti: 'Граффити-бокс',
  patch: 'Набор нашивок', pin: 'Набор значков', music: 'Музыкальный бокс',
  agent: 'Набор агентов',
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
  const ag = G.agentMap.get(id);
  if (ag) {
    return {
      kind: 'agent', id, img: 'assets/img/' + ag.img, name: ag.n,
      price: ag.p, color: ag.col, sub: `${ag.rar} · агент`,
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
    ${shopDiscountBanner()}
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
          <div class="cap-img"><img src="assets/img/${c.img}" alt="" decoding="async"></div>
          <div class="cap-name">${c.n}</div>
          <div class="cap-sub">${containerCount(c)} ${plural(containerCount(c), 'предмет', 'предмета', 'предметов')}${c.date ? ' · ' + String(c.date).split('/')[0] : ''}</div>
          <div class="cap-foot">
            <div class="case-price"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.6 8.4h4.8M9.6 11.2h4.8M12 8.4v7.2" stroke-linecap="round"/></svg>${shopPriceHtml(c.p, false, true)} ₽</div>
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
  const unit = shopUnitPrice(c.p);
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: 'Сколько купить?',
    info: `<b style="color:#fff">${c.n}</b> · ${shopPriceHtml(c.p, true)} за штуку`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = unit * n;
      const pay = spendMoneyEx(total);
      if (!pay) return;
      G.state.capsuleStock[id] = (G.state.capsuleStock[id] || 0) + n;
      const bq = boundUnits(n, unit, pay.boundUsed);
      if (bq) boundAdd('capsules', id, bq);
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
  if (openBusy) return;
  const have = G.state.capsuleStock[id] || 0;
  if (have < 1) {
    /* раньше здесь молча покупался один набор и сразу вскрывался —
       из-за этого казалось, что «Купить» = «Открыть».
       Теперь просто открываем выбор количества для покупки. */
    toast('Набора нет в запасе', 'Выбери, сколько купить', 'bad');
    buyCapsuleFlow(id);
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

/* выдача награды в нужный инвентарь; bound — из ограниченного контейнера */
function contGive(drop, bound) {
  const s = G.state;
  if (drop.kind === 'skin') {
    const w = GameMarket.rollWearFor(drop.it);
    const gp = window.GamePatterns;
    const pat = gp ? gp.rollTemplate() : null;
    const phase = gp ? gp.rollPhase(drop.it) : null;
    const flt = gp ? gp.rollFloat(drop.it, w.wear) : null;
    addItem(drop.id, w.wear, false, phase, pat, flt, bound);
    drop.pat = pat; drop.phase = phase; drop.flt = flt;
    return w.wear;
  }
  if (drop.kind === 'sticker') { addSticker(drop.id, 1, bound); return null; }
  if (drop.kind === 'music') { addStock('music', drop.id, 1, bound); return null; }
  if (drop.kind === 'agent') { addStock('agents', drop.id, 1, bound); return null; }
  addMisc(drop.id, 1, bound);
  return null;
}

/* ---------- анимация прокрутки (общая для кейсов и капсул) ----------
   Длительность одна для всех: и одиночная лента, и пачка из 10 крутятся
   одинаково долго — раньше каждая следующая лента ехала дольше и это
   выглядело рвано. */
const REEL_DUR = 6800;

function runReelOpen(cfg) {
  const gen = openGen;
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
    const dur = REEL_DUR;
    const start = performance.now();

    const state = { done: false };
    state.finalize = () => {
      if (state.done) return;
      state.done = true;
      if (gen !== openGen) return;
      track.style.transform = `translateX(${targetX}px)`;
      const winCard = track.children[winIndex];
      if (winCard) winCard.classList.add('win');
      finished++;
      if (finished >= winners.length) setTimeout(() => { if (gen === openGen) cfg.onDone(); }, 650);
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
    <img src="${it.img}" alt="" decoding="async">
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
  if (openBusy) { closeOverlay('ov-pack'); return; }
  openBusy = true;
  const gen = openGen;

  /* сначала выдаём всё, чтобы сейв был консистентен;
     ограниченные контейнеры списываются первыми — их дропы тоже ограничены */
  const rmCaps = takeStock('capsules', id, n);
  const dropBound = !!(rmCaps && rmCaps.boundUsed > 0);

  const drops = [];
  for (let i = 0; i < n; i++) {
    let d = null;
    for (let t = 0; t < 8 && !d; t++) d = contRoll(c);
    if (!d) continue;
    d.wearGot = contGive(d, dropBound);
    drops.push(d);
  }
  if (!drops.length) { toast('В наборе нет предметов', '', 'bad'); openBusy = false; return; }

  G.state.stats.opened += drops.length;
  G.state.stats.capsulesOpened = (G.state.stats.capsulesOpened || 0) + drops.length;
  G.state.stats.miscBought = G.state.stats.miscBought || 0;
  addXP(6 * drops.length);
  if (window.GameAch) window.GameAch.sync(true);
  saveGame();
  updateHeaderStats(); updateNavBadges();

  const best = drops.slice().sort((a, b) => b.price - a.price)[0];

  const showResults = () => {
    openBusy = false;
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
        ${d.kind === 'skin' && d.it && (d.pat != null || d.flt != null) ? `<div class="pat-line" style="justify-content:center">${patBadge(d.it, d.wearGot, d.flt, d.pat, d.phase)}</div>` : ''}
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
      <div class="pm-case"><img src="assets/img/${c.img}" alt=""><div><h2>${c.n}</h2><p>${items.length} ${plural(items.length, 'предмет', 'предмета', 'предметов')} · ${shopPriceHtml(c.p, true)}${have ? ` · в инвентаре: ${have}` : ''}</p></div></div>
      <button class="icon-btn" data-close="ov-pack">${ISVG('cross')}</button>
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
          <div class="stk-img"><img src="${s.img}" alt="" decoding="async"></div>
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
        <span class="pill" style="color:#ffb020;border-color:#ffb02044">Цена: ${shopPriceHtml(c.p, true)}</span>
      </div>
      <div class="pm-btns">
        <button class="btn ghost" data-close="ov-pack">Закрыть</button>
        <button class="btn ghost" id="pack-buy">Купить${c.p ? ' · ' + fmt(shopUnitPrice(c.p)) : ''}</button>
        <button class="btn primary" id="pack-open">${have ? `Открыть · ${have} шт.` : 'Купить'}</button>
      </div>
    </div>`;

  document.querySelectorAll('#ov-pack [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-pack'));
  document.querySelector('#pack-buy').onclick = () => { closeOverlay('ov-pack'); setTimeout(() => buyCapsuleFlow(id), 120); };
  document.querySelector('#pack-open').onclick = () => {
    closeOverlay('ov-pack');
    /* если в запасе пусто — не открываем, а ведём в покупку */
    if (!(G.state.capsuleStock[id] || 0)) { setTimeout(() => buyCapsuleFlow(id), 120); return; }
    setTimeout(() => openCapsuleFlow(id), 120);
  };

  document.querySelectorAll('#ov-pack [data-cont-item]').forEach(t => t.onclick = () => {
    const sid = t.dataset.contItem;
    const st = G.stickerMap.get(sid);
    if (st) { showStickerDetail(st); return; }
    const it = G.items.get(sid);
    if (it) { showItem(it.id, 'FT', true); return; }
    const mu = G.musicMap.get(sid);
    if (mu) { showMusicDetail(sid); return; }
    const mi = G.miscMap.get(sid);
    if (mi && typeof showMiscDetail === 'function') showMiscDetail(sid);
  });
  openOverlay('ov-pack');
}


/* ---- русские описания агентов и музыки ---- */
const AG_COLL_RU = {
  'Broken Fang Agents': 'агентов «Сломанный клык»',
  'Operation Riptide Agents': 'агентов операции «Рифтайд»',
  'Shattered Web Agents': 'агентов операции «Разбитая сеть»',
};
const AG_COLL_TITLE = {
  'Broken Fang Agents': 'Сломанный клык',
  'Operation Riptide Agents': 'Операция «Рифтайд»',
  'Shattered Web Agents': 'Разбитая сеть',
};

function agentDescRu(a) {
  const side = a.teamRu === 'Террористы' ? 'террорист' : 'боец спецназа';
  const coll = AG_COLL_RU[a.coll] || 'агентов';
  const name = a.n.split(' | ')[0];
  const outfit = a.n.split(' | ')[1];
  const lines = [];
  lines.push(`${name} — ${side} из коллекции ${coll}${outfit ? `, отряд «${outfit}»` : ''}.`);
  lines.push('Модель агента для игры за свою сторону: видна всем в матче и не влияет на баланс.');
  return lines.join(' ');
}

function musicDescRu(m) {
  const lines = [];
  if (m.st) {
    lines.push('StatTrak™-набор: считает официальные MVPs, пока набор надет.');
  } else {
    lines.push('Музыкальный набор заменяет музыку меню, конца раунда и победы в матче.');
  }
  lines.push('Звук слышишь только ты — остальные игроки слышат свой набор.');
  return lines.join(' ');
}

/* =========================================================
   АГЕНТЫ
   ========================================================= */
const agUI = { q: '', team: 'all', sort: 'price-desc' };

function catIcon(c) {
  return c === 'knife' ? ISVG('knife') : c === 'gloves' ? ISVG('gloves') : ISVG('gun');
}

function renderAgents() {
  const box = document.querySelector('#p-agents');
  if (!G.agents.length) {
    box.innerHTML = `<div class="empty-state" style="padding:60px">Агенты не загружены</div>`;
    return;
  }
  const q = agUI.q.trim().toLowerCase();
  let list = G.agents.filter(a => {
    if (agUI.team !== 'all' && a.teamRu !== agUI.team) return false;
    if (q && !(a.n + ' ' + (a.coll || '')).toLowerCase().includes(q)) return false;
    return true;
  });
  const sorters = {
    'price-desc': (a, b) => b.p - a.p,
    'price-asc': (a, b) => a.p - b.p,
    'name': (a, b) => a.n.localeCompare(b.n),
    'rarity': (a, b) => b.ord - a.ord || b.p - a.p,
  };
  list = list.slice().sort(sorters[agUI.sort] || sorters['price-desc']);
  const owned = Object.values(G.state.agentsOwned || {}).reduce((a, b) => a + b, 0);
  const curAva = window.GameAch && G.state.profile.av ? window.GameAch.avaOf(G.state.profile.av) : null;
  const wornAgent = curAva && curAva.agent ? curAva.agent : '';

  box.innerHTML = `
    ${shopDiscountBanner()}
    <div class="toolbar">
      <div class="search" style="max-width:320px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="ag-q" placeholder="Поиск агента или коллекции" value="${agUI.q}">
      </div>
      <div class="seg" id="ag-team">
        ${[['all', 'Все'], ['Террористы', 'Террористы'], ['Спецназ', 'Спецназ']].map(([k, n]) =>
          `<button data-team="${k}" class="${agUI.team === k ? 'on' : ''}">${n}</button>`).join('')}
      </div>
      <select class="select" id="ag-sort">
        <option value="price-desc">Сначала дорогие</option>
        <option value="price-asc">Сначала дешёвые</option>
        <option value="rarity">По редкости</option>
        <option value="name">По названию</option>
      </select>
      <div class="pill">${G.agents.length} ${plural(G.agents.length, 'агент', 'агента', 'агентов')}${owned ? ` · у тебя ${owned}` : ''}</div>
    </div>

    <div class="agent-grid">
      ${list.map(a => {
        const have = G.state.agentsOwned[a.id] || 0;
        const worn = wornAgent === a.id;
        return `<div class="agent-card ${worn ? 'worn' : ''}" style="--c:${a.col}" data-ag="${a.id}">
          ${have ? `<div class="case-have">×${have}</div>` : ''}
          ${worn ? '<div class="agent-worn-tag">на аватаре</div>' : ''}
          <div class="agent-img"><span class="agent-team ${a.teamRu === 'Террористы' ? 't' : 'ct'}">${a.teamRu === 'Террористы' ? 'T' : 'CT'}</span><img src="assets/img/${a.img}" alt="" decoding="async"></div>
          <div class="agent-name">${a.n.split(' | ')[0]}</div>
          <div class="agent-coll">${a.n.split(' | ')[1] || a.coll || ''}</div>
          <div class="agent-rar" style="color:${a.col}">${a.rar}</div>
          <div class="agent-foot">
            <div class="case-price">${shopPriceHtml(a.p, false, true)} ₽</div>
            ${have
              ? `<button class="btn ${worn ? 'ghost' : 'primary'} mini" data-ag-wear="${a.id}">${worn ? 'Надет' : 'Надеть'}</button>`
              : `<button class="btn primary mini" data-ag-buy="${a.id}">Купить</button>`}
          </div>
        </div>`;
      }).join('')}
    </div>
  `;

  const sq = document.querySelector('#ag-q');
  sq.oninput = () => { agUI.q = sq.value; const v = sq.value; renderAgents(); const n = document.querySelector('#ag-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } };
  document.querySelectorAll('#ag-team button').forEach(b => b.onclick = () => { agUI.team = b.dataset.team; renderAgents(); });
  const ss = document.querySelector('#ag-sort');
  ss.value = agUI.sort;
  ss.onchange = () => { agUI.sort = ss.value; renderAgents(); };

  box.querySelectorAll('[data-ag]').forEach(card => card.onclick = e => {
    if (e.target.closest('button')) return;
    showAgentDetail(card.dataset.ag);
  });
  box.querySelectorAll('[data-ag-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyAgentFlow(b.dataset.agBuy);
  });
  /* надеть агента аватаром прямо из каталога */
  box.querySelectorAll('[data-ag-wear]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const A = ACH();
    if (!A) return;
    if (A.setAva(b.dataset.agWear) === false) { toast('Недоступно', 'Этого агента нет в коллекции', 'bad'); return; }
    Audio2.click();
    const a = G.agentMap.get(b.dataset.agWear);
    toast('Агент надет', a ? a.n : '', 'good');
    renderAgents(); renderProfile();
  });
}

function buyAgentFlow(id) {
  const a = G.agentMap.get(id);
  if (!a) return;
  const unit = shopUnitPrice(a.p);
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: 'Сколько агентов купить?',
    info: `<b style="color:#fff">${a.n}</b> · ${shopPriceHtml(a.p, true)} за штуку`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = unit * n;
      const pay = spendMoneyEx(total);
      if (!pay) return;
      G.state.agentsOwned[id] = (G.state.agentsOwned[id] || 0) + n;
      const bq = boundUnits(n, unit, pay.boundUsed);
      if (bq) boundAdd('agents', id, bq);
      saveGame(); Audio2.click();
      toast(`Куплено ×${n}`, `${a.n} · −${fmtMoney(total)}`, 'good');
      incTask('buy', n);
      renderAgents(); updateHeaderStats(); updateNavBadges();
      if (window.GameAch) window.GameAch.sync();
    },
  });
}

function showAgentDetail(id) {
  const a = G.agentMap.get(id);
  if (!a) return;
  const have = G.state.agentsOwned[id] || 0;
  const curAvaD = window.GameAch && G.state.profile.av ? window.GameAch.avaOf(G.state.profile.av) : null;
  const wornDetail = !!(curAvaD && curAvaD.agent === id);
  document.querySelector('#pack-modal').innerHTML = `
    <div class="pm-head">
      <div class="pm-case"><img src="assets/img/${a.img}" style="height:52px"><div><h2>${a.n.split(' | ')[0]}</h2><p>${a.n.split(' | ')[1] || ''}</p></div></div>
      <button class="icon-btn" data-close="ov-pack">${ISVG('cross')}</button>
    </div>
    <div class="pm-body">
      <div class="pack-detail">
        <div class="pack-detail-img"><img src="assets/img/${a.img}" alt=""></div>
        <div class="pack-detail-info">
          <div class="pills">
            <span class="pill" style="color:${a.col};border-color:${a.col}55;background:${a.col}14">${a.rar}</span>
            <span class="pill">${a.teamRu}</span>
            ${a.coll ? `<span class="pill">${AG_COLL_TITLE[a.coll] || a.coll}</span>` : ''}
            ${have ? `<span class="pill" style="color:var(--green);border-color:rgba(47,209,107,.4)">В коллекции: ${have}</span>` : ''}
          </div>
          ${`<p class="muted" style="font-size:11.5px;line-height:1.65;margin-top:10px">${agentDescRu(a)}</p>`}
          <div class="db-p" style="margin-top:14px">${shopPriceHtml(a.p, true)}</div>
        </div>
      </div>
    </div>
    <div class="pm-foot">
      <div class="pm-odds">${have ? 'Агент уже у тебя — можно поставить на аватар' : 'Агент открывает аватар в профиле'}</div>
      <div class="pm-btns">
        <button class="btn ghost" data-close="ov-pack">Закрыть</button>
        ${have ? `<button class="btn primary" id="ag-do-wear">${wornDetail ? 'Надет аватаром' : 'Надеть аватаром'}</button>` : ''}
        <button class="btn ${have ? 'ghost' : 'primary'}" id="ag-do-buy">Купить</button>
      </div>
    </div>`;
  document.querySelectorAll('#ov-pack [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-pack'));
  document.querySelector('#ag-do-buy').onclick = () => { closeOverlay('ov-pack'); setTimeout(() => buyAgentFlow(id), 120); };
  const wearBtn = document.querySelector('#ag-do-wear');
  if (wearBtn) wearBtn.onclick = () => {
    const A = ACH();
    if (A && A.setAva(id) === false) { toast('Недоступно', 'Этого агента нет в коллекции', 'bad'); return; }
    closeOverlay('ov-pack');
    Audio2.click();
    renderProfile();
    toast('Агент надет', a.n, 'good');
    go('profile');
  };
  openOverlay('ov-pack');
}

/* =========================================================
   МУЗЫКАЛЬНЫЕ НАБОРЫ
   ========================================================= */
const muUI = { q: '', st: 'all', sort: 'price-desc', page: 1 };

/* ---------- музыка фоном (мобильная версия) ----------
   На телефоне «Слушать» в разделе «Музыка» ставит набор на фон: он тихо звучит
   на всех страницах, зацикливается и запоминается между запусками.
   Не купленный набор можно просто послушать — как и раньше, плеером с мини-панелью. */
function isMobMusic() { return document.documentElement.classList.contains('mob'); }

function bgMusicSelected(m) {
  const s = G.state && G.state.settings;
  return !!(m && s && s.bg === m.id && musicHave(m.id));
}

function setBgMusic(id, on) {
  const s = G.state.settings;
  if (on) {
    if (!(s.ambientVol > 0)) { s.ambientVol = 30; s.ambient = true; }
    s.bg = id;
    s.nyBgAuto = true;
    if (isNY()) { if (id === NY_MUSIC_ID) delete s.nyBgOff; else s.nyBgOff = true; }
    try { window.GameCore.Ambient.setBg(id); } catch (e) {}
  } else {
    s.bg = '';
    s.nyBgAuto = false;
    if (isNY()) s.nyBgOff = true;
    try { window.GameCore.Ambient.setBg(''); } catch (e) {}
  }
  saveGame();
}

/* нажали ▶/⏸ на наборе: включить/выключить его как фоновую музыку */
function toggleBgMusic(m) {
  const on = bgMusicSelected(m) && Ambient.bgPlaying();
  if (on) { setBgMusic('', false); return false; }
  setBgMusic(m.id, true);
  if (m.id === NY_MUSIC_ID && isNY()) {
    G.state.stats.nyMusic = 1;
    try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  }
  return true;
}

function musicShortName(m) {
  return (m.n || '').replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '');
}

function renderMusic() {
  const box = document.querySelector('#p-music');
  if (!G.music.length) {
    box.innerHTML = `<div class="empty-state" style="padding:60px">Музыкальные наборы не загружены</div>`;
    return;
  }
  const q = muUI.q.trim().toLowerCase();
  let list = G.music.filter(m => {
    if (muUI.st === 'st' && !m.st) return false;
    if (muUI.st === 'normal' && m.st) return false;
    if (q && !m.n.toLowerCase().includes(q)) return false;
    return true;
  });
  const sorters = {
    'price-desc': (a, b) => b.p - a.p,
    'price-asc': (a, b) => a.p - b.p,
    'name': (a, b) => a.n.localeCompare(b.n),
  };
  list = list.slice().sort(sorters[muUI.sort] || sorters['price-desc']);
  /* открытый по статусу Prime-набор показываем первым — чтобы не искать его среди 200+ наборов */
  if (primeTier()) {
    const primeFirst = list.filter(m => m.prime && primeTier() >= (Number(m.prime) || 1));
    if (primeFirst.length) list = primeFirst.concat(list.filter(m => !(m.prime && primeTier() >= (Number(m.prime) || 1))));
  }
  const owned = Object.values(G.state.musicOwned || {}).reduce((a, b) => a + b, 0);
  const shown = list.slice(0, muUI.page * 60);

  box.innerHTML = `
    ${shopDiscountBanner()}
    <div class="toolbar">
      <div class="search" style="max-width:320px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="mu-q" placeholder="Поиск набора" value="${muUI.q}">
      </div>
      <div class="seg" id="mu-st">
        ${[['all', 'Все'], ['normal', 'Обычные'], ['st', 'StatTrak™']].map(([k, n]) =>
          `<button data-st="${k}" class="${muUI.st === k ? 'on' : ''}">${n}</button>`).join('')}
      </div>
      <select class="select" id="mu-sort">
        <option value="price-desc">Сначала дорогие</option>
        <option value="price-asc">Сначала дешёвые</option>
        <option value="name">По названию</option>
      </select>
      <div class="pill">${G.music.length} ${plural(G.music.length, 'набор', 'набора', 'наборов')}${owned ? ` · у тебя ${owned}` : ''}</div>
    </div>

    <div class="music-grid">
      ${shown.map(m => {
        const primeKit = !!m.prime;
        const needTier = Number(m.prime) || 1;
        const primeOk = !primeKit || primeTier() >= needTier;
        const have = G.state.musicOwned[m.id] || 0;
        const freeNow = m.id === NY_MUSIC_ID && isNY();
        /* на телефоне купленный (или бесплатный новогодний / Prime) набор включается фоном */
        const bgMode = isMobMusic() && musicHave(m.id);
        const playing = bgMode ? bgMusicSelected(m) : MusicPlayer.isPlaying(m.id);
        return `<div class="music-card ${m.st ? 'st' : ''} ${m.ny ? 'ny' : ''} ${primeKit ? 'prime-kit' : ''} ${freeNow ? 'free-now' : ''} ${playing ? 'playing' : ''} ${playing && bgMode ? 'bg-on' : ''}" data-mu="${m.id}">
          ${m.ny ? `<div class="music-ny">${NY_GIFT_SVG}${freeNow ? (have ? 'Новый год' : 'Бесплатно в Новый год') : 'Новый год'}</div>` : ''}
          ${primeKit ? `<div class="music-prime-badge">${needTier >= 2 ? 'Prime Elite' : 'Prime'}</div>` : ''}
          ${have && !primeKit ? `<div class="case-have">×${have}</div>` : ''}
          <div class="music-img">
            <img src="assets/img/${m.img}" alt="" decoding="async">
            <button class="mu-play" data-mu-play="${m.id}" title="${playing ? (bgMode ? 'Остановить фон' : 'Остановить') : (bgMode ? 'Включить фоном' : 'Слушать')}">
              ${playing ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
                        : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>'}
            </button>
            ${playing ? '<div class="mu-eq"><i></i><i></i><i></i><i></i></div>' : ''}
          </div>
          <div class="music-name">${m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '')}</div>
          <div class="music-sub">${primeKit ? (primeOk ? 'Музыкальный набор · Prime' : (needTier >= 2 ? 'Только для Prime Elite' : 'Только для Prime')) : m.ny ? (freeNow ? 'Новогодний набор · бесплатно в сезон' : 'Новогодний набор · музыка') : m.st ? 'StatTrak™ · музыка' : 'Музыкальный набор'}</div>
          <div class="agent-foot">
            <div class="case-price">${primeKit ? (primeOk ? '<span class="prime-free">Включён в статус</span>' : (needTier >= 2 ? 'Prime Elite' : 'Prime')) : freeNow && !have ? '<span class="ny-free">Бесплатно</span>' : shopPriceHtml(m.p, false, true) + ' ₽'}</div>
            ${primeKit
              ? (primeOk
                  ? `<button class="btn primary mini" data-mu-play="${m.id}">${playing ? 'Стоп' : (isMobMusic() ? 'Фоном' : 'Слушать')}</button>`
                  : `<button class="btn ghost mini" disabled>Только для ${needTier >= 2 ? 'Elite' : 'Prime'}</button>`)
              : freeNow
                ? `<button class="btn primary mini" data-mu-play="${m.id}">${playing ? 'Стоп' : (isMobMusic() ? 'Фоном' : 'Слушать')}</button>`
                : `<button class="btn primary mini" data-mu-buy="${m.id}">Купить</button>`}
          </div>
        </div>`;
      }).join('')}
    </div>
    ${shown.length < list.length ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="mu-more">Показать ещё</button></div>` : ''}
  `;

  const sq = document.querySelector('#mu-q');
  sq.oninput = () => { muUI.q = sq.value; muUI.page = 1; const v = sq.value; renderMusic(); const n = document.querySelector('#mu-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); } };
  document.querySelectorAll('#mu-st button').forEach(b => b.onclick = () => { muUI.st = b.dataset.st; muUI.page = 1; renderMusic(); });
  const ss = document.querySelector('#mu-sort');
  ss.value = muUI.sort;
  ss.onchange = () => { muUI.sort = ss.value; renderMusic(); };
  const more = document.querySelector('#mu-more');
  if (more) more.onclick = () => { muUI.page++; renderMusic(); };

  box.querySelectorAll('[data-mu]').forEach(card => card.onclick = e => {
    if (e.target.closest('[data-mu-buy]') || e.target.closest('[data-mu-play]')) return;
    showMusicDetail(card.dataset.mu);
  });
  box.querySelectorAll('[data-mu-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyMusicFlow(b.dataset.muBuy);
  });
  box.querySelectorAll('[data-mu-play]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    const id = b.dataset.muPlay;
    const kit = G.musicMap.get(id);
    if (!kit) return;
    if (kit.prime && primeTier() < (Number(kit.prime) || 1)) {
      toast('Только по статусу', kit.prime >= 2 ? 'Трек доступен с PRIME ELITE' : 'Трек доступен с PRIME', 'bad');
      return;
    }
    const name = musicShortName(kit);
    Audio2.click();
    if (isMobMusic() && musicHave(kit.id)) {
      /* телефон: ▶ ставит набор фоном — звучит на всех страницах и само зацикливается */
      const on = toggleBgMusic(kit);
      renderMusic();
      musicBarSync();
      toast(on ? 'Играет фоном' : 'Фон выключен', on ? `${name} · на всех страницах` : name, on ? 'good' : '');
      return;
    }
    const on = MusicPlayer.toggle(kit);
    if (on && kit.id === NY_MUSIC_ID && isNY()) {
      G.state.stats.nyMusic = 1;
      saveGame();
      try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
    }
    renderMusic();
    musicBarSync();
    if (on) {
      toast(isMobMusic() ? 'Прослушивание' : 'Диск играет',
        isMobMusic() ? `${name} · купи набор, чтобы он звучал фоном` : name, 'good');
    }
  });
}

function buyMusicFlow(id) {
  const m = G.musicMap.get(id);
  if (!m) return;
  if (m.prime) {
    toast('Только по статусу', m.prime >= 2 ? 'Набор доступен с PRIME ELITE' : 'Набор доступен с PRIME', 'bad');
    return;
  }
  const unit = shopUnitPrice(m.p);
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: 'Сколько наборов купить?',
    info: `<b style="color:#fff">${m.n}</b> · ${shopPriceHtml(m.p, true)} за штуку`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = unit * n;
      const pay = spendMoneyEx(total);
      if (!pay) return;
      G.state.musicOwned[id] = (G.state.musicOwned[id] || 0) + n;
      const bq = boundUnits(n, unit, pay.boundUsed);
      if (bq) boundAdd('music', id, bq);
      saveGame(); Audio2.click();
      toast(`Куплено ×${n}`, `${m.n} · −${fmtMoney(total)}`, 'good');
      incTask('buy', n);
      renderMusic(); updateHeaderStats(); updateNavBadges();
      if (window.GameAch) window.GameAch.sync();
    },
  });
}

function showMusicDetail(id) {
  const m = G.musicMap.get(id);
  if (!m) return;
  const have = G.state.musicOwned[id] || 0;
  const freeNow = id === NY_MUSIC_ID && isNY();
  const primeKit = !!m.prime;
  const needTier = Number(m.prime) || 1;
  const primeOk = !primeKit || primeTier() >= needTier;
  const bgMode = isMobMusic() && musicHave(id);
  const playing = bgMode ? bgMusicSelected(m) : MusicPlayer.isPlaying(id);
  document.querySelector('#pack-modal').innerHTML = `
    <div class="pm-head">
      <div class="pm-case"><img src="assets/img/${m.img}" style="height:44px"><div><h2>${m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '')}</h2><p>${primeKit ? (needTier >= 2 ? 'Prime Elite · эксклюзив' : 'Prime · эксклюзив') : m.st ? 'StatTrak™ · музыка' : 'Музыкальный набор'}</p></div></div>
      <button class="icon-btn" data-close="ov-pack">${ISVG('cross')}</button>
    </div>
    <div class="pm-body">
      <div class="pk-music">
        <div class="pk-music-art ${playing ? 'on' : ''}"><img src="assets/img/${m.img}" alt="">
          <button class="pk-play" id="mu-play-detail">${playing
            ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
            : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>'}</button>
        </div>
        <div class="pk-music-meta">
          <div class="eq ${playing ? 'live' : ''}"><i></i><i></i><i></i><i></i><i></i></div>
          <div class="muted" style="font-size:11.5px;line-height:1.65">${musicDescRu(m)}</div>
          <div id="mu-track-info" style="font-size:11px;color:var(--muted);margin-top:10px"></div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
            ${m.st ? `<span class="pill" style="color:#cf6a32;border-color:#cf6a3255">StatTrak™</span>` : ''}
            ${primeKit ? `<span class="pill prime-pill">${needTier >= 2 ? 'Prime Elite' : 'Prime'}</span>` : ''}
            ${freeNow ? `<span class="pill ny-pill">Бесплатно в Новый год</span>` : ''}
            ${have && !primeKit ? `<span class="pill" style="color:var(--green);border-color:rgba(47,209,107,.4)">В коллекции: ${have}</span>` : ''}
          </div>
          <div class="db-p" style="margin-top:14px">${primeKit ? (primeOk ? 'Включён в статус' : (needTier >= 2 ? 'Доступно с PRIME ELITE' : 'Доступно с PRIME')) : freeNow ? 'Бесплатно в новогодний сезон' : shopPriceHtml(m.p, true)}</div>
        </div>
      </div>
    </div>
    <div class="pm-foot">
      <div class="pm-odds"></div>
      <div class="pm-btns">
        <button class="btn ghost" data-close="ov-pack">Закрыть</button>
        ${primeKit
          ? `<button class="btn primary" ${primeOk ? 'id="mu-play-detail-b"' : 'disabled'}>${primeOk ? (playing ? 'Остановить' : 'Слушать') : (needTier >= 2 ? 'Только для Prime Elite' : 'Только для Prime')}</button>`
          : '<button class="btn primary" id="mu-do-buy">' + (freeNow && !have ? 'Купить в коллекцию' : 'Купить') + '</button>'}
      </div>
    </div>`;
  document.querySelectorAll('#ov-pack [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-pack'));
  const buyBtn = document.querySelector('#mu-do-buy');
  if (buyBtn) buyBtn.onclick = () => { closeOverlay('ov-pack'); setTimeout(() => buyMusicFlow(id), 120); };
  const playBtn = document.querySelector('#mu-play-detail');
  const togglePlay = () => {
    if (primeKit && !primeOk) {
      toast('Только по статусу', needTier >= 2 ? 'Трек доступен с PRIME ELITE' : 'Трек доступен с PRIME', 'bad');
      return;
    }
    Audio2.click();
    let on;
    if (bgMode) {
      on = toggleBgMusic(m);
      renderMusic();
      musicBarSync();
      toast(on ? 'Играет фоном' : 'Фон выключен', on ? `${musicShortName(m)} · на всех страницах` : musicShortName(m), on ? 'good' : '');
    } else {
      on = MusicPlayer.toggle(m);
      if (on && id === NY_MUSIC_ID && isNY()) {
        G.state.stats.nyMusic = 1;
        saveGame();
        try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
      }
      musicBarSync();
    }
    renderMusicDetailInfo(m);
    if (playBtn) playBtn.innerHTML = on
      ? '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>';
    const art = document.querySelector('.pk-music-art');
    if (art) art.classList.toggle('on', on);
    const eq = document.querySelector('.pk-music .eq');
    if (eq) eq.classList.toggle('live', on);
  };
  if (playBtn) playBtn.onclick = togglePlay;
  const playBtn2 = document.querySelector('#mu-play-detail-b');
  if (playBtn2) playBtn2.onclick = togglePlay;
  openOverlay('ov-pack');
  renderMusicDetailInfo(m);
}

/* описание «трека» набора */
function musicTrackLine(m) {
  const info = MusicPlayer.trackInfo();
  if (!info || info.id !== m.id) return '';
  if (info.real) {
    const tr = (window.GameTracks || {})[m.audio];
    const dur = tr && tr.dur ? ` · ${Math.floor(tr.dur / 60)}:${String(Math.round(tr.dur % 60)).padStart(2, '0')}` : '';
    return `Трек: <b style="color:#fff">${tr ? tr.title : m.audio.replace(/^km-\d+-|\.mp3$/g, '')}</b>${tr ? ' · ' + tr.feel : ''}${dur}`;
  }
  const p = info.plan;
  return `Тема диска · <b style="color:#fff">${p.scaleName}</b> · ${Math.round(p.tempo)} BPM`;
}

function musicTrackTitle(m) {
  const tr = (window.GameTracks || {})[m.audio];
  return tr ? tr.title : (m.audio || '').replace(/^km-\d+-|\.mp3$/g, '');
}

function renderMusicDetailInfo(m) {
  const el2 = document.querySelector('#mu-track-info');
  if (!el2) return;
  /* телефон: у купленных и новогоднего набора ▶ включает музыку фоном */
  if (isMobMusic() && musicHave(m.id)) {
    if (bgMusicSelected(m)) {
      const tr = (window.GameTracks || {})[m.audio];
      el2.innerHTML = `Звучит фоном на всех страницах · <b style="color:#fff">${musicTrackTitle(m)}</b>${tr ? ' · ' + tr.feel : ''}`;
      el2.style.opacity = 1;
    } else {
      el2.innerHTML = MusicPlayer.hasRealTrack(m)
        ? 'Нажми ▶ — набор зазвучит фоном на всех страницах (настоящий трек)'
        : 'Нажми ▶ — набор зазвучит фоном на всех страницах';
      el2.style.opacity = .7;
    }
    return;
  }
  const info = MusicPlayer.trackInfo();
  if (info && info.id === m.id) {
    el2.innerHTML = musicTrackLine(m);
    el2.style.opacity = 1;
  } else {
    el2.innerHTML = MusicPlayer.hasRealTrack(m) ? 'Нажми ▶ — зазвучит настоящий трек' : 'Нажми ▶ — диск зазвучит';
    el2.style.opacity = .7;
  }
}

/* ----- нижняя панель проигрывания -----
   На телефоне она показывает и фоновую музыку (её можно остановить крестиком-стопом),
   на ПК — только плеер наборов, как раньше. */
function musicNow() {
  const info = MusicPlayer.trackInfo();
  if (info) {
    return { id: info.id, kit: info.kit, real: info.real, plan: info.plan, len: info.len, time: MusicPlayer.elapsed(), bg: false };
  }
  if (isMobMusic() && Ambient.bgPlaying && Ambient.bgPlaying()) {
    const id = Ambient.bgId();
    const kit = id && G.musicMap ? G.musicMap.get(id) : null;
    if (kit) return { id, kit, real: true, plan: null, len: Ambient.bgDur() || 0, time: Ambient.bgTime() || 0, bg: true };
  }
  return null;
}

function musicBarSync() {
  const bar = document.querySelector('#mu-bar');
  if (!bar) return;
  const now = musicNow();
  if (!now) {
    bar.classList.remove('on');
    bar.dataset.key = '';
    if (document.body) document.body.classList.remove('has-mu-bar');
    return;
  }
  const kit = now.kit;
  const name = musicShortName(kit);
  bar.dataset.key = now.id + '|' + (now.bg ? 'bg' : 'mu');
  bar.classList.add('on');
  if (document.body) document.body.classList.toggle('has-mu-bar', isMobMusic());
  bar.innerHTML = `
    <div class="mub-art"><img src="assets/img/${kit.img}" alt=""></div>
    <div class="mub-meta">
      <div class="mub-name">${name}</div>
      <div class="mub-sub">${now.bg
        ? 'Фоновая музыка · на всех страницах'
        : `${kit.st ? 'StatTrak™ · музыка' : 'Музыкальный набор'} · ${now.real ? 'настоящий трек' : now.plan.scaleName + ' · ' + Math.round(now.plan.tempo) + ' BPM'}`}</div>
    </div>
    <div class="mub-prog"><i id="mub-fill"></i></div>
    <button class="mub-btn" id="mub-stop" title="Остановить">
      <svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
    </button>`;
  const stop = document.querySelector('#mub-stop');
  if (stop) stop.onclick = () => {
    if (now.bg) {
      setBgMusic('', false);
      toast('Фон выключен', name, '');
      renderMusic();
      if (document.querySelector('#p-profile.on')) renderProfilePage();
      if (document.querySelector('#p-settings.on')) renderSettings();
      musicBarSync();
      return;
    }
    MusicPlayer.stop();
    musicBarSync();
    renderMusic();
    if (document.querySelector('#mu-play-detail')) renderMusicDetailInfo(kit);
  };
  const art = bar.querySelector('.mub-art');
  if (art) art.onclick = () => { if (document.querySelector('#p-music.on')) showMusicDetail(kit.id); };
  const fill = document.querySelector('#mub-fill');
  if (fill && now.len) fill.style.width = (((now.time % now.len) / now.len) * 100).toFixed(2) + '%';
}

function musicBarTick() {
  const bar = document.querySelector('#mu-bar');
  if (!bar) return;
  const now = musicNow();
  const key = now ? now.id + '|' + (now.bg ? 'bg' : 'mu') : '';
  if ((bar.dataset.key || '') !== key) { musicBarSync(); return; }
  if (!now) return;
  const fill = document.querySelector('#mub-fill');
  if (!fill) return;
  fill.style.width = (now.len ? ((now.time % now.len) / now.len) * 100 : 0).toFixed(2) + '%';
}

/* =========================================================
   КОЛЛЕКЦИОННОЕ: ГРАФФИТИ, НАШИВКИ, БРЕЛОКИ, ЗНАЧКИ
   ========================================================= */
const misUI = { kind: 'graffiti', tab: 'catalog', q: '', rar: 'all', sort: 'price-desc', page: 1, per: 60 };

const MIS_KIND_TITLE = { graffiti: 'Граффити', patches: 'Нашивки', charms: 'Брелоки', pins: 'Значки' };
const MIS_KIND_ONE = { graffiti: 'граффити', patches: 'нашивка', charms: 'брелок', pins: 'значок' };

function misKindCount(kind) { return miscList(kind).length; }
function misOwnCount(kind) { return miscInvCount(kind); }

function renderMisc() {
  const box = document.querySelector('#p-misc');
  const kind = misUI.kind;
  const all = miscList(kind);
  if (!all.length) {
    box.innerHTML = `<div class="empty-state" style="padding:60px">Коллекционные предметы не загружены</div>`;
    return;
  }
  const q = misUI.q.trim().toLowerCase();
  const rars = [...new Set(all.map(i => i.rar))];

  let list;
  if (misUI.tab === 'own') {
    list = miscEntries(kind).filter(e => {
      if (misUI.rar !== 'all' && e.it.rar !== misUI.rar) return false;
      if (q && !e.it.n.toLowerCase().includes(q)) return false;
      return true;
    }).map(e => ({ ...e.it, _count: e.count }));
  } else {
    list = all.filter(it => {
      if (misUI.rar !== 'all' && it.rar !== misUI.rar) return false;
      if (q && !it.n.toLowerCase().includes(q)) return false;
      return true;
    });
    const sorters = {
      'price-desc': (a, b) => b.p - a.p,
      'price-asc': (a, b) => a.p - b.p,
      'name': (a, b) => a.n.localeCompare(b.n, 'ru'),
      'rarity': (a, b) => b.ord - a.ord || b.p - a.p,
    };
    list = list.slice().sort(sorters[misUI.sort] || sorters['price-desc']);
  }
  const total = list.length;
  const shown = list.slice(0, misUI.page * misUI.per);
  const ownTotal = miscInvCount();
  const ownValue = miscInvValue();

  box.innerHTML = `
    <div class="mis-head">
      <div class="seg" id="mis-kinds">
        ${MISC_TABS.map(([k, n]) => `<button data-k="${k}" class="${kind === k ? 'on' : ''}">${n} <b style="opacity:.55">${misKindCount(k)}</b></button>`).join('')}
      </div>
      <div class="mis-stats">
        <div class="mis-stat"><span>В коллекции</span><b>${ownTotal}</b></div>
        <div class="mis-stat"><span>Стоимость</span><b class="gold">${fmtMoney(ownValue)}</b></div>
      </div>
    </div>

    ${misUI.tab === 'own' ? '' : shopDiscountBanner()}
    <div class="toolbar" style="margin-top:12px">
      <div class="seg" id="mis-tabs">
        <button data-t="catalog" class="${misUI.tab === 'catalog' ? 'on' : ''}">Каталог</button>
        <button data-t="own" class="${misUI.tab === 'own' ? 'on' : ''}">Моё (${misOwnCount(kind)})</button>
      </div>
      <div class="search" style="max-width:300px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="mis-q" placeholder="Поиск — ${MIS_KIND_TITLE[kind].toLowerCase()}" value="${misUI.q}">
      </div>
      <select class="select" id="mis-rar">
        <option value="all">Любая редкость</option>
        ${rars.map(r => `<option value="${r}" ${misUI.rar === r ? 'selected' : ''}>${r}</option>`).join('')}
      </select>
      ${misUI.tab === 'catalog' ? `<select class="select" id="mis-sort">
        <option value="price-desc">Сначала дорогие</option>
        <option value="price-asc">Сначала дешёвые</option>
        <option value="rarity">По редкости</option>
        <option value="name">По названию</option>
      </select>` : ''}
      <div class="pill">${total} ${plural(total, 'предмет', 'предмета', 'предметов')}</div>
    </div>

    ${shown.length ? `<div class="mis-grid">
      ${shown.map(it => {
        const have = G.state.miscInv[it.id] || 0;
        return `<div class="mis-card" style="--c:${it.col}" data-mi="${it.id}">
          ${have ? `<div class="case-have">×${have}</div>` : ''}
          <div class="mis-img"><img src="assets/img/${it.img}" alt="" decoding="async"></div>
          <div class="mis-nm">${misShortName(it)}</div>
          <div class="mis-rar" style="color:${it.col}">${it.rar}</div>
          <div class="mis-foot">
            <div class="mis-price">${misUI.tab === 'own' ? fmt(it.p) + ' ₽' : shopPriceHtml(it.p, false, true) + ' ₽'}</div>
            <button class="btn primary mini" data-mi-buy="${it.id}">Купить</button>
          </div>
        </div>`;
      }).join('')}
    </div>` : `<div class="empty-state" style="padding:50px">
      ${misUI.tab === 'own' ? 'Здесь пока пусто — купи что-нибудь в каталоге' : 'Ничего не найдено'}
    </div>`}
    ${shown.length < total ? `<div style="text-align:center;margin-top:18px"><button class="btn ghost" id="mis-more">Показать ещё</button></div>` : ''}
  `;

  box.querySelectorAll('#mis-kinds button').forEach(b => b.onclick = () => {
    misUI.kind = b.dataset.k; misUI.page = 1; misUI.q = ''; misUI.rar = 'all'; renderMisc();
  });
  box.querySelectorAll('#mis-tabs button').forEach(b => b.onclick = () => {
    misUI.tab = b.dataset.t; misUI.page = 1; renderMisc();
  });
  const sq = document.querySelector('#mis-q');
  if (sq) sq.oninput = () => {
    misUI.q = sq.value; misUI.page = 1;
    const v = sq.value; renderMisc();
    const n = document.querySelector('#mis-q'); if (n) { n.focus(); n.setSelectionRange(v.length, v.length); }
  };
  const rs = document.querySelector('#mis-rar');
  if (rs) rs.onchange = () => { misUI.rar = rs.value; misUI.page = 1; renderMisc(); };
  const ss = document.querySelector('#mis-sort');
  if (ss) { ss.value = misUI.sort; ss.onchange = () => { misUI.sort = ss.value; renderMisc(); }; }
  const more = document.querySelector('#mis-more');
  if (more) more.onclick = () => { misUI.page++; renderMisc(); };

  box.querySelectorAll('[data-mi]').forEach(card => card.onclick = e => {
    if (e.target.closest('button')) return;
    showMiscDetail(card.dataset.mi);
  });
  box.querySelectorAll('[data-mi-buy]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    buyMiscFlow(b.dataset.miBuy);
  });
}

/* «Граффити | Bock Bock» → «Bock Bock», префикс показываем отдельно */
function misSplitName(it) {
  return it.n.split(' | ');
}
function misShortName(it) {
  const parts = misSplitName(it);
  return parts.length > 1 ? parts[1] : parts[0];
}

function buyMiscFlow(id) {
  const it = G.miscMap.get(id);
  if (!it) return;
  const unit = shopUnitPrice(it.p);
  const afford = Math.max(1, Math.floor(G.state.money / Math.max(1, unit)));
  askQty({
    title: 'Сколько купить?',
    info: `<b style="color:#fff">${it.n}</b> · ${shopPriceHtml(it.p, true)} за штуку`,
    unit,
    max: Math.min(999, Math.max(1, afford)),
    onBuy: n => {
      const total = unit * n;
      const pay = spendMoneyEx(total);
      if (!pay) return;
      addMisc(id, n);
      const bq = boundUnits(n, unit, pay.boundUsed);
      if (bq) boundAdd('misc', id, bq);
      G.state.stats.miscBought = (G.state.stats.miscBought || 0) + n;
      saveGame(); Audio2.click();
      toast(`Куплено ×${n}`, `${misShortName(it)} · −${fmtMoney(total)}`, 'good');
      incTask('buy', n);
      renderMisc(); updateHeaderStats(); updateNavBadges();
      if (window.GameAch) window.GameAch.sync();
    },
  });
}

function showMiscDetail(id) {
  const it = G.miscMap.get(id);
  if (!it) return;
  const have = G.state.miscInv[id] || 0;
  const sell = Math.round(it.p * 0.75);
  document.querySelector('#pack-modal').innerHTML = `
    <div class="pm-head">
      <div class="pm-case">
        <div class="mis-d-icon"><img src="assets/img/${it.img}" alt=""></div>
        <div><h2>${misShortName(it)}</h2><p>${MIS_KIND_TITLE[it.kind] || it.kind}</p></div>
      </div>
      <button class="icon-btn" data-close="ov-pack">${ISVG('cross')}</button>
    </div>
    <div class="pm-body">
      <div class="mis-detail">
        <div class="mis-d-img" style="--c:${it.col}"><img src="assets/img/${it.img}" alt=""></div>
        <div class="mis-d-info">
          <div class="pills">
            <span class="pill" style="color:${it.col};border-color:${it.col}55;background:${it.col}14">${it.rar}</span>
            <span class="pill">${MIS_KIND_TITLE[it.kind]}</span>
            ${have ? `<span class="pill" style="color:var(--green);border-color:rgba(47,209,107,.4)">В коллекции: ${have}</span>` : ''}
          </div>
          <p class="muted" style="font-size:11.5px;line-height:1.65;margin-top:10px">${it.s}</p>
          <div class="db-p" style="margin-top:14px">${shopPriceHtml(it.p, true)}</div>
        </div>
      </div>
    </div>
    <div class="pm-foot">
      <div class="pm-odds"></div>
      <div class="pm-btns">
        <button class="btn ghost" data-close="ov-pack">Закрыть</button>
        ${have ? `<button class="btn ghost" id="mis-do-sell">Продать · ${fmtMoney(sell)}</button>` : ''}
        <button class="btn primary" id="mis-do-buy">Купить</button>
      </div>
    </div>`;
  document.querySelectorAll('#ov-pack [data-close]').forEach(b => b.onclick = () => closeOverlay('ov-pack'));
  document.querySelector('#mis-do-buy').onclick = () => { closeOverlay('ov-pack'); setTimeout(() => buyMiscFlow(id), 120); };
  const sellBtn = document.querySelector('#mis-do-sell');
  if (sellBtn) sellBtn.onclick = () => {
    const rm = removeMiscEx(id, 1);
    if (!rm) return;
    addMoney(sell, rm.boundUsed > 0 ? sell : 0);
    saveGame(); Audio2.click();
    toast('Продано', `${misShortName(it)} · +${fmtMoney(sell)}`, 'good');
    closeOverlay('ov-pack'); renderMisc(); updateHeaderStats(); updateNavBadges();
  };
  openOverlay('ov-pack');
}

/* =========================================================
   ИНВЕНТАРЬ
   ========================================================= */
const invUI = { tab: 'items', rarity: 'all', cat: 'all', sort: 'value', q: '', favOnly: false };

/* базовая цена предмета для «продать всё»: без наценок/давления рынка и без комиссии */
function basePriceOf(it, wear, st, phase, pat, flt) {
  if (!it) return 0;
  const we = G.data.wear.find(w => w.code === (wear || 'FT')) || G.data.wear[2];
  let p = it.p * we.mult * (st ? 1.42 : 1);
  if (window.GamePatterns) p *= window.GamePatterns.mult(it, wear, flt, pat, phase);
  else if (phase) p *= phaseMult(phase);
  return Math.max(1, Math.round(p));
}

/* продать все обычные скины по базовой цене (без комиссии рынка);
   избранные и предметы без рыночной цены (nm) не трогаем */
function sellAllAtBase() {
  const entries = invEntries().filter(e => !e.it.nm && !isFavKey(e.k));
  const skippedFav = invEntries().filter(e => isFavKey(e.k)).reduce((a, e) => a + e.count, 0);
  const skippedNm = invEntries().filter(e => e.it.nm).reduce((a, e) => a + e.count, 0);
  let total = 0, cnt = 0, boundTotal = 0;
  for (const e of entries) {
    const unit = basePriceOf(e.it, e.wear, e.st, e.phase, e.pat, e.flt);
    let rsv = 0;
    try { rsv = typeof tradeReservedCount === 'function' ? tradeReservedCount(e.k) : 0; } catch (err) {}
    const n = Math.min(e.count, Math.max(0, e.count - rsv));
    if (n <= 0) continue;
    const rm = removeItemEx(e.k, n);
    if (!rm) continue;
    total += unit * n;
    boundTotal += unit * rm.boundUsed;
    cnt += n;
    G.state.stats.sold = (G.state.stats.sold || 0) + n;
    if (unit > (G.state.stats.bestSell || 0)) G.state.stats.bestSell = unit;
    try { incTask('sell', n); } catch (err) {}
  }
  if (!cnt) {
    toast('Нечего продавать', skippedFav || skippedNm ? 'Избранные и предметы без цены не продаются' : 'Инвентарь пуст', 'bad');
    return;
  }
  try { incTask('sellsum', total); } catch (err) {}
  addMoney(total, boundTotal);
  saveGame();
  try { if (window.GameAch) window.GameAch.sync(); } catch (err) {}
  updateHeaderStats(); updateNavBadges();
  if (currentPage === 'inventory') renderInventory();
  if (currentPage === 'home') renderHome();
  const skip = [];
  if (skippedFav) skip.push(`избранных: ${skippedFav}`);
  if (skippedNm) skip.push(`без цены: ${skippedNm}`);
  toast('Продано всё по базовой цене', `${cnt} шт. · +${fmtMoney(total)}${skip.length ? ' · не тронуто ' + skip.join(', ') : ''}`, 'good');
}

function renderInventory() {
  const box = document.querySelector('#p-inventory');
  const entries = invEntries();
  const casesCnt = Object.values(G.state.caseStock).reduce((a, b) => a + b, 0);
  const favCnt = entries.filter(e => isFavKey(e.k)).reduce((a, e) => a + e.count, 0);

  let list = entries.filter(e => {
    if (invUI.favOnly && !isFavKey(e.k)) return false;
    if (invUI.rarity !== 'all' && e.it.r !== invUI.rarity) return false;
    if (invUI.cat !== 'all' && e.it.c !== invUI.cat) return false;
    if (invUI.q && !nameHay(e.it).includes(invUI.q.toLowerCase())) return false;
    return true;
  });
  const val = e => e.it.nm ? 0 : priceOfEx(e.it, e.wear, e.st, e.phase, e.pat, e.flt);
  const sorters = {
    value: (a, b) => val(b) * b.count - val(a) * a.count,
    'value-asc': (a, b) => val(a) * a.count - val(b) * b.count,
    rarity: (a, b) => rarityOf(b.it.r).ord - rarityOf(a.it.r).ord || val(b) - val(a),
    name: (a, b) => a.it.n.localeCompare(b.it.n, 'ru'),
    count: (a, b) => b.count - a.count,
  };
  list.sort(sorters[invUI.sort] || sorters.value);

  const tabs = [['items', 'Скины'], ['cases', 'Кейсы'], ['keys', 'Ключи'], ['capsules', 'Контейнеры'], ['agents', 'Агенты'], ['music', 'Музыка']];
  const capOwned = Object.values(G.state.capsuleStock || {}).reduce((a, b) => a + b, 0);
  const agOwned = Object.values(G.state.agentsOwned || {}).reduce((a, b) => a + b, 0);
  const muOwned = Object.values(G.state.musicOwned || {}).reduce((a, b) => a + b, 0);
  const tabCount = k => k === 'items' ? invCount() : k === 'cases' ? casesCnt
    : k === 'keys' ? Object.values(G.state.keyStock).reduce((a, b) => a + b, 0)
    : k === 'capsules' ? capOwned : k === 'agents' ? agOwned : muOwned;

  box.innerHTML = `
    <div class="inv-head">
      <div class="seg">${tabs.map(([k, n]) => `<button data-t="${k}" class="${invUI.tab === k ? 'on' : ''}">${n} ${tabCount(k)}</button>`).join('')}</div>
      ${invUI.tab === 'items' ? `
        <div class="search" style="max-width:260px;height:34px">
          <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
          <input id="i-q" placeholder="Поиск" value="${invUI.q}">
        </div>
        <select class="select" id="i-sort" style="height:34px">
          <option value="value">По стоимости</option>
          <option value="value-asc">По возрастанию</option>
          <option value="rarity">По редкости</option>
          <option value="name">По названию</option>
          <option value="count">По количеству</option>
        </select>
        <button class="btn green small" id="i-sell-all" title="Продать все скины по их базовой цене. Избранные и предметы без цены не продаются.">Продать всё по базовой цене</button>` : ''}
      <div class="inv-summary">
        <div class="inv-stat"><div class="l">Предметов</div><div class="v">${invCount()}</div></div>
        <div class="inv-stat"><div class="l">Стоимость</div><div class="v">${fmtMoney(invValue())}</div></div>
      </div>
    </div>
    ${invUI.tab === 'items' ? `
      <div class="chips" id="i-rar">
        <div class="chip ${invUI.rarity === 'all' ? 'on' : ''}" data-r="all">Все</div>
        <div class="chip ${invUI.favOnly ? 'on' : ''}" id="i-fav-chip" style="${invUI.favOnly ? '' : 'color:#ffb020'}">★ Избранное ${favCnt ? `<b style="opacity:.6">${favCnt}</b>` : ''}</div>
        ${RAR_LIST.map(r => {
          const rr = rarityOf(r);
          const n = entries.filter(e => e.it.r === r).reduce((a, b) => a + b.count, 0);
          return `<div class="chip ${invUI.rarity === r ? 'on' : ''}" data-r="${r}" style="${invUI.rarity === r ? '' : 'color:' + rr.color}">${rr.ru} ${n ? `<b style="opacity:.6">${n}</b>` : ''}</div>`;
        }).join('')}
      </div>
      <div class="inv-grid">
        ${list.map(e => {
          const rr = rarityOf(e.it.r);
          const we = wearOf(e.wear);
          const fav = isFavKey(e.k);
          return `<div class="inv-card${fav ? ' is-fav' : ''}" style="--c:${rr.color}" data-k="${encodeURIComponent(e.k)}">
            ${e.st ? '<div class="st-tag">ST</div>' : ''}
            ${boundCount('inv', e.k) > 0 ? `<div class="bound-tag" title="Ограниченный предмет: получен от администратора или куплен за его деньги — нельзя передавать в трейдах">Админ · не для трейда${boundCount('inv', e.k) < e.count ? ' (' + boundCount('inv', e.k) + ')' : ''}</div>` : ''}
            ${e.count > 1 ? `<div class="qty">×${e.count}</div>` : ''}
            <img src="${itemImg(e.it)}" alt="" decoding="async">
            <div class="w">${e.it.w}</div>
            <div class="s">${e.it.s}${e.phase ? ' · ' + e.phase : ''}</div>
            <div class="pat-line">${patBadge(e.it, e.wear, e.flt, e.pat, e.phase)}</div>
            <div class="foot"><div class="p"${e.it.nm ? ' style="color:var(--muted2)" title="Цена пока не определена"' : ''}>${e.it.nm ? '—' : fmt(val(e)) + ' ₽'}</div><div class="foot-r"><button class="fav-btn${fav ? ' on' : ''}" data-fav="${encodeURIComponent(e.k)}" title="${fav ? 'Убрать из избранного' : 'В избранное'}">${fav ? '★' : '☆'}</button><div class="wtag">${we.short}</div></div></div>
          </div>`;
        }).join('') || `<div class="empty-state">${invUI.favOnly ? 'В избранном пока пусто — нажми ☆ на карточке скина' : 'Пока пусто. Открой кейс или купи скин на рынке'}</div>`}
      </div>` : ''}
    ${invUI.tab === 'cases' ? `
      <div class="inv-grid">
        ${Object.entries(G.state.caseStock).filter(([id, n]) => n > 0).map(([id, n]) => {
          const c = G.cases.get(id); if (!c) return '';
          return `<div class="case-inv-card" data-c="${id}">
            <div class="cnt">×${n}</div>
            <div class="imgbox"><img src="assets/img/${c.img}" alt=""></div>
            <div class="b">${c.nru}</div>
          </div>`;
        }).join('') || `<div class="empty-state">Кейсов нет — загляни в магазин</div>`}
      </div>` : ''}
    ${invUI.tab === 'keys' ? `
      <div class="inv-grid">
        ${Object.entries(G.state.keyStock).filter(([id, n]) => n > 0).map(([id, n]) => {
          const c = G.cases.get(id); if (!c) return '';
          return `<div class="case-inv-card" data-k2="${id}">
            <div class="cnt">×${n}</div>
            <div class="imgbox"><img src="assets/img/${c.keyImg || c.img}" alt=""></div>
            <div class="b">Ключ · ${c.nru.replace(/^Кейс /, '')}</div>
          </div>`;
        }).join('') || `<div class="empty-state">Ключей нет</div>`}
      </div>` : ''}
    ${invUI.tab === 'capsules' ? `
      <div class="inv-grid">
        ${Object.entries(G.state.capsuleStock || {}).filter(([id, n]) => n > 0 && containerById(id)).map(([id, n]) => {
          const c = containerById(id);
          return `<div class="case-inv-card" data-cap-inv="${id}">
            <div class="cnt">×${n}</div>
            <div class="imgbox"><img src="assets/img/${c.img}" alt=""></div>
            <div class="b">${c.n}</div>
          </div>`;
        }).join('') || `<div class="empty-state">Контейнеров нет — купи в разделе «Контейнеры»</div>`}
      </div>` : ''}
    ${invUI.tab === 'agents' ? `
      <div class="inv-grid">
        ${Object.entries(G.state.agentsOwned || {}).filter(([id, n]) => n > 0 && G.agentMap.get(id)).map(([id, n]) => {
          const a = G.agentMap.get(id);
          return `<div class="case-inv-card" data-ag-inv="${id}" style="--c:${a.col}">
            <div class="cnt">×${n}</div>
            <div class="imgbox" style="height:110px"><img src="assets/img/${a.img}" style="object-fit:contain;max-height:100px" alt=""></div>
            <div class="b">${a.n.split(' | ')[0]}</div>
          </div>`;
        }).join('') || `<div class="empty-state">Агентов нет — загляни в раздел «Агенты»</div>`}
      </div>` : ''}
    ${invUI.tab === 'music' ? `
      <div class="inv-grid">
        ${Object.entries(G.state.musicOwned || {}).filter(([id, n]) => n > 0 && G.musicMap.get(id)).map(([id, n]) => {
          const m = G.musicMap.get(id);
          return `<div class="case-inv-card" data-mu-inv="${id}">
            <div class="cnt">×${n}</div>
            <div class="imgbox" style="height:110px"><img src="assets/img/${m.img}" style="object-fit:contain;max-height:100px" alt=""></div>
            <div class="b">${m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '')}</div>
          </div>`;
        }).join('') || `<div class="empty-state">Наборов нет — загляни в раздел «Музыка»</div>`}
      </div>` : ''}
  `;

  box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { invUI.tab = b.dataset.t; renderInventory(); });
  const iq = document.querySelector('#i-q');
  if (iq) iq.oninput = () => { invUI.q = iq.value; const v = iq.value; renderInventory(); const n = document.querySelector('#i-q'); n.focus(); n.setSelectionRange(v.length, v.length); };
  const is = document.querySelector('#i-sort');
  if (is) { is.value = invUI.sort; is.onchange = () => { invUI.sort = is.value; renderInventory(); }; }
  box.querySelectorAll('#i-rar .chip[data-r]').forEach(b => b.onclick = () => { invUI.rarity = b.dataset.r; renderInventory(); });
  const favChip = box.querySelector('#i-fav-chip');
  if (favChip) favChip.onclick = () => { invUI.favOnly = !invUI.favOnly; renderInventory(); };
  box.querySelectorAll('[data-fav]').forEach(b => b.onclick = ev => {
    ev.stopPropagation();
    const k = decodeURIComponent(b.dataset.fav);
    const on = !isFavKey(k);
    setFavKey(k, on);
    try { Audio2.click(); } catch (e) {}
    toast(on ? 'Добавлено в избранное' : 'Убрано из избранного', on ? 'Предмет защищён от продажи' : '', on ? 'gold' : 'info');
    renderInventory();
  });
  const sellAllBtn = box.querySelector('#i-sell-all');
  if (sellAllBtn) sellAllBtn.onclick = () => {
    const list = invEntries().filter(e => !e.it.nm && !isFavKey(e.k));
    const cnt = list.reduce((a, e) => a + e.count, 0);
    if (!cnt) { toast('Нечего продавать', 'Избранные и предметы без цены не продаются', 'bad'); return; }
    const total = list.reduce((a, e) => a + basePriceOf(e.it, e.wear, e.st, e.phase, e.pat, e.flt) * e.count, 0);
    if (!confirm(`Продать всё по базовой цене?\n\nПредметов: ${cnt}\nСумма: ${fmtMoney(total)}\n\nИзбранные предметы и предметы без цены останутся в инвентаре.`)) return;
    sellAllAtBase();
  };
  box.querySelectorAll('[data-k]').forEach(card => {
    card.onclick = () => {
      const k = decodeURIComponent(card.dataset.k);
      const p = parseKey(k);
      showItem(p.id, p.wear, false, p.st, p.phase, p.pat, p.flt);
    };
  });
  box.querySelectorAll('[data-c]').forEach(card => card.onclick = () => showCaseContents(card.dataset.c));
  box.querySelectorAll('[data-k2]').forEach(card => card.onclick = () => {
    const id = card.dataset.k2;
    if (!(G.state.caseStock[id] > 0)) {
      toast('Ключ без кейса', 'Купи кейс в магазине', 'bad');
      return;
    }
    openCaseFlow(id);
  });
  box.querySelectorAll('[data-cap-inv]').forEach(card => card.onclick = () => openCapsuleFlow(card.dataset.capInv));
  box.querySelectorAll('[data-ag-inv]').forEach(card => card.onclick = () => showAgentDetail(card.dataset.agInv));
  box.querySelectorAll('[data-mu-inv]').forEach(card => card.onclick = () => showMusicDetail(card.dataset.muInv));
}

/* =========================================================
   КАРТОЧКА ПРЕДМЕТА (модалка)
   ========================================================= */
let itemModalState = { id: null, wear: 'FT', st: false, phase: null, pat: null, flt: null, buyQty: 1, sellQty: 1, buyPrice: 0, sellPrice: 0 };

function showItem(id, wear, trade, st, phase, pat, flt) {
  const it = G.items.get(id);
  if (!it) return;
  const pn = pat != null && pat !== '' && isFinite(Number(pat)) ? Number(pat) : null;
  const fn = flt != null && flt !== '' && isFinite(Number(flt)) ? Number(flt) : null;
  itemModalState = {
    id, wear: wear || (it.c === 'knife' || it.c === 'gloves' ? 'MW' : 'FT'),
    st: !!st, phase: phase || null, pat: pn, flt: fn, buyQty: 1, sellQty: 1,
    buyPrice: 0, sellPrice: 0,
  };
  renderItemModal(true);
  openOverlay('ov-item');
}

function ownedVariants(id) {
  return invEntries().filter(e => e.id === id);
}

function renderItemModal(resetQty) {
  const s = itemModalState;
  const it = G.items.get(s.id);
  const rr = rarityOf(it.r);
  const price = priceOfEx(it, s.wear, s.st, s.phase, s.pat, s.flt);
  const buyP = buyPriceEx(it, s.wear, s.st, null);
  const sellP = sellPriceEx(it, s.wear, s.st, s.phase, s.pat, s.flt);
  const variants = ownedVariants(it.id);
  const curKey = invKey(it.id, s.wear, s.st, s.phase, s.pat, s.flt);
  const own = G.state.inv[curKey] || 0;
  const isFav = isFavKey(curKey);
  const ownAll = variants.reduce((a, e) => a + e.count, 0);
  const pinfo = window.GamePatterns ? GamePatterns.info(it, s.wear, s.flt, s.pat, s.phase) : null;
  const noMkt = !!it.nm;
  const m = noMkt ? null : GameMarket.marketGet(it.id);
  const tr = noMkt ? 0 : GameMarket.marketTrend(it.id);
  const casesWith = (G.itemCases.get(it.id) || []).slice(0, 3);
  const market = s.wear ? true : false;
  const canWear = it.c !== 'gloves' || true;

  const wearAllowed = G.data.wear.filter(w => {
    const fmin = it.fmin != null ? it.fmin : 0;
    const fmax = it.fmax != null ? it.fmax : 1;
    const ranges = { FN: [0, 0.07], MW: [0.07, 0.15], FT: [0.15, 0.38], WW: [0.38, 0.45], BS: [0.45, 1] };
    const [a, b] = ranges[w.code];
    return b > fmin && a < fmax;
  });
  const wearList = wearAllowed.length ? wearAllowed : G.data.wear;
  if (!wearList.some(w => w.code === s.wear)) s.wear = wearList[wearList.length - 1].code;

  let phases = it.phases || [];
  if ((!phases || !phases.length) && window.GamePatterns && GamePatterns.familyOf(it) === 'doppler') {
    phases = ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Emerald', 'Ruby', 'Sapphire', 'Black Pearl'];
  }

  document.querySelector('#item-modal').innerHTML = `
    <div class="pm-head" style="border-bottom:0;padding-bottom:6px">
      <div class="pm-case">
        <div>
          <h2 style="font-size:20px">${it.w}${it.s ? ' <span style="color:' + rr.color + '">| ' + it.s + '</span>' : ''}</h2>
          <p>${catName(it.c)} · ${rr.ru}${s.phase ? ' · ' + s.phase : ''}${pinfo && pinfo.label && !s.phase ? ' · ' + pinfo.label : ''}${s.st ? ' · StatTrak™' : ''}</p>
        </div>
      </div>
      <button class="icon-btn" id="im-close">${ISVG('cross')}</button>
    </div>
    <div class="pm-body">
      <div class="item-detail">
        <div>
          <div class="id-visual" style="--c:${rr.color}">
            ${s.st ? '<div class="st-tag" style="position:absolute;top:12px;right:12px">StatTrak™</div>' : ''}
            <img src="${itemImg(it)}" alt="">
            <div class="id-weapon">${it.w}</div>
            <div class="id-skin">${it.s || 'Vanilla'}</div>
            <div class="id-badges">
              ${rarityBadge(it.r)}
              <span class="pill">${wearOf(s.wear).ru}</span>
              ${it.fmin != null ? `<span class="pill">Float ${it.fmin.toFixed(2)}–${it.fmax.toFixed(2)}</span>` : ''}
              ${s.pat != null ? `<span class="pill">Шаблон #${s.pat}</span>` : ''}
              ${s.flt != null ? `<span class="pill">Float ${GamePatterns.fmtFloat(s.flt)}</span>` : ''}
              ${pinfo && pinfo.label ? `<span class="pill" style="color:var(--acc);border-color:rgba(255,176,32,.4)">${pinfo.label} · ×${pinfo.patternMult.toFixed(2)}</span>` : ''}
              ${(G.state.inv[curKey] || 0) > 0 && boundCount('inv', curKey) > 0 ? `<span class="pill" style="color:#ffb020;border-color:rgba(255,176,32,.45)" title="Ограниченный предмет: получен от администратора или куплен за его деньги — нельзя передавать в трейдах">Админ · не для трейда${boundCount('inv', curKey) < (G.state.inv[curKey] || 0) ? ' (' + boundCount('inv', curKey) + ')' : ''}</span>` : ''}
            </div>
          </div>
          <div class="chart-box" style="margin-top:14px${noMkt ? ';display:none' : ''}">
            <div class="chart-title"><span>Динамика цены · 80 тиков</span><span id="im-trend" class="${tr >= 0 ? 'up' : 'down'}" style="color:${tr >= 0 ? 'var(--green)' : 'var(--red)'}">${tr >= 0 ? '▲' : '▼'} ${Math.abs(tr).toFixed(1)}%</span></div>
            <svg class="chart-svg" id="im-chart" preserveAspectRatio="none"></svg>
            <div class="chart-tip" id="im-tip"></div>
          </div>
          ${noMkt ? '<div class="chart-box" style="margin-top:14px"><div class="chart-title"><span>Торговля на рынке</span></div><div class="op-hint">Не участвует в торговле на рынке — предмет нельзя купить или продать.</div></div>' : ''}
        </div>
        <div class="id-right">
          <div class="price-box">
            ${noMkt
              ? '<div class="price-big" style="font-size:15px">Цена пока не определена</div>'
              : `<div class="price-big">${fmt(price)} <small>₽ · ${wearOf(s.wear).short}${s.st ? ' ST' : ''}${s.pat != null || s.flt != null ? ' · паттерн' : ''}</small></div>`}
            ${noMkt
              ? '<div class="price-chg" style="color:var(--muted2)">Не участвует в торговле на рынке</div>'
              : `<div class="price-chg ${tr >= 0 ? 'up' : 'down'}">${tr >= 0 ? '+' : ''}${tr.toFixed(1)}% за последние тики</div>`}
            <div class="price-grid">
              <div class="price-cell"${noMkt ? ' style="display:none"' : ''}><div class="l">Купить</div><div class="v" style="color:var(--acc)">${fmt(buyP)} ₽</div></div>
              <div class="price-cell"${noMkt ? ' style="display:none"' : ''}><div class="l">Продать${s.pat != null || s.flt != null ? ' (копия)' : ''}</div><div class="v" style="color:var(--green)">${fmt(sellP)} ₽</div></div>
              <div class="price-cell"><div class="l">У тебя</div><div class="v">${ownAll} шт.</div></div>
              <div class="price-cell"><div class="l">В кейсах</div><div class="v">${(G.itemCases.get(it.id) || []).length}</div></div>
            </div>
            ${own ? `<button class="btn ghost full small" id="im-fav" style="margin-top:8px">${isFav ? '★ Убрать из избранного' : '☆ В избранное'}</button>` : ''}
          </div>

          <div>
            <div class="chart-title" style="margin-bottom:6px"><span>Износ</span><span style="color:var(--muted2);font-weight:700">цена зависит от состояния</span></div>
            <div class="wear-tabs" id="im-wears">
              ${wearList.map(w => `<button data-w="${w.code}" class="${s.wear === w.code ? 'on' : ''}" title="${w.ru}">${w.short}</button>`).join('')}
            </div>
          </div>

          ${it.st ? `<div class="set-row" style="border:0;padding:0"><div><div class="lbl">StatTrak™</div><div class="dsc">Счётчик убийств · +42% к цене</div></div><div class="toggle ${s.st ? 'on' : ''}" id="im-st"></div></div>` : ''}

          ${phases.length ? `<div>
            <div class="chart-title" style="margin-bottom:6px"><span>Фаза / паттерн</span></div>
            <div class="wear-tabs" id="im-phases" style="flex-wrap:wrap">
              <button data-ph="" class="${!s.phase ? 'on' : ''}">Любая</button>
              ${phases.map(p => `<button data-ph="${p}" class="${s.phase === p ? 'on' : ''}" title="×${(window.GamePatterns ? GamePatterns.phaseMult(p) : 1).toFixed(2)}">${p}</button>`).join('')}
            </div>
          </div>` : ''}

          <div class="trade-row"${noMkt ? ' style="display:none"' : ''}>
            <div class="trade-col">
              <h5>Купить</h5>
              <div class="qty-line">
                <button class="qty-btn" data-q="buy-">−</button>
                <input type="number" min="1" value="${s.buyQty}" id="im-bq">
                <button class="qty-btn" data-q="buy+">+</button>
              </div>
              <div class="own-price">
                <label for="im-bp">Своя цена</label>
                <div class="op-line">
                  <input type="number" min="1" id="im-bp" value="${s.buyPrice || buyP}">
                  <button class="op-reset" id="im-bp-reset" title="Вернуть цену рынка">${fmt(buyP)} ₽</button>
                </div>
                <div class="op-hint" id="im-bp-hint"></div>
              </div>
              <div class="total-line">Итого: <b>${fmtMoney((s.buyPrice || buyP) * s.buyQty)}</b></div>
              <button class="btn primary full" id="im-buy">${s.buyPrice && s.buyPrice < buyP ? 'Создать заявку' : 'Купить'}</button>
            </div>
            <div class="trade-col">
              <h5>Продать</h5>
              <div class="qty-line">
                <button class="qty-btn" data-q="sell-">−</button>
                <input type="number" min="1" value="${Math.min(s.sellQty, own || 1)}" id="im-sq">
                <button class="qty-btn" data-q="sell+">+</button>
              </div>
              <div class="own-price">
                <label for="im-sp">Своя цена</label>
                <div class="op-line">
                  <input type="number" min="1" id="im-sp" value="${s.sellPrice || sellP}">
                  <button class="op-reset" id="im-sp-reset" title="Вернуть цену рынка">${fmt(sellP)} ₽</button>
                </div>
                <div class="op-hint" id="im-sp-hint"></div>
              </div>
              <div class="total-line">Итого: <b style="color:var(--green)">${fmtMoney((s.sellPrice || sellP) * Math.min(s.sellQty, own))}</b></div>
              <button class="btn green full" id="im-sell" ${own && !isFav ? '' : 'disabled'}>${!own ? 'Нет в наличии' : isFav ? 'В избранном' : (s.sellPrice && s.sellPrice > sellP ? 'Выставить лот' : 'Продать')}</button>
            </div>
          </div>
          ${isFav && !noMkt ? '<div class="op-hint wait" style="margin-top:6px">★ Предмет в избранном — продажа недоступна. Убери из избранного, чтобы продать.</div>' : ''}

          ${variants.length ? `<div>
            <div class="chart-title" style="margin-bottom:4px"><span>Твои копии</span><span style="color:var(--muted2);font-weight:700">${noMkt ? 'в инвентаре' : 'нажми, чтобы выбрать копию для продажи'}</span></div>
            <div class="own-list">
              ${variants.map(v => `<button class="own-row ${v.k === curKey ? 'sel' : ''}" data-var="${encodeURIComponent(v.k)}">
                <span class="wtag">${wearOf(v.wear).short}</span>
                ${v.st ? '<span class="wtag" style="color:#ff8a4c">ST</span>' : ''}
                ${v.phase ? `<span class="wtag">${v.phase}</span>` : ''}
                <span class="pat-line">${patBadge(v.it, v.wear, v.flt, v.pat, v.phase)}</span>
                <span style="color:var(--muted2)">×${v.count}</span>
                <span class="p"${v.it.nm ? ' style="color:var(--muted2)" title="Цена пока не определена"' : ''}>${v.it.nm ? '—' : fmt(priceOfEx(v.it, v.wear, v.st, v.phase, v.pat, v.flt)) + ' ₽'}</span>
              </button>`).join('')}
            </div>
          </div>` : ''}

          ${casesWith.length ? `<div>
            <div class="chart-title" style="margin-bottom:4px"><span>Выпадает из</span></div>
            <div style="display:flex;gap:7px;flex-wrap:wrap">
              ${casesWith.map(cw => `<div class="pill" style="cursor:pointer" data-case-open="${cw.caseId}"><img src="assets/img/${G.cases.get(cw.caseId).img}" style="width:16px;height:16px;object-fit:contain">${G.cases.get(cw.caseId).nru}</div>`).join('')}
            </div>
          </div>` : ''}
        </div>
      </div>
    </div>
  `;

  document.querySelector('#im-close').onclick = () => closeOverlay('ov-item');
  const favBtn = document.querySelector('#im-fav');
  if (favBtn) favBtn.onclick = () => {
    const k = invKey(it.id, itemModalState.wear, itemModalState.st, itemModalState.phase,
      itemModalState.pat, itemModalState.flt);
    const on = !isFavKey(k);
    setFavKey(k, on);
    try { Audio2.click(); } catch (e) {}
    toast(on ? 'Добавлено в избранное' : 'Убрано из избранного', on ? 'Предмет защищён от продажи' : '', on ? 'gold' : 'info');
    renderItemModal(false);
    if (currentPage === 'inventory') renderInventory();
  };
  document.querySelectorAll('#im-wears button').forEach(b => b.onclick = () => {
    itemModalState.wear = b.dataset.w;
    itemModalState.phase = null;
    itemModalState.pat = null;
    itemModalState.flt = null;
    renderItemModal(true);
  });
  const stT = document.querySelector('#im-st');
  if (stT) stT.onclick = () => {
    itemModalState.st = !itemModalState.st;
    itemModalState.pat = null;
    itemModalState.flt = null;
    renderItemModal(true);
  };
  document.querySelectorAll('#im-phases button').forEach(b => b.onclick = () => {
    itemModalState.phase = b.dataset.ph || null;
    itemModalState.pat = null;
    itemModalState.flt = null;
    renderItemModal(true);
  });
  document.querySelectorAll('#item-modal [data-var]').forEach(b => b.onclick = () => {
    const v = parseKey(decodeURIComponent(b.dataset.var));
    itemModalState.wear = v.wear || itemModalState.wear;
    itemModalState.st = v.st;
    itemModalState.phase = v.phase;
    itemModalState.pat = v.pat;
    itemModalState.flt = v.flt;
    itemModalState.sellPrice = 0;
    itemModalState.sellQty = 1;
    renderItemModal(true);
  });
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const [kind, dir] = b.dataset.q.startsWith('buy') ? ['buy', b.dataset.q.slice(3)] : ['sell', b.dataset.q.slice(4)];
    const cur = kind === 'buy' ? itemModalState.buyQty : itemModalState.sellQty;
    const next = clamp(cur + (dir === '+' ? 1 : -1), 1, 9999);
    if (kind === 'buy') itemModalState.buyQty = next; else itemModalState.sellQty = next;
    renderItemModal(false);
  });
  document.querySelector('#im-bq').oninput = e => { itemModalState.buyQty = clamp(parseInt(e.target.value) || 1, 1, 9999); refreshTradeUI(); };
  document.querySelector('#im-sq').oninput = e => { itemModalState.sellQty = clamp(parseInt(e.target.value) || 1, 1, 9999); refreshTradeUI(); };

  /* своя цена: пустое поле или 0 — значит «как на рынке» */
  const bpI = document.querySelector('#im-bp');
  const spI = document.querySelector('#im-sp');
  bpI.oninput = () => { itemModalState.buyPrice = Math.max(0, Math.round(+bpI.value) || 0); refreshTradeUI(); };
  spI.oninput = () => { itemModalState.sellPrice = Math.max(0, Math.round(+spI.value) || 0); refreshTradeUI(); };
  bpI.onblur = () => { if (!itemModalState.buyPrice) { bpI.value = buyP; refreshTradeUI(); } };
  spI.onblur = () => { if (!itemModalState.sellPrice) { spI.value = sellP; refreshTradeUI(); } };
  document.querySelector('#im-bp-reset').onclick = () => {
    itemModalState.buyPrice = 0; bpI.value = buyP; refreshTradeUI();
  };
  document.querySelector('#im-sp-reset').onclick = () => {
    itemModalState.sellPrice = 0; spI.value = sellP; refreshTradeUI();
  };

  document.querySelector('#im-buy').onclick = () => {
    /* покупка всегда по базовой цене износа — без паттерна и фазы,
       иначе можно было бы купить Ruby/Sapphire по цене обычного скина */
    const baseBuy = buyPriceEx(it, itemModalState.wear, itemModalState.st, null);
    const ok = GameMarket.placeBuy(it.id, itemModalState.wear, itemModalState.st, null,
      itemModalState.buyQty, itemModalState.buyPrice || baseBuy);
    if (ok) {
      itemModalState.buyPrice = 0;
      renderItemModal(false);
      updateHeaderStats(); updateNavBadges();
      if (currentPage === 'market') renderMarket();
      if (currentPage === 'inventory') renderInventory();
      if (currentPage === 'home') renderHome();
      updateHeaderStats();
    }
  };
  document.querySelector('#im-sell').onclick = () => {
    const k = invKey(it.id, itemModalState.wear, itemModalState.st, itemModalState.phase,
      itemModalState.pat, itemModalState.flt);
    const have = G.state.inv[k] || 0;
    if (isFavKey(k)) { toast('Предмет в избранном', 'Убери его из избранного, чтобы продать', 'bad'); return; }
    if (!have) { toast('Нет такого варианта', 'Выбери износ, StatTrak™ или конкретную копию в списке «Твои копии»', 'bad'); }
    else if (GameMarket.placeSell(it.id, itemModalState.wear, itemModalState.st, itemModalState.phase,
      Math.min(itemModalState.sellQty, have), itemModalState.sellPrice || sellP,
      itemModalState.pat, itemModalState.flt)) {
      itemModalState.sellPrice = 0;
      renderItemModal(false);
      updateHeaderStats(); updateNavBadges();
      if (currentPage === 'market') renderMarket();
      if (currentPage === 'inventory') renderInventory();
      if (currentPage === 'home') renderHome();
      updateHeaderStats();
    }
  };
  document.querySelectorAll('[data-case-open]').forEach(p => p.onclick = () => {
    closeOverlay('ov-item');
    showCaseContents(p.dataset.caseOpen);
  });

  refreshTradeUI();
  drawItemChart();
}

/* пересчёт «Итого», подписей кнопок и подсказок об ожидании */
function refreshTradeUI() {
  const s = itemModalState;
  const it = G.items.get(s.id);
  if (!it || it.nm) return;
  /* покупка базового износа без фазы/паттерна */
  const buyP = buyPriceEx(it, s.wear, s.st, null);
  /* продажа — по выбранной конкретной копии */
  const sellP = sellPriceEx(it, s.wear, s.st, s.phase, s.pat, s.flt);
  const curKey = invKey(it.id, s.wear, s.st, s.phase, s.pat, s.flt);
  const own = G.state.inv[curKey] || 0;

  const bp = s.buyPrice || buyP;
  const sp = s.sellPrice || sellP;

  const lines = document.querySelectorAll('#item-modal .total-line');
  if (lines[0]) lines[0].innerHTML = `Итого: <b>${fmtMoney(bp * s.buyQty)}</b>`;
  if (lines[1]) lines[1].innerHTML = `Итого: <b style="color:var(--green)">${fmtMoney(sp * Math.min(s.sellQty, own))}</b>`;

  /* покупка: дешевле рынка = ждём исполнения */
  const buyHint = document.querySelector('#im-bp-hint');
  const buyBtn = document.querySelector('#im-buy');
  if (buyHint) {
    if (bp < buyP) {
      const sec = GameMarket.waitSeconds('buy', bp, buyP);
      const tot = bp * s.buyQty;
      buyHint.className = 'op-hint wait';
      if (!isFinite(sec)) {
        buyHint.innerHTML = `Слишком дёшево (−${Math.round((1 - bp / buyP) * 100)}% от рынка). Такую заявку <b>не исполнят</b>, пока цена не станет ближе к рынку. Деньги заморозятся: ${fmtMoney(tot)}`;
      } else {
        buyHint.innerHTML = `Ниже рынка на ${fmtMoney(buyP - bp)} (${Math.round((1 - bp / buyP) * 100)}%). Исполнение: <b>${GameMarket.waitText(sec)}</b> на штуку. Деньги заморозятся: ${fmtMoney(tot)}`;
      }
    } else if (bp > buyP) {
      buyHint.className = 'op-hint ok';
      buyHint.textContent = 'Дороже рынка не переплачиваем — купим по рыночной цене сразу';
    } else {
      buyHint.className = 'op-hint ok';
      buyHint.textContent = 'Цена рынка — покупка сразу';
    }
  }
  if (buyBtn) buyBtn.textContent = bp < buyP ? 'Создать заявку' : 'Купить';

  /* продажа: дороже рынка = лот висит, пока не купят */
  const sellHint = document.querySelector('#im-sp-hint');
  const sellBtn = document.querySelector('#im-sell');
  if (sellHint && own && isFavKey(curKey)) {
    sellHint.className = 'op-hint wait';
    sellHint.textContent = '★ Предмет в избранном — продажа недоступна';
  } else if (sellHint && own) {
    if (sp > sellP) {
      const sec = GameMarket.waitSeconds('sell', sp, sellP);
      sellHint.className = 'op-hint wait';
      if (!isFinite(sec)) {
        sellHint.innerHTML = `Слишком дорого (+${Math.round((sp / sellP - 1) * 100)}% к рынку). Такой лот <b>не купят</b>, пока цена не станет ближе к рынку.`;
      } else {
        sellHint.innerHTML = `Выше рынка на ${fmtMoney(sp - sellP)} (+${Math.round((sp / sellP - 1) * 100)}%). Ждать покупателя: <b>${GameMarket.waitText(sec)}</b> за штуку. Заберёшь ${fmtMoney(sp * Math.min(s.sellQty, own))}`;
      }
    } else if (sp < sellP) {
      sellHint.className = 'op-hint wait';
      sellHint.textContent = 'Дешевле рынка — уйдёт мгновенно, но потеряешь в цене';
    } else {
      sellHint.className = 'op-hint ok';
      sellHint.textContent = 'Цена рынка — продажа сразу';
    }
  } else if (sellHint) {
    sellHint.className = 'op-hint';
    sellHint.textContent = '';
  }
  if (sellBtn) {
    if (!own) { sellBtn.disabled = true; sellBtn.textContent = 'Нет в наличии'; }
    else if (isFavKey(curKey)) { sellBtn.disabled = true; sellBtn.textContent = 'В избранном'; }
    else { sellBtn.disabled = false; sellBtn.textContent = sp > sellP ? 'Выставить лот' : 'Продать'; }
  }
}

function drawItemChart() {
  const s = itemModalState;
  const it = G.items.get(s.id);
  if (!it || it.nm) return;
  const m = GameMarket.marketGet(it.id);
  const svg = document.querySelector('#im-chart');
  if (!svg) return;
  const h = m.history.slice(-80);
  const curMult = h[h.length - 1] || 1;
  const base = priceOfEx(it, s.wear, s.st, s.phase, s.pat, s.flt) / curMult;
  const data = h.map(v => base * v);
  const W = svg.clientWidth || 420, H = 150, pad = 6;
  const mn = Math.min(...data), mx = Math.max(...data), rng = mx - mn || 1;
  const pts = data.map((v, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (W - pad * 2);
    const y = H - pad - ((v - mn) / rng) * (H - pad * 2);
    return [x, y];
  });
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const area = line + ` L ${pts[pts.length - 1][0].toFixed(1)},${H} L ${pts[0][0].toFixed(1)},${H} Z`;
  const up = data[data.length - 1] >= data[0];
  const col = up ? '#2fd16b' : '#f0526a';
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <defs><linearGradient id="g${s.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${col}" stop-opacity=".26"/>
      <stop offset="100%" stop-color="${col}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#g${s.id})"/>
    <path d="${line}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="3" fill="${col}" stroke="#0d0f14" stroke-width="1.5"/>
  `;
  const box = svg.parentElement;
  const tip = document.querySelector('#im-tip');
  svg.onmousemove = e => {
    const rect = svg.getBoundingClientRect();
    const rel = (e.clientX - rect.left) / rect.width;
    const idx = clamp(Math.round(rel * (data.length - 1)), 0, data.length - 1);
    const [x, y] = pts[idx];
    tip.style.opacity = 1;
    tip.style.left = (x / W) * rect.width + 'px';
    tip.style.top = (y / H) * rect.height + 'px';
    tip.textContent = fmtMoney(data[idx]);
  };
  svg.onmouseleave = () => { tip.style.opacity = 0; };
}

/* =========================================================
   ОТКРЫТИЕ КЕЙСОВ
   ========================================================= */
let opening = null;
/* true, пока крутится открытие: не даём запустить второе поверх первого —
   иначе старый цикл оставался жить и окно с дропом висело открытым */
let openBusy = false;
/* номер текущего открытия: старые анимации/таймауты после закрытия окна
   не должны дописывать результат в новое */
let openGen = 0;
/* закрыть окно открытия и погасить все висящие анимации */
function closeOpenScreen() {
  openGen++;
  openBusy = false;
  closeOverlay('ov-open');
  const reels = document.querySelector('#reels');
  if (reels) reels.innerHTML = '';
  const res = document.querySelector('#open-result');
  if (res) { res.innerHTML = ''; res.classList.remove('show'); }
}

function openCaseFlow(caseId) {
  const c = G.cases.get(caseId);
  /* пока крутится предыдущее открытие — второй клик не должен плодить окна */
  if (openBusy) return;
  const maxCnt = caseOpenable(caseId);
  if (maxCnt <= 0) {
    toast(caseNeedsKey(c) ? 'Нужен кейс и ключ' : 'Нет кейса', 'Купи в разделе «Кейсы»', 'bad');
    return;
  }
  openCountModal(caseId, maxCnt);
}

function openCountModal(caseId, max) {
  const c = G.cases.get(caseId);
  document.querySelector('#cnt-info').innerHTML = `В наличии: <b style="color:#fff">${max}</b> × ${c.nru}`;
  const grid = document.querySelector('#cnt-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= 10; i++) {
    const b = el('button', '', i + '×');
    b.disabled = i > max;
    b.onclick = () => { closeOverlay('ov-count'); setTimeout(() => runOpen(caseId, i, false), 140); };
    grid.appendChild(b);
  }
  document.querySelector('#cnt-fast').onclick = () => { closeOverlay('ov-count'); setTimeout(() => runOpen(caseId, max, true), 140); };
  openOverlay('ov-count');
}

function runOpen(caseId, count, instant) {
  const c = G.cases.get(caseId);
  const maxCnt = caseOpenable(caseId);
  count = Math.min(count, maxCnt);
  if (count <= 0) return;

  /* защита от двойного запуска: пока крутится предыдущее открытие,
     второй вызов только запускал ещё один цикл и оставлял окно висеть */
  if (openBusy) { closeOverlay('ov-count'); return; }
  openBusy = true;
  const gen = openGen;

  /* сначала тратим бесплатные кейсы (подарок за вход), потом обычные с ключами */
  let freeLeft = Math.min(caseTotalCnt(caseId), caseFreeCnt(caseId));
  const cheapUsed = Math.min(freeLeft, count);
  if (cheapUsed > 0) {
    G.state.caseFree[caseId] = caseFreeCnt(caseId) - cheapUsed;
    if (G.state.caseFree[caseId] <= 0) delete G.state.caseFree[caseId];
    freeLeft -= cheapUsed;
  }
  const keyUsed = count - cheapUsed;
  /* ограниченные кейсы и ключи списываются первыми среди платных;
     бесплатные кейсы за вход всегда свободные */
  let boundCasesUsed = 0;
  if (keyUsed > 0) {
    boundCasesUsed = Math.min(boundCount('cases', caseId), keyUsed);
    if (boundCasesUsed > 0) boundTake('cases', caseId, boundCasesUsed);
  }
  let boundKeysUsed = 0;
  G.state.caseStock[caseId] = caseTotalCnt(caseId) - count;
  if (G.state.caseStock[caseId] <= 0) delete G.state.caseStock[caseId];
  if (keyUsed > 0 && caseNeedsKey(c)) {
    const kr = takeStock('keys', caseId, keyUsed);
    boundKeysUsed = kr ? kr.boundUsed : 0;
  }
  const dropBound = boundCasesUsed > 0 || boundKeysUsed > 0;

  const drops = [];
  for (let i = 0; i < count; i++) {
    const d = makeDropSafe(caseId);
    if (d) drops.push(d);
  }
  G.state.stats.opened += drops.length;
  G.state.stats.openedByCase = G.state.stats.openedByCase || {};
  G.state.stats.openedByCase[caseId] = (G.state.stats.openedByCase[caseId] || 0) + drops.length;
  if (isNY()) {
    G.state.stats.nyOpened = (G.state.stats.nyOpened || 0) + drops.length;
    incTask('nycase', drops.length);
  }
  if (drops.length >= 10) G.state.stats.bursts = (G.state.stats.bursts || 0) + 1;
  incTask('open', drops.length);
  drops.forEach(d => {
    addItem(d.it.id, d.wear, d.st, d.phase, d.pat, d.flt, dropBound);
    addXP(8 + rarityOf(d.it.r).ord * 4);
    const val = priceOfEx(d.it, d.wear, d.st, d.phase, d.pat, d.flt);
    const bd = G.state.stats.bestDrop;
    const bdIt = bd ? G.items.get(bd.id) : null;
    if (!bd || !bdIt || val > priceOfEx(bdIt, bd.wear, bd.st, bd.phase, bd.pat, bd.flt)) {
      G.state.stats.bestDrop = { id: d.it.id, wear: d.wear, st: d.st, phase: d.phase, pat: d.pat, flt: d.flt };
    }

    /* --- счётчики для достижений --- */
    const S = G.state.stats;
    S.seenRar = S.seenRar || {};
    S.seenRar[d.it.r] = (S.seenRar[d.it.r] || 0) + 1;
    if (val > (S.bestDropValue || 0)) S.bestDropValue = val;
    if (d.it.c === 'knife') S.knives = (S.knives || 0) + 1;
    if (d.it.c === 'gloves') S.gloves = (S.gloves || 0) + 1;
    if (d.st) S.stattrak = (S.stattrak || 0) + 1;
    if (d.phase) S.phases = (S.phases || 0) + 1;
    if (d.it.id === 'skin-m4a4-howl' || /howl/i.test(d.it.w || '')) S.hasHowl = true;

    if (rarityOf(d.it.r).ord >= 5) incTask('rare', 1);
    G.state.recent.push({ id: d.it.id, wear: d.wear, st: d.st, phase: d.phase, pat: d.pat, flt: d.flt });
    G.state.stats.totalDrops++;
  });
  if (G.state.recent.length > 30) G.state.recent = G.state.recent.slice(-30);
  saveGame();
  if (window.GameAch) window.GameAch.sync();

  if (instant || !G.state.settings.animations) {
    openBusy = false;
    showOpenResults(c, drops, true);
    return;
  }

  Audio2.playOpen();
  document.querySelector('#open-eyebrow').textContent = 'Открытие кейса';
  document.querySelector('#open-title').textContent = count > 1 ? `${c.nru} × ${count}` : c.nru;
  const rateRow = document.querySelector('#open-rate');
  rateRow.innerHTML = (GameMarket.caseOdds(caseId) || []).map(o => {
    const rr = rarityOf(o.r);
    const pc = o.pct;
    return `<div class="rate-pill" style="color:${rr.color}"><i></i>${rr.ru} ${pc.toFixed(pc < 1 ? 2 : 1)}%</div>`;
  }).join('');
  const reels = document.querySelector('#reels');
  reels.innerHTML = '';
  document.querySelector('#open-result').innerHTML = '';
  document.querySelector('#open-result').classList.remove('show');
  document.querySelector('#open-actions').innerHTML = `<button class="btn ghost" id="open-skip">Пропустить</button>`;
  openOverlay('ov-open');

  const single = count === 1;
  const reelEls = [];
  for (let i = 0; i < count; i++) {
    const r = el('div', 'reel' + (single ? ' single' : ''));
    r.innerHTML = `<div class="reel-track"></div><div class="reel-fade-l"></div><div class="reel-fade-r"></div><div class="reel-needle"></div>`;
    reels.appendChild(r);
    reelEls.push(r);
  }

  let finished = 0;
  const skippable = [];

  drops.forEach((d, idx) => {
    const reel = reelEls[idx];
    const track = reel.querySelector('.reel-track');
    const cardW = single ? 142 : 84;
    const gap = 8;
    const step = cardW + gap;
    const total = single ? 66 : 42;
    const winIndex = single ? 34 : 26;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < total; i++) {
      const it = i === winIndex ? d.it : G.items.get(pick(c.pool.flatMap(p => p.items))) || d.it;
      frag.appendChild(makeReelCard(it, i === winIndex, single));
    }
    track.appendChild(frag);

    const vw = reel.clientWidth;
    const winnerCenter = winIndex * step + cardW / 2;
    const jitter = (Math.random() * 2 - 1) * (cardW * 0.28);
    const targetX = vw / 2 - winnerCenter + jitter;
    const dur = REEL_DUR;
    const start = performance.now();

    const state = { done: false, finalize: null };
    state.finalize = () => {
      if (state.done) return;
      state.done = true;
      if (gen !== openGen) return;
      track.style.transform = `translateX(${targetX}px)`;
      const winCard = track.children[winIndex];
      if (winCard) winCard.classList.add('win');
      finished++;
      if (finished === drops.length) setTimeout(() => { if (gen === openGen) showOpenResults(c, drops, false); }, 650);
    };
    skippable.push(state);
    // страховка: если rAF заморожен (фон/энергосбережение), результат всё равно покажется
    setTimeout(() => state.finalize(), dur + 900);

    let lastTick = 0;
    function frame(now) {
      if (state.done) return;
      const p = Math.min((now - start) / dur, 1);
      const e = 1 - Math.pow(1 - p, 4.6);
      const x = targetX * e;
      track.style.transform = `translateX(${x}px)`;
      // тики
      const speed = 1 - p;
      if (speed > 0.06 && Math.random() < 0.28) Audio2.tick(900 + Math.random() * 500, 0.018, 0.028);
      if (p < 1) requestAnimationFrame(frame);
      else state.finalize();
    }
    requestAnimationFrame(frame);
  });

  document.querySelector('#open-skip').onclick = () => {
    skippable.forEach(s => s.finalize());
  };
}

function showOpenResults(c, drops, instant) {
  openBusy = false;
  document.querySelector('#open-eyebrow').textContent = instant ? 'Мгновенное открытие' : 'Результат';
  document.querySelector('#open-title').textContent = `${c.nru} · ${drops.length} шт.`;
  document.querySelector('#reels').innerHTML = '';
  const res = document.querySelector('#open-result');
  res.innerHTML = drops.map((d, i) => {
    const rr = rarityOf(d.it.r);
    return `<div class="res-card" style="--c:${rr.color};animation-delay:${i * 45}ms">
      ${d.st ? '<div class="st-tag">ST</div>' : ''}
      <img src="${itemImg(d.it)}" alt="">
      <div class="w">${d.it.w}${d.it.s ? ' | ' + d.it.s : ''}</div>
      <div class="muted" style="font-size:9px;font-weight:800">${wearOf(d.wear).short}${d.phase ? ' · ' + d.phase : ''}</div>
      ${d.pat != null || d.flt != null ? `<div class="pat-line" style="justify-content:center">${patBadge(d.it, d.wear, d.flt, d.pat, d.phase)}</div>` : ''}
      <div class="p">${fmt(priceOfEx(d.it, d.wear, d.st, d.phase, d.pat, d.flt))} ₽</div>
    </div>`;
  }).join('');
  res.classList.add('show');
  const totalVal = drops.reduce((a, d) => a + priceOfEx(d.it, d.wear, d.st, d.phase, d.pat, d.flt), 0);
  const dropVal = d => priceOfEx(d.it, d.wear, d.st, d.phase, d.pat, d.flt);
  const best = drops.slice().sort((a, b) => dropVal(b) - dropVal(a))[0];
  document.querySelector('#open-actions').innerHTML = `
    <div class="pill" style="font-size:12px">Всего: <b style="color:var(--acc);margin-left:4px">${fmtMoney(totalVal)}</b></div>
    <button class="btn ghost" id="open-inv">В инвентарь</button>
    <button class="btn primary" id="open-again">Открыть ещё</button>
  `;
  if (!instant) {
    Audio2.chime();
    const br = rarityOf(best.it.r);
    const patStr = patText(best.it, best.wear, best.flt, best.pat, best.phase);
    if (br.ord >= 5) {
      toast(`${ICO('🔥')} ${br.ru}!`, `${best.it.w} | ${best.it.s}${patStr ? ' · ' + patStr : ''}`, 'gold');
    } else {
      toast(`Дроп: ${best.it.w}`, `${best.it.s || ''}${patStr ? ' · ' + patStr : ''} · ${fmtMoney(dropVal(best))}`, 'good');
    }
  }
  document.querySelector('#open-inv').onclick = () => { closeOverlay('ov-open'); go('inventory'); };
  document.querySelector('#open-again').onclick = () => {
    const id = c.id;
    closeOverlay('ov-open');
    setTimeout(() => openCaseFlow(id), 120);
  };
  if (instant) {
    Audio2.playOpen();
    openOverlay('ov-open');
  }
  updateNavBadges(); updateHeaderStats(); renderProfile();
  if (currentPage === 'inventory') renderInventory();
  if (currentPage === 'home') renderHome();
}

function makeReelCard(it, win, single) {
  const rr = rarityOf(it.r);
  const e = el('div', 'r-card', `
    <img src="${itemImg(it)}" alt="" decoding="async">
    <div class="w">${it.w}</div>
    <div class="bar" style="background:${rr.color}"></div>
  `);
  e.style.setProperty('--c', rr.color);
  return e;
}

function makeDropSafe(caseId) {
  try { return GameMarket.makeDrop(caseId); } catch (e) { return null; }
}

/* =========================================================
   АПГРЕЙД
   ========================================================= */
const upg = {
  src: null, tgt: null,
  wear: 'FN',
  busy: false, last: null,
  inv: { q: '', cat: 'all', rar: 'all', sort: 'desc', page: 1 },
  catf: { q: '', cat: 'all', rar: 'all', sort: 'desc', page: 1 },
};

const UP_LIMIT = 60;
/* быстрые множители цели — без ×50/×100: там шанс падает до 1–2 % и играть неинтересно */
const UP_MULTS = [1.2, 1.5, 2, 3, 5, 10];

/* апгрейд работает с четырьмя видами предметов: скины, наклейки, агенты, музыка */
const UP_CATS = [
  ['all', 'Все'], ['weapon', 'Оружие'], ['knife', 'Ножи'], ['gloves', 'Перчатки'],
  ['sticker', 'Наклейки'], ['agent', 'Агенты'], ['music', 'Музыка'],
];

const upKindOf = e => e.kind || 'skin';
const upKeyOf = e => e.kind === 'skin' ? 'skin:' + (e.k || e.id) : e.kind + ':' + e.id;

function upValue(e) {
  if (!e) return 0;
  if (e.kind === 'sticker') return e.stk.p;
  if (e.kind === 'agent') return e.ag.p;
  if (e.kind === 'music') return e.mu.p;
  return priceOfEx(e.it, e.wear, e.st, e.phase, e.pat, e.flt);
}
const upSrcValue = () => upValue(upg.src);
const upTgtValue = () => upValue(upg.tgt);
/* шанс = отношение цен (без «пола»): дешёвый вход не может фармить дорогую цель */
const upChance = (a, b) => clamp((a / Math.max(1, b)) * 100 + primeUpgradeBonus(), 0, 92);
const UP_MAX_MULT = 50;   // максимальная разница цен «цель / источник»
/* апгрейд имеет смысл только вверх по цене и не дальше ×50 */
const upReady = () => {
  const a = upSrcValue(), b = upTgtValue();
  return !!(upg.src && upg.tgt && a > 0 && b > a && b <= a * UP_MAX_MULT);
};
function upBlockReason() {
  if (!upg.src || !upg.tgt) return '';
  const a = upSrcValue(), b = upTgtValue();
  if (a <= 0) return 'Нельзя оценить предмет';
  if (b <= a) return 'Цель должна быть дороже';
  if (b > a * UP_MAX_MULT) return `Слишком большая разница (макс. ×${UP_MAX_MULT})`;
  return '';
}

/* ----- быстрый подбор цели по множителю (×2, ×5, …) -----
   Ищем в каталоге предмет, цена которого ближе всего к «свой предмет × множитель».
   Сначала смотрим в текущей вкладке фильтра (категория), потом во всём каталоге. */
function upPickForMult(mult) {
  if (!upg.src) { toast('Сначала выбери свой предмет', 'Из инвентаря внизу страницы', 'bad'); return; }
  const srcVal = upSrcValue();
  if (srcVal <= 0) { toast('Нельзя оценить предмет', '', 'bad'); return; }
  const want = srcVal * mult;
  const weigh = e => {
    const v = upValue(e);
    if (v <= srcVal || v > srcVal * UP_MAX_MULT) return Infinity;
    return Math.abs(Math.log(v / want));
  };
  const sortPool = arr => arr.slice().sort((a, b) => weigh(a) - weigh(b));

  let pick = null;
  const catf = upg.catf;
  if (catf.cat && catf.cat !== 'all') {
    const narrowed = upCatalogEntries().filter(e => upCatOf(e) === catf.cat);
    pick = sortPool(narrowed)[0] || null;
  }
  if (!pick) pick = sortPool(upCatalogEntries())[0] || null;
  if (!pick) { toast('Не нашлось подходящей цели', '', 'bad'); return; }

  upg.tgt = pick;
  upg.last = null;
  renderUpgrade();
  const realMult = upValue(pick) / Math.max(1, srcVal);
  toast(
    `Цель на ×${fmtMult(realMult)}`,
    `${upMeta(pick).name} · шанс ${upChance(srcVal, upValue(pick)).toFixed(1)}%`,
    'gold'
  );
}

/* ----- «Рекомендуемое»: только цели с реальным шансом -----
   Игроку неинтересно видеть ×50 и 2% — рекомендуем то, что действительно
   может выпасть: шанс 40–88 %, множитель максимум ×2,5. */
const UP_REC_CHANCES = [85, 76, 68, 60, 52, 44];
const UP_REC_MIN = 40, UP_REC_MAX = 88;

function upRecommended() {
  if (!upg.src) return [];
  const srcVal = upSrcValue();
  if (srcVal <= 0) return [];
  const pool = upCatalogEntries()
    .filter(e => {
      const v = upValue(e);
      if (v <= srcVal || v > srcVal * UP_MAX_MULT) return false;
      if (upg.catf.cat !== 'all' && upCatOf(e) !== upg.catf.cat) return false;
      return true;
    })
    .map(e => {
      const v = upValue(e);
      return { e, v, mult: v / srcVal, chance: upChance(srcVal, v) };
    })
    .filter(x => x.chance >= UP_REC_MIN && x.chance <= UP_REC_MAX)
    .sort((a, b) => b.v - a.v);

  if (!pool.length) return [];

  /* на каждый желаемый шанс берём ближайший по шансу предмет */
  const out = [];
  const used = new Set();
  for (const want of UP_REC_CHANCES) {
    let best = null, bestD = Infinity;
    for (const x of pool) {
      if (used.has(upKeyOf(x.e))) continue;
      const d = Math.abs(x.chance - want);
      if (d < bestD) { bestD = d; best = x; }
    }
    if (!best || bestD > 8) continue;
    used.add(upKeyOf(best.e));
    out.push(best);
  }
  if (!out.length) out.push(...pool.slice(0, 4));
  return out.slice(0, 6).sort((a, b) => a.chance - b.chance);
}

function upRecHtml() {
  if (!upg.src) {
    return `<div class="uprec">
      <div class="uprec-head">Рекомендуемое <span class="hint">выбери свой предмет — подскажем цели</span></div>
      <div class="uprec-empty">${ISVG('sparkles')} Пока нечего рекомендовать</div>
    </div>`;
  }
  const list = upRecommended();
  if (!list.length) {
    return `<div class="uprec">
      <div class="uprec-head">Рекомендуемое</div>
      <div class="uprec-empty">${ISVG('question')} Подходящих целей нет — подними цену своего предмета</div>
    </div>`;
  }
  return `<div class="uprec">
    <div class="uprec-head">Рекомендуемое <span class="hint">цели с реальным шансом · нажми, чтобы выбрать</span></div>
    <div class="uprec-grid">
      ${list.map(x => {
        const m = upMeta(x.e);
        return `<button class="uprec-card" style="--c:${m.color}" data-uprec="${encodeURIComponent(x.e.kind === 'skin' ? 'skin:' + x.e.id : x.e.kind + ':' + x.e.id)}" title="${m.name}">
          <span class="uprec-mult">×${fmtMult(x.mult)}</span>
          <span class="uprec-img"><img src="${m.img}" alt="" decoding="async"></span>
          <span class="uprec-nm">${e2short(m.name)}</span>
          <span class="uprec-pr">${fmtMoney(x.v)}</span>
          <span class="uprec-ch">${x.chance.toFixed(1)}%</span>
        </button>`;
      }).join('')}
    </div>
  </div>`;
}

/* короткое имя для плиток рекомендаций */
function e2short(s) {
  const cut = String(s).replace(/^★\s*/, '');
  return cut.length > 26 ? cut.slice(0, 25) + '…' : cut;
}

function upMeta(e) {
  if (e.kind === 'sticker') {
    return { img: 'assets/img/' + e.stk.img, name: stkNameRu(e.stk), sub: 'Наклейка', color: e.stk.col || '#b0c3d9', rar: STK_KIND_RU[e.stk.tru] || 'Наклейка' };
  }
  if (e.kind === 'agent') {
    return { img: 'assets/img/' + e.ag.img, name: e.ag.n, sub: e.ag.teamRu, color: e.ag.col, rar: e.ag.rar };
  }
  if (e.kind === 'music') {
    return {
      img: 'assets/img/' + e.mu.img,
      name: e.mu.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, ''),
      sub: e.mu.st ? 'StatTrak™ · музыка' : 'Музыкальный набор',
      color: e.mu.st ? '#cf6a32' : '#ffc531', rar: 'Музыка',
    };
  }
  const it = e.it;
  return {
    img: itemImg(it), name: it.w + (it.s ? ' | ' + it.s : ''), sub: wearOf(e.wear).short,
    color: rarityOf(it.r).color, rar: rarityOf(it.r).ru,
  };
}

function upSlotHtml(side) {
  const s = side === 'src' ? upg.src : upg.tgt;
  if (!s) {
    return `<div class="uga-slot empty" id="up-${side}">
      <div class="ph">${side === 'src' ? '+' : '?'}</div>
      <div class="hint-main">${side === 'src' ? 'Выбери свой предмет' : 'Выбери цель'}</div>
      <div class="lbl">${side === 'src' ? 'из инвентаря снизу' : 'из каталога справа'}</div>
    </div>`;
  }
  const m = upMeta(s);
  const val = side === 'src' ? upSrcValue() : upTgtValue();
  const sub = s.kind === 'skin'
    ? `${wearOf(s.wear).short}${s.st ? ' · StatTrak™' : ''}${s.phase ? ' · ' + s.phase : ''}`
    : m.sub;
  const patLine = s.kind === 'skin' && (s.pat != null || s.flt != null)
    ? `<div class="pat-line">${patBadge(s.it, s.wear, s.flt, s.pat, s.phase)}</div>` : '';
  return `<div class="uga-slot filled" id="up-${side}" style="--c:${m.color}">
    <div class="clr" id="up-${side}-clr">${ISVG('cross')}</div>
    <div class="im"><img src="${m.img}" alt=""></div>
    <div class="nm">${m.name}</div>
    <div class="wt">${sub}</div>
    ${patLine}
    <div class="pr">${fmtMoney(val)}</div>
    <div class="rr" style="color:${m.color}">${m.rar}</div>
  </div>`;
}

/* все предметы инвентаря в одной модели */
function upInvEntries() {
  const out = [];
  for (const e of invEntries()) {
    if (isWinterExclusive(e.it)) continue;
    out.push({ kind: 'skin', k: e.k, id: e.it.id, it: e.it, wear: e.wear, st: e.st, phase: e.phase, pat: e.pat, flt: e.flt, count: e.count });
  }
  for (const e of stickerEntries()) out.push({ kind: 'sticker', id: e.id, stk: e.st, count: e.count });
  for (const id in G.state.agentsOwned) {
    const n = G.state.agentsOwned[id]; const ag = G.agentMap.get(id);
    if (n > 0 && ag) out.push({ kind: 'agent', id, ag, count: n });
  }
  for (const id in G.state.musicOwned) {
    const n = G.state.musicOwned[id]; const mu = G.musicMap.get(id);
    if (n > 0 && mu) out.push({ kind: 'music', id, mu, count: n });
  }
  return out;
}

/* весь каталог: чистые скины из кейсов + наклейки (без ценовых аномалий) + агенты + музыка */
function upCatalogEntries() {
  const w = upg.wear || 'FN';
  const skins = (G.itemList || []).filter(it => it && G.itemCases && G.itemCases.has(it.id) && !isWinterExclusive(it));
  const out = skins.map(it => ({
    kind: 'skin', id: it.id, it,
    wear: w, st: false, phase: null,
  }));
  for (const s of G.stickers) {
    if (!s || (s.p || 0) > 2000000) continue;   // Plopski и прочие аномалии — вне апгрейда
    out.push({ kind: 'sticker', id: s.id, stk: s });
  }
  for (const a of G.agents) out.push({ kind: 'agent', id: a.id, ag: a });
  for (const m of G.music) out.push({ kind: 'music', id: m.id, mu: m });
  return out;
}

function upHay(e) {
  if (e.kind === 'sticker') return (stkNameRu(e.stk) + ' ' + e.stk.n).toLowerCase();
  if (e.kind === 'agent') return (e.ag.n + ' ' + (e.ag.coll || '')).toLowerCase();
  if (e.kind === 'music') return e.mu.n.toLowerCase();
  return nameHay(e.it);
}

function upCatOf(e) {
  if (e.kind !== 'skin') return e.kind;
  return e.it.c;
}

function fmtMult(x) {
  if (!isFinite(x)) return '∞';
  if (x >= 1000) return (x / 1000).toFixed(x >= 10000 ? 0 : 1).replace('.', ',') + 'к';
  if (x >= 100) return x.toFixed(0);
  return x.toFixed(2);
}

function renderUpgrade() {
  const box = document.querySelector('#p-upgrade');
  const src = upg.src, tgt = upg.tgt;
  const srcVal = upSrcValue(), tgtVal = upTgtValue();
  const both = !!(src && tgt);
  const chance = both ? upChance(srcVal, tgtVal) : 0;
  const mult = both ? tgtVal / Math.max(1, srcVal) : 0;
  const ready = upReady();
  const st = upg.wear;

  box.innerHTML = `
    ${upg.last ? `<div class="upg-last ${upg.last.win ? 'win' : 'lose'}">
      <b>${upg.last.win ? 'Последний апгрейд удался' : 'Последний апгрейд провален'}</b>
      <span>${upg.last.name} · ${fmtMoney(upg.last.value)}</span>
    </div>` : ''}

    <div class="uga">
      <div class="uga-side">
        <div class="uga-cap">Твой предмет</div>
        ${upSlotHtml('src')}
      </div>

      <div class="uga-mid">
        ${ugGaugeHtml(ready ? chance : 0, ready)}
        <div class="uga-mult ${both ? (mult < 1 ? 'bad' : 'good') : 'dim'}">
          ${both ? `×${fmtMult(mult)}` : '×—'}
        </div>
        <div class="uga-chances">
          <span class="win"><i></i>${ready ? chance.toFixed(1) : '0'}%</span>
          <span class="lose"><i></i>${ready ? (100 - chance).toFixed(1) : '100'}%</span>
        </div>
        ${primeUpgradeBonus() > 0 ? `<div class="upg-prime-bonus">${primeBadgeHtml(primeTier())} +${String(primeUpgradeBonus()).replace('.', ',')} п.п. к шансу</div>` : ''}
        <div class="uga-mults" id="up-mults">
          ${UP_MULTS.map(m => `<button class="uga-multbtn" data-upmult="${m}" ${upg.src ? '' : 'disabled'}>×${fmtMult(m)}</button>`).join('')}
        </div>
        <div class="ug-result" id="ug-res"></div>
        <button class="btn uga-go" id="up-do" ${!ready || upg.busy ? 'disabled' : ''}>
          ${upg.busy ? 'Крутим…' : !both ? 'Выбери предмет и цель' : !ready ? (upBlockReason() || 'Цель должна быть дороже') : 'Улучшить'}
        </button>
      </div>

      <div class="uga-side">
        <div class="uga-cap">Цель апгрейда</div>
        ${upSlotHtml('tgt')}
      </div>
    </div>

    ${upRecHtml()}

    <div class="uga-tabs-row">
      <div class="seg" id="up-wear">
        ${G.data.wear.map(w => `<button data-w="${w.code}" class="${upg.wear === w.code ? 'on' : ''}">${w.short}</button>`).join('')}
      </div>
      <span class="hint">Износ цели — цены считаются по выбранному состоянию · шаблон и float переходят от источника</span>
    </div>

    <div class="uga-cols">
      <div class="uga-card">
        <div class="uga-card-top">
          <h3>Мой инвентарь <b>${upInvEntries().length}</b></h3>
        </div>
        <div class="search uga-search">
          <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
          <input id="up-iq" placeholder="Поиск в инвентаре…" value="${upg.inv.q}">
        </div>
        <div class="uga-grid uga-grid-inv" id="up-inv"></div>
        <div class="uga-more" id="up-inv-more"></div>
      </div>

      <div class="uga-card">
        <div class="uga-card-top">
          <h3>Прокачать до <b id="up-cnt">0</b></h3>
          <select class="select" id="up-rar">
            <option value="all">Любая редкость</option>
            ${['extraordinary', 'covert', 'classified', 'restricted', 'milspec', 'industrial', 'consumer'].map(r =>
              `<option value="${r}" ${upg.catf.rar === r ? 'selected' : ''}>${rarityOf(r).ru}</option>`).join('')}
          </select>
          <select class="select" id="up-sort">
            <option value="asc" ${upg.catf.sort === 'asc' ? 'selected' : ''}>Сначала дешёвые</option>
            <option value="desc" ${upg.catf.sort === 'desc' ? 'selected' : ''}>Сначала дорогие</option>
          </select>
        </div>
        <div class="search uga-search">
          <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
          <input id="up-cq" placeholder="Поиск цели: AK-47, Karambit…" value="${upg.catf.q}">
        </div>
        <div class="uga-grid uga-grid-cat" id="up-cat-grid"></div>
        <div class="uga-more" id="up-cat-more"></div>
      </div>
    </div>
  `;

  /* износ */
  document.querySelectorAll('#up-wear button').forEach(b => b.onclick = () => {
    upg.wear = b.dataset.w;
    upg.inv.page = 1; upg.catf.page = 1;
    if (upg.tgt && upg.tgt.kind === 'skin') upg.tgt = { ...upg.tgt, wear: upg.wear };
    renderUpgrade();
  });

  /* инвентарь */
  const iq = document.querySelector('#up-iq');
  iq.oninput = () => { upg.inv.q = iq.value; upg.inv.page = 1; renderUpPool(); };
  iq.onkeydown = e => { if (e.key === 'Escape') { iq.value = ''; upg.inv.q = ''; renderUpPool(); } };

  /* каталог */
  const cq = document.querySelector('#up-cq');
  cq.oninput = () => { upg.catf.q = cq.value; upg.catf.page = 1; renderUpPool(); };
  cq.onkeydown = e => { if (e.key === 'Escape') { cq.value = ''; upg.catf.q = ''; renderUpPool(); } };
  const rar = document.querySelector('#up-rar');
  rar.onchange = () => { upg.catf.rar = rar.value; upg.catf.page = 1; renderUpPool(); };
  const sort = document.querySelector('#up-sort');
  sort.onchange = () => { upg.catf.sort = sort.value; upg.catf.page = 1; renderUpPool(); };

  /* быстрые множители */
  document.querySelectorAll('#up-mults [data-upmult]').forEach(b => b.onclick = () => {
    if (b.disabled) return;
    upPickForMult(Number(b.dataset.upmult));
  });

  /* карточки «Рекомендуемое» */
  document.querySelectorAll('#p-upgrade [data-uprec]').forEach(b => b.onclick = () => {
    const key = decodeURIComponent(b.dataset.uprec);
    const e = upCatalogEntries().find(x => (x.kind === 'skin' ? 'skin:' + x.id : x.kind + ':' + x.id) === key);
    if (!e) return;
    upg.tgt = e;
    upg.last = null;
    renderUpgrade();
  });

  renderUpPool();

  const clrS = document.querySelector('#up-src-clr');
  if (clrS) clrS.onclick = e => { e.stopPropagation(); upg.src = null; upg.last = null; renderUpgrade(); };
  const clrT = document.querySelector('#up-tgt-clr');
  if (clrT) clrT.onclick = e => { e.stopPropagation(); upg.tgt = null; upg.last = null; renderUpgrade(); };
  document.querySelector('#up-src').onclick = () => {
    const el = document.querySelector('#up-iq');
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
  };
  document.querySelector('#up-tgt').onclick = () => {
    const el = document.querySelector('#up-cq');
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.focus(); }
  };
  const doBtn = document.querySelector('#up-do');
  if (doBtn) doBtn.onclick = doUpgrade;
}

function upFilteredList(which) {
  const f = which === 'inv' ? upg.inv : upg.catf;
  const q = f.q.trim().toLowerCase();
  const cmp = (a, b) => f.sort === 'asc' ? a - b : b - a;

  const match = e => {
    if (q && !upHay(e).includes(q)) return false;
    if (f.cat !== 'all' && upCatOf(e) !== f.cat) return false;
    if (f.rar !== 'all') {
      const r = e.kind === 'skin' ? e.it.r : '';
      if (r !== f.rar) return false;
    }
    return true;
  };

  if (which === 'inv') {
    const list = upInvEntries().filter(match);
    list.sort((a, b) => cmp(upValue(a), upValue(b)));
    return { list, total: list.length, page: f.page };
  }

  const all = upCatalogEntries().filter(match);
  all.sort((a, b) => cmp(upValue(a), upValue(b)));
  /* если источник выбран — справа сразу идут цели от цены своего предмета и выше,
     всё, что дешевле, апгрейду не подходит и просто не показываем */
  if (upg.src) {
    const sv = upSrcValue();
    const usable = all.filter(e => upValue(e) > sv);
    usable.sort((a, b) => upValue(a) - upValue(b));
    return { list: usable.slice(0, f.page * UP_LIMIT), total: usable.length, page: f.page };
  }
  return { list: all.slice(0, f.page * UP_LIMIT), total: all.length, page: f.page };
}

function upPoolCard(e, isInv) {
  const m = upMeta(e);
  const val = upValue(e);
  const selKey = isInv ? upKeyOf(e) : (e.kind === 'skin' ? 'skin:' + e.id : e.kind + ':' + e.id);
  const sel = isInv
    ? (upg.src && upKeyOf(upg.src) === selKey)
    : (upg.tgt && upKeyOf(upg.tgt) === selKey && (e.kind !== 'skin' || upg.tgt.wear === e.wear));
  const tooCheap = !isInv && upg.src && val <= upSrcValue();
  const tooFar = !isInv && upg.src && !tooCheap && val > upSrcValue() * UP_MAX_MULT;
  const chance = (!isInv && upg.src && !tooCheap && !tooFar) ? upChance(upSrcValue(), val) : null;
  const wearLine = e.kind === 'skin'
    ? `${wearOf(e.wear).short}${e.st ? ' ST' : ''}${e.phase ? ' · ' + e.phase : ''}`
    : m.sub;
  return `<div class="uga-item ${sel ? 'sel' : ''} ${tooCheap || tooFar ? 'cheap' : ''}" style="--c:${m.color}" data-uk="${encodeURIComponent(selKey)}" title="${m.name}">
    <img src="${m.img}" alt="" decoding="async">
    <div class="w">${e.kind === 'skin' ? e.it.w : m.name}</div>
    <div class="s">${e.kind === 'skin' ? (e.it.s || '') : m.rar}</div>
    <div class="wear">${wearLine}${isInv ? ' ×' + e.count : ''}</div>
    ${isInv && e.kind === 'skin' && (e.pat != null || e.flt != null) ? `<div class="pat-line">${patBadge(e.it, e.wear, e.flt, e.pat, e.phase)}</div>` : ''}
    <div class="p">${fmt(val)} ₽</div>
    ${chance != null ? `<div class="ch">${chance.toFixed(1)}%</div>` : tooCheap ? '<div class="ch dim">дешевле</div>' : tooFar ? `<div class="ch dim">×&gt;${UP_MAX_MULT}</div>` : ''}
  </div>`;
}

function renderUpPool() {
  ['inv', 'cat'].forEach(which => {
    const pool = document.querySelector(which === 'inv' ? '#up-inv' : '#up-cat-grid');
    if (!pool) return;
    const { list, total, page } = upFilteredList(which);

    if (which === 'cat') {
      const cnt = document.querySelector('#up-cnt');
      if (cnt) cnt.textContent = total;
    }

    const moreWrap = document.querySelector(which === 'inv' ? '#up-inv-more' : '#up-cat-more');
    if (moreWrap) {
      moreWrap.innerHTML = list.length < total
        ? `<button class="btn ghost" data-more="${which}">Показать ещё ${Math.min(UP_LIMIT, total - list.length)}</button>` : '';
      const more = moreWrap.querySelector('button');
      if (more) more.onclick = () => {
        (which === 'inv' ? upg.inv : upg.catf).page++;
        renderUpPool();
      };
    }

    if (!list.length) {
      pool.innerHTML = `<div class="empty-state" style="padding:26px;grid-column:1/-1">Ничего не найдено</div>`;
      return;
    }

    const inv = which === 'inv';
    pool.innerHTML = list.map(e => upPoolCard(e, inv)).join('');
    pool.querySelectorAll('[data-uk]').forEach(t => t.onclick = () => {
      const key = decodeURIComponent(t.dataset.uk);
      const e = list.find(x => upKeyOf(x) === key);
      if (!e) return;
      if (inv) upg.src = e;
      else upg.tgt = e;
      upg.last = null;
      renderUpgrade();
    });
  });
}

/* круговая шкала апгрейда: полный оборот 360°, 0% — низ кольца, золотая зона растёт от низа вверх */
const UG_C = 150, UG_R = 108;

/* дуга по кольцу: from → to (градусы, 0° — вправо, 90° — вниз); полный круг рисуем двумя полудугами */
function ugArcPath(from, to, r, C) {
  C = C == null ? UG_C : C;
  const sweep = to - from;
  if (sweep <= 0.05) return 'M 0 0';
  if (sweep >= 359.95) {
    const mid = from + 180;
    return ugArcPath(from, mid, r, C) + ' ' + ugArcPath(mid, from + 359.99, r, C);
  }
  const pt = a => {
    const rad = (a * Math.PI) / 180;
    return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
  };
  const [x1, y1] = pt(from), [x2, y2] = pt(to);
  const large = sweep > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function ugGaugeHtml(chance, active) {
  const C = UG_C, R = UG_R;
  const ch = clamp(Number(chance) || 0, 0, 100);
  const half = 180 * ch / 100;               // половина золотой зоны: растёт от низа вверх в обе стороны
  const a0 = 90 - half, a1 = 90 + half;      // границы золотой зоны (90° — низ кольца)
  const pt = (a, r) => {
    const rad = (a * Math.PI) / 180;
    return [C + r * Math.cos(rad), C + r * Math.sin(rad)];
  };
  const startAngle = -half;                  // стрелка внизу шкалы (0%) у левой границы золотой зоны

  let ticks = '';
  for (let i = 0; i < 60; i++) {
    const a = 90 + i * 6;
    const major = i % 5 === 0;
    const [ax, ay] = pt(a, R + 16);
    const [bx, by] = pt(a, R + (major ? 27 : 21));
    ticks += `<line class="ug-tick ${major ? 'major' : ''}" x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>`;
  }

  /* снежинка в центре диска */
  let snow = '';
  for (let k = 0; k < 6; k++) {
    const a = (k * 60) * Math.PI / 180;
    snow += `<line x1="${(C + Math.cos(a) * 9).toFixed(1)}" y1="${(C + Math.sin(a) * 9).toFixed(1)}" x2="${(C + Math.cos(a) * 64).toFixed(1)}" y2="${(C + Math.sin(a) * 64).toFixed(1)}"/>`;
    for (const t of [0.56, 0.8]) {
      const bx = C + Math.cos(a) * 64 * t, by = C + Math.sin(a) * 64 * t;
      for (const sgn of [-1, 1]) {
        const a2 = a + sgn * 0.85;
        snow += `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${(bx + Math.cos(a2) * 11).toFixed(1)}" y2="${(by + Math.sin(a2) * 11).toFixed(1)}"/>`;
      }
    }
  }

  const [e0x, e0y] = pt(a0, R - 24), [e0x2, e0y2] = pt(a0, R + 13);
  const [e1x, e1y] = pt(a1, R - 24), [e1x2, e1y2] = pt(a1, R + 13);

  return `<div class="ugage ${active ? '' : 'off'}" id="up-gauge" data-chance="${ch}">
    <svg class="ugage-svg" viewBox="0 0 300 300">
      <defs>
        <linearGradient id="ug-grad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#ff9d18"/>
          <stop offset="50%" stop-color="#ffe066"/>
          <stop offset="100%" stop-color="#ff9d18"/>
        </linearGradient>
        <filter id="ug-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <circle class="ug-outer" cx="${C}" cy="${C}" r="${R + 40}"/>
      <!-- вся шкала = 100% -->
      <path class="ug-track" d="${ugArcPath(90, 450, R)}"/>
      <!-- красный сектор = провал -->
      <path class="ug-lose" id="ug-lose" d="${ugArcPath(a1, a0 + 360, R)}" style="opacity:${active ? .9 : .3}"/>
      <!-- золотой сектор = шанс успеха (растёт от низа вверх) -->
      <path class="ug-filln" id="ug-fill" d="${ugArcPath(a0, a1, R)}" style="opacity:${active ? 1 : .32}"/>
      ${ticks}

      <!-- границы золотой зоны -->
      <line class="ug-edge" x1="${e0x.toFixed(1)}" y1="${e0y.toFixed(1)}" x2="${e0x2.toFixed(1)}" y2="${e0y2.toFixed(1)}" style="opacity:${ch > 0.2 ? 1 : 0}"/>
      <line class="ug-edge" x1="${e1x.toFixed(1)}" y1="${e1y.toFixed(1)}" x2="${e1x2.toFixed(1)}" y2="${e1y2.toFixed(1)}" style="opacity:${ch < 99.8 ? 1 : 0}"/>

      <!-- тёмный диск и снежинка в центре -->
      <circle class="ug-disc" cx="${C}" cy="${C}" r="82"/>
      <g class="ug-snow">${snow}</g>

      <!-- стрелка-маркер поперёк кольца -->
      <g id="ug-needle" transform="rotate(${startAngle.toFixed(2)} ${C} ${C})" style="opacity:${active ? 1 : .3}">
        <line x1="${C}" y1="${C + R - 19}" x2="${C}" y2="${C + R + 15}" class="ug-needle-line"/>
        <circle cx="${C}" cy="${C + R + 15}" r="5.5" class="ug-needle-tip"/>
      </g>
    </svg>
    <div class="ugage-center">
      <div class="ugage-pct" id="ug-pct">${active ? ch.toFixed(1) + '%' : '—'}</div>
      <div class="ugage-lbl">шанс успеха</div>
    </div>
  </div>`;
}

/* угол стрелки по проценту шкалы (0% — низ кольца, по часовой стрелке) */
function ugAngle(pct) {
  const gauge = document.querySelector('#up-gauge');
  const ch = gauge ? Number(gauge.dataset.chance || 0) : 0;
  const half = 180 * clamp(ch, 0, 100) / 100;
  return clamp(pct, 0, 100) * 3.6 - half;
}

function ugSetNeedle(pct) {
  const g = document.querySelector('#ug-needle');
  if (g) g.setAttribute('transform', `rotate(${ugAngle(pct).toFixed(2)} 150 150)`);
}

/* без ограничения 0–100: для раскрутки на несколько оборотов */
function ugSetNeedleRaw(pct) {
  const gauge = document.querySelector('#up-gauge');
  const g = document.querySelector('#ug-needle');
  if (!g) return;
  const ch = gauge ? Number(gauge.dataset.chance || 0) : 0;
  const half = 180 * clamp(ch, 0, 100) / 100;
  g.setAttribute('transform', `rotate(${(pct * 3.6 - half).toFixed(2)} 150 150)`);
}

function ugSetArc(pct) {
  ugSetNeedleRaw(pct);
}

/* анимация стрелки: несколько оборотов с торможением и точным попаданием */
function animateUpNeedle(land, done) {
  const gauge = document.querySelector('#up-gauge');
  if (!gauge) { done(); return; }
  const dur = 2600;
  const turns = 4;                 // полных круга шкалы до остановки
  const total = 100 * turns + land; // пройденный путь по шкале
  const t0 = performance.now();
  let lastTick = 0;
  Audio2.tick(320, .05, .05, 'sine');
  // setInterval, а не rAF: в фоновой вкладке rAF замирает и апгрейд зависает
  const timer = setInterval(() => {
    const t = clamp((performance.now() - t0) / dur, 0, 1);
    // резкий старт, длинное торможение — как у настоящей рулетки
    const e = 1 - Math.pow(1 - t, 4);
    const pct = total * e;
    ugSetArc(pct);
    if (t < 1) {
      if (performance.now() - lastTick > 55) {
        lastTick = performance.now();
        Audio2.tick(660 + (pct % 100) * 4, .016, .018, 'square');
      }
    } else {
      clearInterval(timer);
      ugSetArc(land);
      Audio2.tick(380, .09, .05, 'sine');
      done();
    }
  }, 16);
}

/* списать источник апгрейда; возвращает { ok, boundUsed } или null */
function upTakeSrc(s) {
  if (s.kind === 'sticker') return removeStickerEx(s.id, 1);
  if (s.kind === 'agent') return takeStock('agents', s.id, 1);
  if (s.kind === 'music') return takeStock('music', s.id, 1);
  return removeItemEx(s.k, 1);
}
function upHasSrc(s) {
  if (s.kind === 'sticker') return (G.state.stickerInv[s.id] || 0) > 0;
  if (s.kind === 'agent') return (G.state.agentsOwned[s.id] || 0) > 0;
  if (s.kind === 'music') return (G.state.musicOwned[s.id] || 0) > 0;
  return (G.state.inv[s.k] || 0) > 0;
}
/* выдать цель апгрейда; bound — если среди источников был ограниченный предмет */
function upGiveTgt(t, got, bound) {
  if (t.kind === 'sticker') { addSticker(t.id, 1, bound); return; }
  if (t.kind === 'agent') { addStock('agents', t.id, 1, bound); return; }
  if (t.kind === 'music') { addStock('music', t.id, 1, bound); return; }
  addItem(t.it.id, t.wear, t.st, got ? got.phase : t.phase, got ? got.pat : null, got ? got.flt : null, bound);
}

function doUpgrade() {
  if (!upg.src || !upg.tgt || upg.busy) return;
  if (!upReady()) { toast(upBlockReason() || 'Цель должна быть дороже', 'Апгрейд — это повышение ценности', 'bad'); return; }
  const s = upg.src, t = upg.tgt;
  const srcVal = upSrcValue(), tgtVal = upTgtValue();
  const chance = upChance(srcVal, tgtVal);

  if (!upHasSrc(s)) { toast('Предмета нет', '', 'bad'); return; }
  const srcRm = upTakeSrc(s);
  if (!srcRm) { toast('Предмета нет', '', 'bad'); return; }
  const srcBound = srcRm.boundUsed > 0;

  /* бросок делаем сразу: исход фиксируется и сохраняется ДО анимации,
     поэтому перезагрузка/закрытие окна посреди прокрутки не вернёт предмет */
  const land = Math.random() * 100;
  const win = land < chance;

  const srcName = upMeta(s).name, tgtName = upMeta(t).name;

  if (win) {
    let got = null;
    if (t.kind === 'skin') {
      const gp = window.GamePatterns;
      const srcSkin = s.kind === 'skin';
      /* шаблон и float источника сохраняются; фаза — только если цель Doppler и у источника была фаза */
      const keepPhase = !!(gp && gp.familyOf(t.it) === 'doppler' && srcSkin && s.phase);
      got = {
        pat: srcSkin && s.pat != null ? s.pat : null,
        flt: srcSkin && s.flt != null ? s.flt : null,
        phase: keepPhase ? s.phase : '',   // '' — не роллить новую фазу в addItem
      };
    }
    upGiveTgt(t, got, srcBound);
    addXP(25);
    incTask('upgrade', 1);
    G.state.stats.upWins = (G.state.stats.upWins || 0) + 1;
    G.state.stats.bestUpValue = Math.max(G.state.stats.bestUpValue || 0, tgtVal);
    upg._winGot = got;
  } else {
    G.state.stats.upLosses = (G.state.stats.upLosses || 0) + 1;
    upg._winGot = null;
  }
  G.state.stats.upgrades = (G.state.stats.upgrades || 0) + 1;
  saveGame();
  if (window.GameAch) window.GameAch.sync();

  upg.busy = true;
  upg.last = null;
  renderUpgrade();

  animateUpNeedle(land, () => {
    const bar = document.querySelector('#up-gauge');
    if (bar) bar.classList.add(win ? 'hit-win' : 'hit-lose');
    const res = document.querySelector('#ug-res');
    const got = upg._winGot;
    const patStr = win && got && t.kind === 'skin' ? patText(t.it, t.wear, got.flt, got.pat, got.phase) : '';
    if (res) {
      res.className = 'ug-result show ' + (win ? 'win' : 'lose');
      res.innerHTML = win
        ? `<b>Успех!</b> Стрелка в золотой зоне — ${tgtName}${patStr ? ' (' + patStr + ')' : ''} твой`
        : `<b>Провал</b> Стрелка прошла мимо золотой зоны — ${srcName} сгорел`;
    }

    if (win) {
      Audio2.chime();
      toast('Апгрейд удался!', `${tgtName}${patStr ? ' · ' + patStr : ''} · ${fmtMoney(tgtVal)}`, 'gold');
    } else {
      Audio2.tick(150, .32, .06, 'sawtooth');
      toast('Апгрейд провален', `Потерян ${srcName} · ${fmtMoney(srcVal)}`, 'bad');
    }

    upg.last = {
      win,
      name: win ? tgtName + (patStr ? ' · ' + patStr : '') : srcName,
      value: win ? tgtVal : srcVal,
    };

    setTimeout(() => {
      upg.src = null;
      upg.tgt = null;
      upg.busy = false;
      upg._winGot = null;
      renderUpgrade();
      updateHeaderStats(); updateNavBadges(); renderProfile();
    }, 2200);
  });
}

/* =========================================================
   КОНТРАКТЫ
   ========================================================= */
const con = { sel: [], busy: false, last: null };

/* ---- контракты: выход только из чистых предметов кейсов; износ — по среднему float входов ---- */
const CON_K = 1.55; // потолок выхода к сумме входов (было 1.45 — чуть подняли шансы)
function conCleanPool(r) {
  return (G.itemList || []).filter(it => it && it.r === r && !isWinterExclusive(it) && G.itemCases && G.itemCases.has(it.id))
    .sort((a, b) => (a.p || 0) - (b.p || 0));
}
function conWearByFloat(f) {
  const fv = clamp(Number(f) || 0, 0, 1);
  return fv < 0.07 ? 'FN' : fv < 0.15 ? 'MW' : fv < 0.38 ? 'FT' : fv < 0.45 ? 'WW' : 'BS';
}
function conFloatOf(e) {
  if (e.flt != null && isFinite(Number(e.flt))) return +Number(e.flt);
  /* старые предметы без float: берём середину диапазона износа */
  const b = (window.GamePatterns && window.GamePatterns.WEAR_BOUNDS && window.GamePatterns.WEAR_BOUNDS[e.wear]) || [0.15, 0.38];
  return (b[0] + b[1]) / 2;
}
function conWearMult(code) {
  const w = (G.data.wear || []).find(x => x.code === code);
  return w ? w.mult : 1;
}
function conCalc(sel, nextRar) {
  const S = sel.reduce((a, e) => a + priceOfEx(e.it, e.wear, e.st, e.phase, e.pat, e.flt), 0);
  const avgF = sel.length ? sel.reduce((a, e) => a + conFloatOf(e), 0) / sel.length : 0;
  const outWear = conWearByFloat(avgF);
  const all = conCleanPool(nextRar);
  const fallback = all.length ? all : (G.itemList || []).filter(it => it && it.r === nextRar && !isWinterExclusive(it)).sort((a, b) => (a.p || 0) - (b.p || 0));
  /* float результата = средний float входов в пределах fmin/fmax предмета;
     износ и множитель считаем уже от этого float, чтобы «узкие» износы не давали лишнюю ценность */
  const cand = fallback.map(it => {
    const fmin = it.fmin != null ? it.fmin : 0;
    const fmax = it.fmax != null ? it.fmax : 1;
    const flt = +clamp(avgF, fmin, fmax).toFixed(6);
    const wear = conWearByFloat(flt);
    return { it, mult: conWearMult(wear) };
  });
  /* в пул попадают предметы, чья цена в своём износе не выше K × суммы входов */
  let pool = cand.filter(x => (x.it.p || 0) * x.mult * 1.03 <= CON_K * S).map(x => x.it);
  if (!pool.length && fallback.length) pool = [fallback[0]];
  return { pool, S, avgF, outWear };
}

/* выбор из пула: предметы подороже получают чуть больший вес (1–1.5×), чтобы шанс окупиться был повыше */
function conPick(pool, avgF) {
  if (!pool.length) return null;
  if (pool.length === 1) return pool[0];
  const val = it => {
    const fmin = it.fmin != null ? it.fmin : 0;
    const fmax = it.fmax != null ? it.fmax : 1;
    const wear = conWearByFloat(clamp(avgF, fmin, fmax));
    return (it.p || 0) * conWearMult(wear);
  };
  const ord = pool.map((it, i) => ({ it, v: val(it), i }))
    .sort((a, b) => a.v - b.v || a.i - b.i);
  const n = ord.length;
  const weight = i => 1 + 0.5 * (i / (n - 1));
  let total = 0;
  for (let i = 0; i < n; i++) total += weight(i);
  let r = Math.random() * total;
  for (let i = 0; i < n; i++) {
    r -= weight(i);
    if (r <= 0) return ord[i].it;
  }
  return ord[n - 1].it;
}

function renderContracts() {
  const box = document.querySelector('#p-contracts');
  const entries = invEntries().filter(e => e.it.r !== 'extraordinary' && e.it.r !== 'consumer' && !isWinterExclusive(e.it));
  const sel = con.sel;
  const rarity = sel.length ? sel[0].it.r : null;
  const rr = rarity ? rarityOf(rarity) : null;
  const nextOrd = rarity ? rarityOf(rarity).ord + 1 : 0;
  const nextRar = G.data.rarity && Object.keys(G.data.rarity).find(k => G.data.rarity[k].ord === nextOrd);

  box.innerHTML = `
    <div class="con-layout">
      <div class="card" style="padding:20px">
        <div class="section-title"><h2>Слоты контракта</h2><span class="hint">5 скинов одной редкости</span></div>
        <div class="con-slots" id="con-slots"></div>
        <div style="font-size:11.5px;color:var(--muted);font-weight:600" id="con-hint">
          ${sel.length ? `Выбрано ${sel.length} / 5 · ${rr.ru}` : 'Выбери 5 скинов одной редкости'} · износ результата — по среднему float входов
        </div>
      </div>
      <div class="con-result" id="con-result"></div>
    </div>
    <div class="card" style="padding:18px;margin-top:18px">
      <div class="section-title"><h2>Твои скины</h2><span class="hint">${entries.length} доступно</span></div>
      <div class="pool-grid" id="con-pool" style="max-height:420px"></div>
    </div>
  `;

  const slots = document.querySelector('#con-slots');
  slots.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const s = el('div', 'con-slot');
    if (sel[i]) {
      const e = sel[i];
      s.classList.add('filled');
      s.style.setProperty('--c', rarityOf(e.it.r).color);
      s.innerHTML = `<img src="${itemImg(e.it)}" alt=""><div class="rm">${ISVG('cross')}</div>`;
      s.onclick = () => { con.sel.splice(i, 1); renderContracts(); };
    } else s.textContent = '+';
    slots.appendChild(s);
  }

  const res = document.querySelector('#con-result');
  if (sel.length >= 5) {
    const cc = conCalc(sel, nextRar);
    res.innerHTML = `
      <div class="con-big-ic win">${ISVG('box')}</div>
      <div class="t">Готово к обмену</div>
      <div class="s">Получишь случайный скин редкости</div>
      <div class="rar-line" style="color:${rarityOf(nextRar).color};background:${rarityOf(nextRar).color}14">${rarityOf(nextRar).ru}</div>
      <div class="muted" style="font-size:11px;margin-top:8px;line-height:1.5">Предметов в пуле: <b>${cc.pool.length}</b><br>Средний float входов: <b>${cc.avgF.toFixed(3)}</b> (≈ ${wearOf(cc.outWear).short})</div>
      <button class="btn primary full" id="con-do">Создать контракт</button>
    `;
    document.querySelector('#con-do').onclick = doContract;
  } else if (con.last && !con.busy) {
    const l = con.last;
    const rr = rarityOf(l.it.r);
    res.innerHTML = `
      <div class="con-last-badge">Получено</div>
      <div class="con-last-img" style="--c:${rr.color}"><img src="${itemImg(l.it)}" alt=""></div>
      <div class="t">${l.it.w}${l.it.s ? ' | ' + l.it.s : ''}</div>
      <div class="s">${wearOf(l.wear).short}${l.st ? ' · StatTrak™' : ''}${l.phase ? ' · ' + l.phase : ''}</div>
      ${l.pat != null || l.flt != null ? `<div class="pat-line" style="justify-content:center">${patBadge(l.it, l.wear, l.flt, l.pat, l.phase)}</div>` : ''}
      <div class="rar-line" style="color:${rr.color};background:${rr.color}14">${rr.ru} · ${fmtMoney(priceOfEx(l.it, l.wear, l.st, l.phase, l.pat, l.flt))}</div>
      <button class="btn ghost full" id="con-again">Собрать ещё</button>
    `;
    document.querySelector('#con-again').onclick = () => { con.last = null; con.sel = []; renderContracts(); };
  } else {
    res.innerHTML = `
      <div class="con-big-ic">${ISVG('box')}</div>
      <div class="t">Итоговый скин</div>
      <div class="s">${sel.length ? `Ещё ${5 - sel.length} шт.` : 'Выбери скины слева'}</div>
      <button class="btn ghost full" disabled>Создать контракт</button>
    `;
  }

  const pool = document.querySelector('#con-pool');
  let list = entries.filter(e => !rarity || e.it.r === rarity);
  list.sort((a, b) => rarityOf(b.it.r).ord - rarityOf(a.it.r).ord || a.it.n.localeCompare(b.it.n));
  pool.innerHTML = list.map(e => {
    const r = rarityOf(e.it.r);
    return `<div class="pool-item" style="--c:${r.color}" data-k="${encodeURIComponent(e.k)}">
      <img src="${itemImg(e.it)}" alt="" decoding="async">
      <div class="w">${e.it.w}</div>
      <div class="muted" style="font-size:8.5px;font-weight:800">${wearOf(e.wear).short} × ${e.count}</div>
      <div class="pat-line">${patBadge(e.it, e.wear, e.flt, e.pat, e.phase)}</div>
      <div class="p">${fmt(priceOfEx(e.it, e.wear, e.st, e.phase, e.pat, e.flt))} ₽</div>
    </div>`;
  }).join('') || `<div class="empty-state">Нет подходящих скинов</div>`;
  pool.querySelectorAll('[data-k]').forEach(t => t.onclick = () => {
    if (con.sel.length >= 5) { toast('Максимум 5', '', 'bad'); return; }
    const k = decodeURIComponent(t.dataset.k);
    const p = parseKey(k);
    const it = G.items.get(p.id);
    if (con.sel.length && con.sel[0].it.r !== it.r) { toast('Нужна одна редкость', '', 'bad'); return; }
    if (con.sel.filter(x => x.k === k).length >= (G.state.inv[k] || 0)) { toast('Больше нет копий', '', 'bad'); return; }
    con.sel.push({ ...p, it, k });
    renderContracts();
  });
}

function doContract() {
  if (con.sel.length < 5 || con.busy) return;
  const rarity = con.sel[0].it.r;
  const nextOrd = rarityOf(rarity).ord + 1;
  const nextRar = Object.keys(G.data.rarity).find(k => G.data.rarity[k].ord === nextOrd);
  if (!nextRar) { toast('Нельзя улучшить', '', 'bad'); return; }
  const cc = conCalc(con.sel, nextRar);
  const pool = cc.pool;
  if (!pool.length) { toast('Нет предметов', '', 'bad'); return; }

  // предметы списываем сразу, чтобы нельзя было отправить контракт дважды
  const used = con.sel.slice();
  let usedBound = 0;
  used.forEach(e => { const rm = removeItemEx(e.k, 1); if (rm && rm.boundUsed > 0) usedBound++; });
  con.busy = true;

  const win = conPick(pool, cc.avgF);
  const gp = window.GamePatterns;
  /* float и износ результата — от среднего float входов (в пределах fmin/fmax предмета) */
  const fmin = win.fmin != null ? win.fmin : 0;
  const fmax = win.fmax != null ? win.fmax : 1;
  const flt = +clamp(cc.avgF, fmin, fmax).toFixed(6);
  const w = { wear: conWearByFloat(flt) };
  const st = !!win.st && Math.random() < 0.1;
  const pat = gp ? gp.rollTemplate() : null;
  const phase = gp ? gp.rollPhase(win) : null;
  const rr = rarityOf(nextRar);

  /* исход и награда фиксируются сразу, до анимации */
  addItem(win.id, w.wear, st, phase, pat, flt, usedBound > 0);
  addXP(20);
  incTask('contract', 1);
  G.state.stats.contracts = (G.state.stats.contracts || 0) + 1;
  G.state.stats.bestDropValue = Math.max(G.state.stats.bestDropValue || 0, priceOfEx(win, w.wear, st, phase, pat, flt));
  saveGame();
  if (window.GameAch) window.GameAch.sync();

  const res = document.querySelector('#con-result');
  const slotsBox = document.querySelector('#con-slots');
  if (slotsBox) slotsBox.classList.add('merging');
  if (res) {
    res.classList.add('merging');
    res.innerHTML = `
      <div class="con-merge" id="con-merge">
        <div class="con-merge-glow"></div>
        <div class="con-merge-ring"></div>
        ${used.map((e, i) => `<div class="con-fly" style="--i:${i};--a:${(i * 72 - 90)}deg">
          <img src="${itemImg(e.it)}" alt="">
        </div>`).join('')}
        <div class="con-fly-core"></div>
        <div class="con-flash"></div>
      </div>
      <div class="con-merge-txt" id="con-merge-txt">Сплавляем 5 предметов…</div>
    `;
  }
  Audio2.tick(520, .12, .05, 'sine');
  [1, 2, 3, 4].forEach((n, i) => setTimeout(() => Audio2.tick(620 + n * 90, .05, .04, 'triangle'), 220 + i * 230));
  setTimeout(() => Audio2.chime(), 1500);

  setTimeout(() => {
    const txt = document.querySelector('#con-merge-txt');
    if (txt) txt.textContent = 'Готово!';
    const m = document.querySelector('#con-merge');
    if (m) m.classList.add('burst');

    setTimeout(() => {
      con.sel = [];
      con.busy = false;
      con.last = { it: win, wear: w.wear, st, phase, pat, flt };
      renderContracts();
      updateHeaderStats(); updateNavBadges(); renderProfile();
      const pStr = patText(win, w.wear, flt, pat, phase);
      toast('Контракт создан!', `${win.w} | ${win.s} · ${wearOf(w.wear).short}${pStr ? ' · ' + pStr : ''}`, 'gold');
      // подсветим результат
      const again = document.querySelector('#con-result');
      if (again) again.classList.add('fresh');
    }, 620);
  }, 1450);
}

/* =========================================================
   ФОРТУНА (КОЛЕСО)
   ========================================================= */
const wheel = { spinning: false, rotation: 0 };
const WHEEL_PAID_COST = 2500;
const WHEEL_PAID_LIMIT = 3;   // платных спинов в день

/* сколько платных спинов осталось сегодня */
function wheelPaidLeft() {
  const wp = G.state.wheelPaid;
  if (!wp || wp.day !== todayKey()) return WHEEL_PAID_LIMIT;
  return Math.max(0, WHEEL_PAID_LIMIT - (wp.n || 0));
}

/* бонусные спины колеса за статус Prime: +1 в неделю (Prime), +2 в неделю (Prime Elite) */
function wheelPrimeTotal() { return primeTier(); }
function wheelPrimeLeft() {
  const total = primeTier();
  if (!total) return 0;
  const pw = G.state.primeWheel;
  if (!pw || pw.week !== weekKey()) return total;
  return Math.max(0, total - (pw.used || 0));
}

/* призы колеса: у каждого — настоящая картинка (скин / кейс) или монеты.
   Скины и кейсы закреплены по id; случайный скин (если вдруг без id) берётся только из чистого пула кейсов. */
function wheelPrizes() {
  const money = (v, w) => ({ type: 'money', v, label: '+' + fmt(v), w, tone: 'money' });
  const caseOf = (id, w) => {
    const c = G.cases.get(id);
    return c ? { type: 'case', caseId: c.id, img: `assets/img/${c.img}`, name: c.nru, label: 'Кейс', w, tone: 'item' } : null;
  };
  const skinOf = (id, w) => {
    const it = G.items.get(id);
    return it ? { type: 'skin', itemId: id, rarity: it.r, img: itemImg(it), name: `${it.w} | ${it.s || ''}`, label: 'Скин', w, tone: 'item' } : null;
  };

  /* зимняя фортуна: в новогодний сезон на колесе настоящие зимние скины CS2 */
  if (isNY()) {
    const winter = [
      money(1000, 12),
      caseOf('crate-4904', 9),             // Киловатт
      skinOf('skin-2a4119de0db9', 14),     // Glock-18 | Winterized
      money(5000, 10),
      skinOf('skin-e027a11f0d46', 9),      // AK-47 | Wintergreen
      caseOf('crate-4669', 8),             // CS20
      money(25000, 3),
      skinOf('skin-2ee351c33f47', 10),     // P90 | Glacier Mesh
      skinOf('skin-a5be0877a3d7', 7),      // AWP | Ice Coaled
      money(2000, 8),
      skinOf('skin-f10cd3871578', 6),      // AK-47 | Ice Coaled
      skinOf('skin-c747da872a60', 3),      // Sport Gloves | Frosty
    ].filter(Boolean);
    if (winter.length === 12) return winter;
  }

  return [
    money(500, 17),
    caseOf('crate-4904', 11),              // Киловатт
    money(1000, 13),
    skinOf('skin-9180ab4b5f86', 10),       // USP-S | Guardian (Restricted)
    money(2000, 10),
    caseOf('crate-4669', 8),               // CS20
    money(5000, 8),
    skinOf('skin-8190f382bffd', 5),        // USP-S | Monster Mashup (Classified)
    money(15000, 5),
    caseOf('crate-4288', 4),               // Кейс с перчатками
    skinOf('skin-7127818b09a6', 1),        // Glock-18 | Neo-Noir (Covert)
    money(25000, 1),
  ].filter(Boolean);
}

function renderWheel() {
  const box = document.querySelector('#p-wheel');
  const prizes = wheelPrizes();
  const nextFree = G.state.lastWheel + 86400000;
  const free = Date.now() >= nextFree;
  const paidCost = WHEEL_PAID_COST;
  const paidLeft = wheelPaidLeft();
  const canPaid = paidLeft > 0;
  const primeTotal = wheelPrimeTotal();
  const primeLeft = wheelPrimeLeft();
  const primeName = primeTotal >= 2 ? 'PRIME ELITE' : 'PRIME';
  const canSpin = free || primeLeft > 0 || canPaid;
  const totalW = prizes.reduce((a, x) => a + (x.w || 1), 0);

  const ny = isNY();
  box.innerHTML = `
    <div class="wheel-hero ${ny ? 'ny' : ''}">
      <div class="wheel-hero-ic">${ISVG(ny ? 'snow' : 'wheel')}</div>
      <div>
        <h2>${ny ? 'Зимняя фортуна' : 'Фортуна'}</h2>
        <p>${ny ? 'Новогоднее колесо с настоящими зимними скинами CS2 — один раз в сутки бесплатно!' : 'Крути колесо и выигрывай крутые призы — один раз в сутки бесплатно!'}</p>
      </div>
      ${ny ? '<div class="ny-pill wheel-ny-pill">Новый год</div>' : ''}
    </div>

    <div class="wheel-layout">
      <div class="wheel-main">
        <div class="wheel-wrap">
          <div class="wheel-arrow"></div>
          <div class="wheel-disc" id="wheel-disc"><canvas id="wheel-canvas" width="900" height="900"></canvas></div>
          <div class="wheel-hub">
            <svg viewBox="0 0 24 24"><path d="M12 2.6l2.6 6.6 7 .5-5.4 4.6 1.7 6.9L12 17.5 6.1 21.2l1.7-6.9L2.4 9.7l7-.5z"/></svg>
          </div>
          <div class="wheel-dots"></div>
        </div>
        <button class="spin-btn ${primeLeft > 0 && !free ? 'prime-spin' : ''}" id="spin-btn" ${wheel.spinning || !canSpin ? 'disabled' : ''}>
          <svg viewBox="0 0 24 24"><path d="M12 4V2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8z"/></svg>
          ${wheel.spinning ? 'Крутится…' : free ? 'Крутить бесплатно' : primeLeft > 0 ? `Бонусный спин ${primeName} · ${primeLeft}/${primeTotal}` : canPaid ? `Крутить колесо · ${fmtMoney(paidCost)} · ${paidLeft}/${WHEEL_PAID_LIMIT}` : 'Спины на сегодня закончились'}
        </button>
      </div>

      <div class="wheel-side">
        <div class="timer-card">
          <span class="tc-ic">${ISVG('gift')}</span>
          <div>
            <div class="l">Доступно <b>1 раз в сутки!</b></div>
            <div class="l2">Следующий бесплатный спин через:</div>
            <div class="v" id="wheel-timer">--:--:--</div>
            <div class="l2" style="margin-top:6px">Платные спины сегодня: <b>${paidLeft} / ${WHEEL_PAID_LIMIT}</b></div>
            ${primeTotal ? `<div class="l2" style="margin-top:6px">Бонусные спины ${primeName} за неделю: <b>${primeLeft} / ${primeTotal}</b></div>` : ''}
          </div>
        </div>

        <div class="wheel-prizes-card">
          <div class="wp-head">Возможные призы</div>
          <div class="wheel-prizes" id="wheel-prizes">
            ${prizes.map((p, i) => `
              <div class="wp-card ${p.tone === 'money' ? 'money' : ''}" title="${p.name || ''}">
                ${p.tone === 'money'
                  ? `<span class="wp-coins">${ISVG('money')}</span><span class="wp-val">${p.label}</span>`
                  : `<span class="wp-img"><img src="${p.img}" alt="" decoding="async"></span>`}
                <span class="wp-ch">${(((p.w || 1) * 100) / totalW).toFixed(1)}%</span>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  drawWheelDisc(prizes);
  updateWheelTimer();
  document.querySelector('#spin-btn').onclick = () => spinWheel(prizes, free, paidCost);
}

/* картинки призов один раз грузим и перерисовываем диск, когда доехали */
const wheelImgs = new Map();
function wheelImg(src) {
  if (!src) return null;
  if (wheelImgs.has(src)) return wheelImgs.get(src);
  const im = new Image();
  im.dataset.ready = '0';
  im.onload = () => {
    im.dataset.ready = '1';
    if (currentPage === 'wheel') drawWheelDisc(wheelPrizes());
  };
  im.src = src;
  wheelImgs.set(src, im);
  return im;
}

/* монетки на канве: три золотых кружка стопкой */
function drawCoins(ctx, x, y, s) {
  const coin = (cy, r) => {
    const g = ctx.createLinearGradient(x - r, cy - r, x + r, cy + r);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(0.5, '#ffc43c');
    g.addColorStop(1, '#e08a00');
    ctx.beginPath();
    ctx.ellipse(x, cy, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.13);
    ctx.strokeStyle = 'rgba(120,66,0,.7)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x, cy - r * 0.08, r * 0.52, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.fill();
  };
  coin(y + s * 0.34, s);
  coin(y, s);
  coin(y - s * 0.3, s);
}

function drawWheelDisc(prizes) {
  const cv = document.querySelector('#wheel-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const ny = isNY();
  const N = prizes.length;
  const R = cv.width / 2;
  const seg = (Math.PI * 2) / N;
  ctx.clearRect(0, 0, cv.width, cv.height);

  for (let i = 0; i < N; i++) {
    const a0 = i * seg - Math.PI / 2;
    const a1 = a0 + seg;
    const p = prizes[i];
    const isMoney = p.tone === 'money';

    ctx.beginPath();
    ctx.moveTo(R, R);
    ctx.arc(R, R, R - 6, a0, a1);
    ctx.closePath();

    const mid = a0 + seg / 2;
    const gx = R + Math.cos(mid) * R * 0.55;
    const gy = R + Math.sin(mid) * R * 0.55;
    const g = ctx.createRadialGradient(gx, gy, R * 0.06, R, R, R);
    if (isMoney) {
      g.addColorStop(0, '#ffc43c');
      g.addColorStop(0.45, '#f0a019');
      g.addColorStop(1, '#b96d00');
    } else if (ny) {
      g.addColorStop(0, '#3a7fb8');
      g.addColorStop(0.5, '#1f4d78');
      g.addColorStop(1, '#0d2742');
    } else {
      g.addColorStop(0, '#4a3380');
      g.addColorStop(0.5, '#35245f');
      g.addColorStop(1, '#20153f');
    }
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = isMoney ? 'rgba(255,235,180,.55)' : (ny ? 'rgba(142,203,255,.5)' : 'rgba(150,120,255,.35)');
    ctx.lineWidth = 3;
    ctx.stroke();

    /* картинка приза */
    const cx = R + Math.cos(mid) * R * 0.62;
    const cy = R + Math.sin(mid) * R * 0.62;
    ctx.save();
    ctx.translate(cx, cy);

    if (isMoney) {
      drawCoins(ctx, 0, -R * 0.10, R * 0.085);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff8e2';
      ctx.font = `900 ${Math.round(R * 0.082)}px Inter, Arial, sans-serif`;
      ctx.shadowColor = 'rgba(90,45,0,.85)';
      ctx.shadowBlur = 8;
      ctx.fillText(p.label, 0, R * 0.10);
      ctx.shadowBlur = 0;
    } else {
      const im = wheelImg(p.img);
      const boxW = R * 0.40;
      const boxH = R * 0.30;
      if (im && im.dataset.ready === '1' && im.naturalWidth) {
        /* оружие разворачиваем радиально, кейсы/ящики оставляем ровными */
        const isCase = p.type === 'case';
        if (!isCase) ctx.rotate(mid + Math.PI / 2);
        const sc = Math.min(boxW / im.naturalWidth, boxH / im.naturalHeight) * 1.45;
        const w = im.naturalWidth * sc;
        const h = im.naturalHeight * sc;
        ctx.shadowColor = 'rgba(0,0,0,.6)';
        ctx.shadowBlur = 14;
        ctx.drawImage(im, -w / 2, -h / 2, w, h);
        ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
  }

  /* внутреннее кольцо под ступицу и внешний обод */
  ctx.beginPath();
  ctx.arc(R, R, R * 0.335, 0, Math.PI * 2);
  ctx.fillStyle = ny ? '#0b1c30' : '#150f28';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = ny ? 'rgba(142,203,255,.6)' : 'rgba(255,176,32,.5)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(R, R, R - 9, 0, Math.PI * 2);
  ctx.lineWidth = 14;
  ctx.strokeStyle = ny ? 'rgba(142,203,255,.34)' : 'rgba(255,176,32,.28)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(R, R, R - 16, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = ny ? 'rgba(210,238,255,.75)' : 'rgba(255,214,120,.55)';
  ctx.stroke();
}

function updateWheelTimer() {
  const t = document.querySelector('#wheel-timer');
  if (!t) return;
  const next = G.state.lastWheel + 86400000;
  const d = next - Date.now();
  if (d <= 0) { t.textContent = 'Доступно!'; return; }
  const h = Math.floor(d / 3600000), m = Math.floor((d % 3600000) / 60000), s = Math.floor((d % 60000) / 1000);
  t.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function spinWheel(prizes, free, cost) {
  if (wheel.spinning) return;
  let prizeBound = false;
  /* сначала бесплатный ежедневный спин, затем бонусный спин Prime, затем платный */
  let mode = 'free';
  if (!free || Date.now() < G.state.lastWheel + 86400000) {
    if (wheelPrimeLeft() > 0) mode = 'prime';
    else if (wheelPaidLeft() > 0) mode = 'paid';
    else {
      toast('Спины закончились', `Бесплатный — 1 в сутки, платных — ${WHEEL_PAID_LIMIT} в день${primeTier() ? ', бонусные Prime обновляются каждый понедельник' : ''}`, 'bad');
      return;
    }
  }
  if (mode === 'paid') {
    const pay = spendMoneyEx(cost);
    if (!pay) { toast('Недостаточно средств', `Нужно ${fmtMoney(cost)}`, 'bad'); return; }
    prizeBound = pay.boundUsed > 0;   // приз за ограниченные деньги тоже ограничен
    const today = todayKey();
    const wp = (G.state.wheelPaid && G.state.wheelPaid.day === today) ? G.state.wheelPaid : { day: today, n: 0 };
    wp.day = today;
    wp.n = (wp.n || 0) + 1;
    G.state.wheelPaid = wp;
  } else if (mode === 'prime') {
    const wk = weekKey();
    const pw = (G.state.primeWheel && G.state.primeWheel.week === wk) ? G.state.primeWheel : { week: wk, used: 0 };
    pw.week = wk;
    pw.used = (pw.used || 0) + 1;
    G.state.primeWheel = pw;
  } else {
    G.state.lastWheel = Date.now();
  }
  G.state.stats.wheelSpins++;
  incTask('wheel', 1);
  if (isNY()) {
    G.state.stats.nyWheelSpins = (G.state.stats.nyWheelSpins || 0) + 1;
    incTask('nywheel', 1);
  }
  wheel.spinning = true;
  saveGame();

  const N = prizes.length;
  const totalW = prizes.reduce((a, p) => a + (p.w || 1), 0);
  let roll = Math.random() * totalW, idx = 0;
  for (let i = 0; i < N; i++) {
    roll -= (prizes[i].w || 1);
    if (roll <= 0) { idx = i; break; }
  }
  const seg = 360 / N;
  const turns = 5 + Math.floor(Math.random() * 3);
  // цель: центр сектора idx под стрелкой (стрелка сверху = -90deg)
  const targetCenter = idx * seg + seg / 2;
  const jitter = (Math.random() - 0.5) * (seg * 0.6);
  const finalAngle = turns * 360 + (360 - targetCenter) + jitter;
  wheel.rotation += finalAngle;
  const disc = document.querySelector('#wheel-disc');
  disc.style.transform = `rotate(${wheel.rotation}deg)`;
  document.querySelector('#spin-btn').disabled = true;
  document.querySelector('#spin-btn').textContent = 'Крутится…';

  let ticks = 0;
  const iv = setInterval(() => { Audio2.tick(1100 + Math.random() * 300, 0.02, 0.03); if (++ticks > 40) clearInterval(iv); }, 110);

  setTimeout(() => {
    clearInterval(iv);
    const prize = prizes[idx];
    applyWheelPrize(prize, prizeBound);
    wheel.spinning = false;
    Audio2.chime();
    renderWheel();
  }, 5600);
}

function applyWheelPrize(p, bound) {
  let title = '', img = '', sub = '', value = 0;
  if (p.type === 'money') {
    addMoney(p.v, bound ? true : 0);
    value = p.v;
    title = `+${fmtMoney(p.v)}`;
    sub = 'Денежный приз';
  } else if (p.type === 'case') {
    const c = G.cases.get(p.caseId);
    G.state.caseStock[c.id] = (G.state.caseStock[c.id] || 0) + 1;
    if (bound) boundAdd('cases', c.id, 1);
    if (caseNeedsKey(c)) {
      G.state.keyStock[c.id] = (G.state.keyStock[c.id] || 0) + 1;
      if (bound) boundAdd('keys', c.id, 1);
    }
    title = c.nru;
    sub = caseNeedsKey(c) ? 'Кейс + ключ' : 'Кейс — без ключа';
    img = `assets/img/${c.img}`;
    value = c.price + (caseNeedsKey(c) ? c.keyPrice : 0);
  } else if (p.type === 'skin') {
    const allRar = (G.itemList || []).filter(i => i.r === p.rarity);
    const clean = allRar.filter(i => G.itemCases && G.itemCases.has(i.id));
    const pool = clean.length ? clean : allRar;
    const it = p.itemId ? G.items.get(p.itemId) : pick(pool);
    if (!it) return;
    const w = GameMarket.rollWearFor(it);
    const gp = window.GamePatterns;
    const pat = gp ? gp.rollTemplate() : null;
    const phase = gp ? gp.rollPhase(it) : null;
    const flt = gp ? gp.rollFloat(it, w.wear) : null;
    addItem(it.id, w.wear, false, phase, pat, flt, bound);
    title = `${it.w} | ${it.s}`;
    const pStr = patText(it, w.wear, flt, pat, phase);
    sub = `${p.label} · ${wearOf(w.wear).short}${pStr ? ' · ' + pStr : ''}`;
    img = itemImg(it);
    value = priceOfEx(it, w.wear, false, phase, pat, flt);
    if (rarityOf(it.r).ord >= 5) incTask('rare', 1);
  }
  saveGame();
  if (window.GameAch) window.GameAch.sync();
  updateHeaderStats(); updateNavBadges(); renderProfile();
  const modal = document.querySelector('#result-modal');
  modal.innerHTML = `
    <div style="font-size:10.5px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;color:var(--acc);margin-bottom:6px">Приз</div>
    ${img ? `<img class="reward-img" src="${img}" alt="">` : `<div class="reward-money">${ISVG('money')}</div>`}
    <div class="reward-name">${title}</div>
    <div class="muted" style="font-size:12px;margin-top:3px">${sub}</div>
    <div class="reward-price">${fmtMoney(value)}</div>
    <button class="btn primary full" style="margin-top:18px" data-close="ov-result">Забрать</button>
  `;
  openOverlay('ov-result');
  toast('Фортуна улыбнулась', title, 'gold');
}

/* =========================================================
   ЗАДАНИЯ
   ========================================================= */
const TASK_ALL_BONUS = 7500;
const TASK_ALL_CASE = 'crate-4001';   // фиксированный топовый кейс (не зависит от сортировки по цене)
function taskReward(t) { return Math.round((Number(t && t.reward) || 0) * primeTaskMult()); }
function taskAllBonus() { return Math.round(TASK_ALL_BONUS * primeTaskMult()); }

function renderTasks() {
  const box = document.querySelector('#p-tasks');
  const tasks = G.state.tasks;
  const done = tasks.filter(t => t.prog >= t.target).length;
  const allDone = done === tasks.length;
  const allClaimed = G.state.taskAllDay === todayKey();
  const allCase = G.cases.get(TASK_ALL_CASE) || G.caseList[G.caseList.length - 1];
  const tMult = primeTaskMult();
  const tBonusPct = Math.round((tMult - 1) * 100);
  const allBonus = taskAllBonus();

  box.innerHTML = `
    <div class="tasks-grid">
      <div>
        <div class="section-title"><h2>Ежедневные задания</h2><span class="hint">${done} / ${tasks.length} выполнено${tMult > 1 ? ` · <b class="prime-task-bonus">${primeBadgeHtml(primeTier())} +${tBonusPct}% к наградам</b>` : ''}</span></div>
        <div class="task-list">
        ${tasks.map(t => {
          const pct = clamp((t.prog / t.target) * 100, 0, 100);
          const complete = t.prog >= t.target;
          const rw = taskReward(t);
          return `<div class="task ${complete ? 'done' : ''} ${t.ny ? 'ny-task' : ''} ${t.prime ? 'prime-task' : ''}">
            <div class="task-icon">${ICO(t.icon)}</div>
            <div class="task-body">
              <div class="task-name">${t.name}${t.ny ? ' <span class="ny-task-tag">Новый год</span>' : ''}${t.prime ? ` <span class="prime-task-tag">${t.prime >= 2 ? 'Prime Elite' : 'Prime'}</span>` : ''}</div>
              <div class="task-desc">${t.desc}</div>
              <div class="task-bar"><i style="width:${pct}%"></i></div>
              <div class="task-prog">${Math.min(t.prog, t.target)} / ${t.target}</div>
            </div>
            <div class="task-right">
              <div class="task-rw">+${fmt(rw)}${tMult > 1 ? `<span class="prime-task-mult">+${tBonusPct}%</span>` : ''}</div>
              <button class="btn ${complete && !t.claimed ? 'primary' : 'ghost'}" data-task="${t.id}" ${!complete || t.claimed ? 'disabled' : ''} style="padding:8px 14px;font-size:11.5px">
                ${t.claimed ? 'Получено' : complete ? 'Забрать' : 'В процессе'}
              </button>
            </div>
          </div>`;
        }).join('')}
        </div>
      </div>
      <div class="daily-card">
        <div class="muted" style="font-size:10.5px;font-weight:900;letter-spacing:1.2px;text-transform:uppercase">Награда за всё</div>
        <img src="assets/img/${allCase.img}" alt="">
        <h4>${allCase.nru}</h4>
        <div class="sub">Выполни все задания и получи ${allCase.nru} и ${fmt(allBonus)} ₽${tMult > 1 ? ` <span class="prime-task-mult">+${tBonusPct}%</span>` : ''}</div>
        <div class="daily-bar"><i style="width:${(done / tasks.length) * 100}%"></i></div>
        <div class="daily-cnt">${done} / ${tasks.length}</div>
        <button class="btn ${allDone && !allClaimed ? 'primary' : 'ghost'} full" style="margin-top:14px" id="task-all" ${!allDone || allClaimed ? 'disabled' : ''}>${allClaimed ? 'Получено сегодня' : 'Забрать награду'}</button>
      </div>
    </div>
  `;

  box.querySelectorAll('[data-task]').forEach(b => b.onclick = () => {
    const t = tasks.find(x => x.id === b.dataset.task);
    if (!t || t.claimed || t.prog < t.target) return;
    t.claimed = true;
    const rw = taskReward(t);
    addMoney(rw);
    addXP(15);
    G.state.stats.tasksDone = (G.state.stats.tasksDone || 0) + 1;
    if (t.ny) G.state.stats.nyTasks = (G.state.stats.nyTasks || 0) + 1;
    saveGame();
    renderTasks();
    updateNavBadges(); updateHeaderStats(); renderProfile();
    toast('Награда получена', `+${fmtMoney(rw)}`, 'good');
    if (window.GameAch) window.GameAch.sync();
  });

  const allBtn = document.querySelector('#task-all');
  if (allBtn) allBtn.onclick = () => {
    const today = todayKey();
    if (G.state.tasks.some(t => t.prog < t.target)) return;
    if (G.state.taskAllDay === today) return;   // бонус за все задания — один раз в день
    G.state.taskAllDay = today;
    const c = allCase;
    G.state.caseStock[c.id] = (G.state.caseStock[c.id] || 0) + 1;
    if (caseNeedsKey(c)) G.state.keyStock[c.id] = (G.state.keyStock[c.id] || 0) + 1;
    addMoney(allBonus);
    saveGame();
    renderTasks();
    updateNavBadges(); updateHeaderStats();
    toast('Все задания выполнены!', `${c.nru} + ${fmt(allBonus)} ₽`, 'gold');
  };
}

/* =========================================================
   БАТЛ-ПАСС (горизонтальный, в стиле CS2)
   Слева — уровни, справа — превью награды,
   ниже — две дорожки: FREE PASS и GOLD PASS.
   ========================================================= */

/* уровни пасса: XP пасса = уровень игрока × 100 + очки за задания */
const BP_TIERS = 140;
const BP_FREE_TIERS = 30;
const BP_PREMIUM_PRICE = 549000;
const BP_XP_PER_TIER = 1000;

/* награды: бесплатный трек (только 30 уровней) и Gold-трек (140 уровней).
   Почти каждая ячейка — настоящий дроп с картинкой: скины, кейсы, сувенирные
   наборы (Cobblestone и др.), капсулы, агенты, музыка, наклейки, нашивки,
   брелоки, значки, деньги и «секретные» награды. План строится один раз и
   детерминированно, поэтому награда за уровень всегда одна и та же. */
let bpPlanCache = null;
let bpMiscMapCache = null;
function bpMiscMap() {
  if (bpMiscMapCache) return bpMiscMapCache;
  const m = new Map();
  for (const arr of [G.graffiti, G.patches, G.charms, G.pins]) {
    (arr || []).forEach(x => { if (x && x.id) m.set(x.id, x); });
  }
  bpMiscMapCache = m;
  return m;
}

function bpRewardPlan() {
  if (bpPlanCache) return bpPlanCache;
  const plan = [];
  /* новогодние скины не участвуют в обычных пулах: они выдаются только в адвенте и на особых уровнях БП.
     В награды берём только «чистые» предметы, которые реально есть в кейсах (без сирот и дублей). */
  const list = (G.itemList || []).filter(it => it && it.id && (it.p || 0) > 0 && !it.ny && G.itemCases && G.itemCases.has(it.id));
  const weapons = list.filter(it => it.c === 'weapon').slice().sort((a, b) => a.p - b.p);
  const knives = list.filter(it => it.c === 'knife').slice().sort((a, b) => a.p - b.p);
  const gloves = list.filter(it => it.c === 'gloves').slice().sort((a, b) => a.p - b.p);
  const used = new Set();

  const money = (v, note) => ({ kind: 'money', value: Math.max(0, Math.round(v)), label: fmtMoney(Math.max(0, Math.round(v))) + (note ? ' · ' + note : '') });
  const secret = () => ({ kind: 'secret', label: 'Секретный дроп · ???' });

  /* берём предмет из пула по доле f, пропуская уже использованные */
  const pickUnused = (pool, idx) => {
    const n = pool ? pool.length : 0;
    if (!n) return null;
    let i = clamp(Math.round(idx), 0, n - 1);
    for (let d = 0; d < n; d++) {
      const x = pool[(i + d) % n];
      if (x && !used.has(x.id)) { used.add(x.id); return x; }
    }
    return pool[i] || null;
  };
  const skinReward = it => it
    ? { kind: 'skin', item: it.id, wear: 'FT', label: (it.w || '') + (it.s ? ' | ' + it.s : '') }
    : money(5000);

  const byRar = r => weapons.filter(it => it.r === r);
  const rarPools = { milspec: byRar('milspec'), restricted: byRar('restricted'), classified: byRar('classified'), covert: byRar('covert') };
  const pickRar = (r, f) => {
    const pool = rarPools[r] || weapons;
    return skinReward(pickUnused(pool, Math.floor(clamp(f, 0, 0.999) * Math.max(1, pool.length))));
  };

  /* скин по целевой цене: плавный рост от дешёвых к дорогим, без ножей */
  const weaponByPrice = target => {
    if (!weapons.length) return money(5000);
    let lo = 0, hi = weapons.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (weapons[mid].p < target) lo = mid + 1; else hi = mid; }
    for (let d = 0; d < weapons.length; d++) {
      for (const idx of [lo + d, lo - 1 - d]) {
        if (idx < 0 || idx >= weapons.length) continue;
        const it = weapons[idx];
        if (used.has(it.id)) continue;
        used.add(it.id);
        return skinReward(it);
      }
    }
    return money(5000);
  };
  const goldSkinForTier = tier => {
    const t = clamp((tier - 1) / Math.max(1, BP_TIERS - 1), 0, 1);
    return weaponByPrice(70 * Math.pow(7000 / 70, t));
  };

  /* кейсы */
  const cases = (G.caseList || []).slice().sort((a, b) => (a.price || 0) - (b.price || 0));
  const caseBy = idx => {
    const c = cases[clamp(Math.round(idx), 0, Math.max(0, cases.length - 1))];
    return c ? { kind: 'case', case: c.id, label: c.nru || ('Кейс ' + c.id) } : money(10000);
  };

  /* агенты */
  const agents = (G.agents || []).filter(a => a && a.id).slice().sort((a, b) => (a.p || 0) - (b.p || 0));
  const agentBy = f => {
    const a = pickUnused(agents, Math.floor(clamp(f, 0, 0.999) * Math.max(1, agents.length)));
    return a ? { kind: 'agent', agentId: a.id, label: 'Агент · ' + String(a.n || '').split('|')[0].trim() } : money(10000);
  };

  /* музыкальные наборы */
  const music = (G.music || []).filter(m => m && m.id && !m.ny).slice().sort((a, b) => (a.p || 0) - (b.p || 0));
  const musicBy = f => {
    const m = pickUnused(music, Math.floor(clamp(f, 0, 0.999) * Math.max(1, music.length)));
    return m ? { kind: 'music', musicId: m.id, label: 'Музыка · ' + String(m.n || '').split('|').pop().trim().slice(0, 26) } : money(10000);
  };

  /* наклейки: без космических цен, но с дорогими Holo/Foil */
  const stickersAll = (G.stickers || []).filter(s => s && s.id && (s.p || 0) > 0).slice().sort((a, b) => (a.p || 0) - (b.p || 0));
  const stickers = stickersAll.filter(s => (s.p || 0) <= 4000);
  const stickerBy = f => {
    const pool = stickers.length ? stickers : stickersAll;
    const s = pickUnused(pool, Math.floor(clamp(f, 0, 0.999) * Math.max(1, pool.length)));
    return s ? { kind: 'sticker', stickerId: s.id, value: 1, label: 'Наклейка · ' + String(s.n || '').replace(/^Sticker \| /, '').slice(0, 30) } : money(5000);
  };

  /* контейнеры и капсулы: сувенирные наборы (Cobblestone и др.), стикер-капсулы */
  const contAll = (G.containers || []).filter(c => c && c.id && (c.p || 0) > 0).slice().sort((a, b) => (a.p || 0) - (b.p || 0));
  const souvenirs = contAll.filter(c => c.kind === 'souvenir');
  const capsList = (G.capsules || []).filter(c => c && c.id && (c.p || 0) > 0).slice().sort((a, b) => (a.p || 0) - (b.p || 0));
  const contReward = c => {
    if (!c) return money(10000);
    const short = String(c.n || '').replace(/^Сувенирный набор\s*/i, '').replace(/^Стикер-капсула\s*/i, '');
    const isSouv = c.kind === 'souvenir';
    return {
      kind: 'container', containerId: c.id,
      label: (isSouv ? 'Набор · ' : 'Капсула · ') + (short || c.id).slice(0, 34),
    };
  };
  const contById = id => contReward(contAll.find(c => c.id === id) || contAll[0]);
  const contBy = (arr, f) => {
    const pool = arr && arr.length ? arr : contAll;
    const c = pickUnused(pool, Math.floor(clamp(f, 0, 0.999) * Math.max(1, pool.length)));
    return contReward(c);
  };

  /* коллекционное: нашивки, брелоки, значки */
  const miscPool = []
    .concat((G.patches || []).map(x => Object.assign({ _kind: 'patch' }, x)))
    .concat((G.charms || []).map(x => Object.assign({ _kind: 'charm' }, x)))
    .concat((G.pins || []).map(x => Object.assign({ _kind: 'pin' }, x)))
    .filter(x => x && x.id && (x.p || 0) > 0 && (x.p || 0) <= 15000)
    .sort((a, b) => (a.p || 0) - (b.p || 0));
  const miscBy = f => {
    const m = pickUnused(miscPool, Math.floor(clamp(f, 0, 0.999) * Math.max(1, miscPool.length)));
    return m ? { kind: 'misc', miscId: m.id, label: String(m.n || 'Коллекционное').slice(0, 36) } : money(5000);
  };

  /* ножи и перчатки — редко, только на особых уровнях */
  const pickSpecialSkin = (pool, f) => {
    const it = pickUnused(pool, Math.floor(clamp(f, 0, 0.999) * Math.max(1, pool.length)));
    return skinReward(it);
  };
  const knifeBy = f => pickSpecialSkin(knives, f);
  const gloveBy = f => pickSpecialSkin(gloves, f);

  /* бесплатный трек: ровно 30 уровней, скромные и приятные награды */
  const freeSpec = [
    money(5000),
    pickRar('milspec', 0.25),
    pickRar('milspec', 0.55),
    pickRar('restricted', 0.12),
    stickerBy(0.45),
    pickRar('milspec', 0.8),
    money(8000),
    pickRar('restricted', 0.32),
    contBy(capsList, 0.25),
    caseBy(Math.floor(cases.length * 0.3)),
    pickRar('restricted', 0.5),
    pickRar('milspec', 0.92),
    money(12000),
    contBy(souvenirs, 0.3),
    pickRar('classified', 0.12),
    pickRar('restricted', 0.68),
    stickerBy(0.7),
    pickRar('classified', 0.32),
    money(20000),
    caseBy(Math.floor(cases.length * 0.55)),
    pickRar('restricted', 0.85),
    contBy(souvenirs, 0.45),
    pickRar('classified', 0.52),
    money(30000),
    pickRar('covert', 0.1),
    contBy(capsList, 0.6),
    pickRar('classified', 0.78),
    stickerBy(0.88),
    pickRar('covert', 0.35),
    pickRar('covert', 0.55),
  ];

  /* золотой трек: особые уровни (кейсы, наборы, агенты, ножи/перчатки, секреты) */
  const goldSpecial = {
    5: contById('crate-4027'),    // Сувенирный набор «Cobblestone» · ESL One Cologne 2014
    7: agentBy(0.3),
    13: contById('crate-4036'),   // Сувенирный набор «DreamHack 2014 Cobblestone»
    15: money(20000),
    20: gloveBy(0.12),            // первые перчатки
    25: knifeBy(0.06),            // первый нож — не раньше 25 уровня
    27: contBy(capsList, 0.55),
    30: secret(),
    33: agentBy(0.45),
    37: musicBy(0.6),
    40: contById('crate-4133'),   // Сувенирный набор «Inferno» · ESL One Cologne 2015
    43: stickerBy(0.95),
    45: contById('crate-4134'),   // Cobblestone · ESL One Cologne 2015
    47: miscBy(0.55),
    50: agentBy(0.85),
    53: gloveBy(0.2),
    57: secret(),
    60: knifeBy(0.14),
    63: agentBy(0.6),
    67: caseBy(cases.length - 3),
    70: contById('crate-4398'),   // Cobblestone · Kraków 2017
    73: musicBy(0.85),
    77: miscBy(0.8),
    80: agentBy(0.95),
    83: contById('crate-4467'),   // Сувенирный набор «Cache» · Boston 2018
    87: stickerBy(0.85),
    90: money(80000),
    93: agentBy(0.98),
    97: knifeBy(0.2),
    100: gloveBy(0.3),
    103: contById('crate-4400'),  // Сувенирный набор «Cache» · Kraków 2017
    107: miscBy(0.95),
    110: secret(),
    113: gloveBy(0.36),
    117: contBy(capsList, 0.9),
    120: knifeBy(0.28),
    123: agentBy(0.9),
    127: contById('crate-4182'),  // Сувенирный набор «Train» · DreamHack Cluj-Napoca 2015
    130: caseBy(cases.length - 1),
    133: musicBy(0.95),
    135: secret(),
    137: stickerBy(0.99),
    139: money(120000),
    140: secret(),
  };

  /* разное между особыми уровнями: деньги, коллекции, скины */
  const varietyKinds = ['agent', 'music', 'sticker', 'capsule', 'misc', 'container', 'case'];
  for (let tier = 1; tier <= BP_TIERS; tier++) {
    let gold;
    if (goldSpecial[tier]) {
      gold = goldSpecial[tier];
    } else {
      const m = tier % 10;
      if (m === 4) {
        gold = money(Math.round((1000 + tier * 55) / 500) * 500);
      } else if (m === 8) {
        const block = Math.floor(tier / 10);
        const k = varietyKinds[block % varietyKinds.length];
        if (k === 'agent') gold = agentBy(0.2 + ((block * 0.13) % 0.7));
        else if (k === 'music') gold = musicBy(0.2 + ((block * 0.17) % 0.7));
        else if (k === 'sticker') gold = stickerBy(0.35 + ((block * 0.11) % 0.6));
        else if (k === 'capsule') gold = contBy(capsList, 0.15 + ((block * 0.13) % 0.8));
        else if (k === 'misc') gold = miscBy(0.2 + ((block * 0.19) % 0.75));
        else if (k === 'container') gold = contBy(souvenirs, 0.25 + ((block * 0.14) % 0.65));
        else gold = caseBy(Math.floor(cases.length * (0.3 + ((block * 0.13) % 0.6))));
      } else {
        gold = goldSkinForTier(tier);
      }
    }
    /* новогодний сезон: 8 особых уровней получают зимние наборы (цена та же, что у заменяемой награды) */
    if (isNY() && NY_BP_SKINS[tier]) gold = NY_BP_SKINS[tier];
    if (isNY() && NY_BP_CASES[tier]) gold = NY_BP_CASES[tier];
    plan.push({
      free: tier <= BP_FREE_TIERS ? freeSpec[tier - 1] : null,
      premium: gold,
    });
  }
  bpPlanCache = plan;
  return plan;
}
function bpTierRewards(tier, i) {
  const plan = bpRewardPlan();
  const p = plan[clamp((Number(tier) || 1) - 1, 0, plan.length - 1)];
  if (p) return p;
  return {
    free: null,
    premium: { kind: 'money', value: 12000, label: '12 000 ₽' },
  };
}

/* картинка награды для превью и ячейки */
function bpRewardImg(reward, i) {
  if (!reward) return '';
  if (reward.kind === 'skin' || reward.kind === 'combo') {
    const it = reward.item && G.items.get(reward.item);
    return it ? 'assets/img/' + it.img : '';
  }
  if (reward.kind === 'case') {
    const c = (reward.case && G.cases.get(reward.case)) || G.caseList[G.caseList.length - 1];
    return c ? 'assets/img/' + c.img : '';
  }
  if (reward.kind === 'key') {
    const c = (reward.case && G.cases.get(reward.case)) || G.caseList[G.caseList.length - 1];
    return c ? 'assets/img/' + (c.keyImg || c.img) : '';
  }
  if (reward.kind === 'container') {
    const c = (G.containerMap && G.containerMap.get(reward.containerId)) || (G.capsuleMap && G.capsuleMap.get(reward.containerId));
    return c ? 'assets/img/' + c.img : '';
  }
  if (reward.kind === 'agent') {
    const a = (reward.agentId && G.agentMap.get(reward.agentId)) || G.agents[i % Math.max(1, G.agents.length)];
    return a ? 'assets/img/' + a.img : '';
  }
  if (reward.kind === 'music') {
    const m = (reward.musicId && G.musicMap.get(reward.musicId)) || G.music[(i * 7) % Math.max(1, G.music.length)];
    return m ? 'assets/img/' + m.img : '';
  }
  if (reward.kind === 'sticker') {
    const st = (reward.stickerId && G.stickerMap.get(reward.stickerId)) || G.stickers[(i * 3) % Math.max(1, G.stickers.length)];
    return st ? 'assets/img/' + st.img : '';
  }
  if (reward.kind === 'misc') {
    const m = reward.miscId && bpMiscMap().get(reward.miscId);
    return m ? 'assets/img/' + m.img : '';
  }
  return '';
}
function bpRewardColor(reward) {
  if (!reward) return '#8fa2c0';
  if (reward.kind === 'skin' || reward.kind === 'combo') {
    const it = reward.item && G.items.get(reward.item);
    if (it) return rarityOf(it.r).color;
  }
  if (reward.kind === 'case') return '#ffb020';
  if (reward.kind === 'key') return '#e4ae39';
  if (reward.kind === 'container') return '#e4ae39';
  if (reward.kind === 'agent') return '#7c9cff';
  if (reward.kind === 'music') return '#c084fc';
  if (reward.kind === 'sticker') return '#4ade80';
  if (reward.kind === 'misc') return '#d32ce6';
  if (reward.kind === 'secret') return '#b06bff';
  if (reward.kind === 'money') return '#4ade80';
  return '#8fa2c0';
}
function bpRewardShort(reward) {
  if (!reward) return '';
  if (reward.kind === 'combo') {
    if (reward.short) return reward.short;
    const it = reward.item && G.items.get(reward.item);
    const extra = (reward.extra || []).length;
    return (it ? (it.s || it.w || 'Скин') : 'Скин') + (extra ? ` +${extra}` : '') + (reward.money ? ' + ' + fmtShort(reward.money) + ' ₽' : '');
  }
  if (reward.kind === 'skin') {
    const it = reward.item && G.items.get(reward.item);
    return it ? (it.s || it.w || 'Скин') : 'Скин';
  }
  if (reward.kind === 'case') {
    const c = reward.case && G.cases.get(reward.case);
    return c ? String(c.nru || 'Кейс').replace(/^Кейс\s*/i, '') : 'Кейс';
  }
  if (reward.kind === 'key') {
    const n = Math.max(1, Math.floor(reward.value || 1));
    return 'Ключ' + (n > 1 ? ' ×' + n : '');
  }
  if (reward.kind === 'container') {
    const lbl = String(reward.label || '');
    const tail = lbl.split('·').slice(1).join('·').trim();
    return tail || lbl || 'Набор';
  }
  if (reward.kind === 'agent') return 'Агент';
  if (reward.kind === 'music') return 'Музыка';
  if (reward.kind === 'sticker') return 'Наклейка';
  if (reward.kind === 'misc') {
    const m = reward.miscId && bpMiscMap().get(reward.miscId);
    const nm = m ? String(m.n || '') : String(reward.label || '');
    return nm.replace(/^[^|]+\|\s*/, '') || 'Коллекц.';
  }
  if (reward.kind === 'secret') return 'Секрет';
  if (reward.kind === 'money') return fmtShort(reward.value || 0) + ' ₽';
  return reward.label || '';
}

/* полное название, ценность и тип награды — для модалки адвента */
function bpRewardName(reward) {
  if (!reward) return '';
  if (reward.kind === 'combo') {
    const it = reward.item && G.items.get(reward.item);
    const extra = (reward.extra || []).length;
    let nm = it ? it.n : 'Скин';
    if (extra) nm += ` и ещё ${extra} ${plural(extra, 'скин', 'скина', 'скинов')}`;
    if (reward.money) nm += ` + ${fmtMoney(reward.money)}`;
    return nm;
  }
  if (reward.kind === 'skin') { const it = reward.item && G.items.get(reward.item); return it ? it.n : (reward.label || 'Скин'); }
  if (reward.kind === 'case') { const c = reward.case && G.cases.get(reward.case); return c ? c.nru : 'Кейс'; }
  if (reward.kind === 'key') {
    const c = (reward.case && G.cases.get(reward.case)) || G.caseList[G.caseList.length - 1];
    const n = Math.max(1, Math.floor(reward.value || 1));
    return `Ключ${n > 1 ? ' ×' + n : ''}${c ? ' · ' + c.nru : ''}`;
  }
  if (reward.kind === 'container') { const c = (G.containerMap.get(reward.containerId) || G.capsuleMap.get(reward.containerId)); return c ? c.n : 'Контейнер'; }
  if (reward.kind === 'agent') { const a = G.agentMap.get(reward.agentId); return a ? a.n : 'Агент'; }
  if (reward.kind === 'music') { const m = G.musicMap.get(reward.musicId); return m ? m.n : 'Музыкальный набор'; }
  if (reward.kind === 'sticker') { const st = G.stickerMap.get(reward.stickerId); return st ? st.n : 'Наклейка'; }
  if (reward.kind === 'misc') { const m = bpMiscMap().get(reward.miscId); return m ? m.n : 'Коллекционное'; }
  if (reward.kind === 'money') return fmtMoney(reward.value || 0);
  return reward.label || 'Награда';
}
function bpRewardValue(reward) {
  if (!reward) return 0;
  if (reward.kind === 'money') return reward.value || 0;
  if (reward.kind === 'secret') return 0;
  if (reward.kind === 'combo') {
    const main = reward.item && G.items.get(reward.item);
    let sum = main ? (main.p || 0) : 0;
    for (const x of (reward.extra || [])) {
      const ex = x && x.item && G.items.get(x.item);
      if (ex) sum += ex.p || 0;
    }
    return sum + (reward.money || 0);
  }
  if (reward.kind === 'skin') { const it = reward.item && G.items.get(reward.item); return it ? (it.p || 0) : 0; }
  if (reward.kind === 'case') { const c = reward.case && G.cases.get(reward.case); return c ? (c.price || 0) : 0; }
  if (reward.kind === 'key') { const c = reward.case && G.cases.get(reward.case); return c ? (c.keyPrice || 0) * Math.max(1, reward.value || 1) : 0; }
  if (reward.kind === 'container') { const c = (G.containerMap.get(reward.containerId) || G.capsuleMap.get(reward.containerId)); return c ? (c.p || 0) : 0; }
  if (reward.kind === 'agent') { const a = G.agentMap.get(reward.agentId); return a ? (a.p || 0) : 0; }
  if (reward.kind === 'music') { const m = G.musicMap.get(reward.musicId); return m ? (m.p || 0) : 0; }
  if (reward.kind === 'sticker') { const st = G.stickerMap.get(reward.stickerId); return st ? (st.p || 0) * Math.max(1, reward.value || 1) : 0; }
  if (reward.kind === 'misc') { const m = bpMiscMap().get(reward.miscId); return m ? (m.p || 0) : 0; }
  return 0;
}
function bpRewardKindLabel(reward) {
  const k = reward && reward.kind;
  return ({ skin: 'Скин', combo: 'Новогодний набор', case: 'Кейс', key: 'Ключ к кейсу', container: 'Контейнер', agent: 'Агент', music: 'Музыкальный набор', sticker: 'Наклейка', misc: 'Коллекционное', money: 'Деньги на баланс', secret: 'Секретный дроп' })[k] || 'Награда';
}

/* =========================================================
   НОВОГОДНИЙ АДВЕНТ-КАЛЕНДАРЬ
   ========================================================= */
function nyRewardValueText(r) {
  const v = bpRewardValue(r);
  return v > 0 ? ' · ' + fmtMoney(v) : '';
}

function renderAdvent() {
  const box = document.querySelector('#p-advent');
  if (!box) return;
  const today = nyAdventToday();
  const cl = (G.state.advent && G.state.advent.claimed) || {};
  const done = NY_ADVENT.reduce((a, _, i) => a + (cl[i + 1] ? 1 : 0), 0);
  const claimable = nyAdventClaimable();
  const cd = nyCountdown();
  if (!isNY()) {
    box.innerHTML = `<div class="adv-off">
      <div class="adv-off-glow"></div>
      <div class="adv-off-ic">${NY_GIFT_SVG}</div>
      <div class="adv-cap">Новогодний ивент</div>
      <h2>Адвент-календарь вернётся 1 декабря</h2>
      <p>31 окошко с подарками: новогодние скины, кейсы, ключи, наклейки, брелоки и зимняя музыка. А в декабре и первые две недели января — скидки на кейсы, новогодние награды в батл-пассе и праздничное настроение.</p>
      <div class="adv-off-count"><span>${cd.tail}</span><b>${cd.text}</b></div>
    </div>`;
    return;
  }
  const cells = NY_ADVENT.map((r, i) => {
    const day = i + 1;
    const claimed = !!cl[day];
    const open = day <= today;
    const isToday = day === today;
    const gold = day % 5 === 0 || day === 31;   // «крупные» дни — золотая рамка
    if (claimed) {
      const img = bpRewardImg(r, i);
      const art = img ? `<img src="${img}" alt="" decoding="async">` : '<span class="adv-coin">₽</span>';
      return `<div class="adv-cell claimed ${gold ? 'gold' : ''}" style="--rc:${bpRewardColor(r)}">
        <span class="adv-n">${day}</span>
        <span class="adv-art">${art}</span>
        <span class="adv-cap-t">${adminEsc(bpRewardShort(r))}</span>
        <i class="adv-ok">${ISVG('check')}</i>
      </div>`;
    }
    if (open) {
      return `<button class="adv-cell open ${gold ? 'gold' : ''} ${isToday ? 'today' : ''}" data-adv="${day}" title="Открыть подарок за ${day} декабря">
        <span class="adv-n">${day}</span>
        <span class="adv-art"><i class="adv-gift">${NY_GIFT_SVG}</i></span>
        <span class="adv-cap-t">Открыть</span>
        <i class="adv-shine"></i>
      </button>`;
    }
    return `<div class="adv-cell locked ${gold ? 'gold' : ''}" title="Откроется ${day} декабря">
      <span class="adv-n">${day}</span>
      <span class="adv-art"><i class="adv-lock">${ISVG('lock')}</i></span>
      <span class="adv-cap-t">${day} дек</span>
    </div>`;
  }).join('');

  box.innerHTML = `
    <div class="adv-hero">
      <div class="adv-hero-glow"></div>
      <div class="adv-hero-l">
        <div class="adv-cap">Новогодний ивент · 1 декабря — 14 января</div>
        <h2>Адвент-календарь</h2>
        <p>Каждый день открывается новое окошко: скины, кейсы, ключи, наклейки и музыка. Пропущенные дни не сгорают — забери их позже, пока идёт ивент.</p>
        <div class="adv-progress">
          <div class="adv-bar"><i style="width:${Math.round(done / NY_ADVENT_TOTAL * 100)}%"></i></div>
          <span>Открыто <b>${done}</b> из ${NY_ADVENT_TOTAL}</span>
        </div>
      </div>
      <div class="adv-hero-r">
        <div class="adv-count"><span>${cd.tail}</span><b id="adv-count">${cd.text}</b></div>
        ${claimable > 1 ? `<button class="btn primary adv-all" id="adv-take-all">Забрать все доступные · ${claimable}</button>` : ''}
        ${claimable === 1 ? '<div class="adv-hint">Тебя ждёт <b>1</b> подарок — открой окошко!</div>' : ''}
        ${claimable === 0 ? '<div class="adv-hint ok">Все подарки на сегодня собраны. Возвращайся завтра!</div>' : ''}
      </div>
    </div>
    <div class="adv-grid">${cells}</div>
    <div class="adv-note">${ISVG('gift')} Подарки за открытые дни можно забрать в любой момент до 14 января включительно. Каждый день — один новый подарок.</div>
  `;

  box.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => {
    try { Audio2.click(); } catch (e) {}
    nyClaimAdvent(Number(b.dataset.adv));
  });
  const all = box.querySelector('#adv-take-all');
  if (all) all.onclick = () => nyClaimAllAdvent();
}

function nyClaimAdvent(day) {
  day = Math.floor(Number(day) || 0);
  const today = nyAdventToday();
  if (!today) { toast('Ивент не идёт', 'Адвент-календарь откроется 1 декабря', 'bad'); return false; }
  if (day < 1 || day > NY_ADVENT_TOTAL) return false;
  if (day > today) { toast('Окошко ещё закрыто', `Откроется ${day} декабря`, 'bad'); return false; }
  const s = G.state;
  if (!s.advent || typeof s.advent !== 'object') s.advent = { claimed: {} };
  if (!s.advent.claimed || typeof s.advent.claimed !== 'object') s.advent.claimed = {};
  if (s.advent.claimed[day]) return false;
  const r = NY_ADVENT[day - 1];
  s.advent.claimed[day] = Date.now();
  s.stats.nyAdvent = (s.stats.nyAdvent || 0) + 1;
  let extra = null;
  try { extra = bpGive(r); } catch (e) {}
  incTask('advent', 1);
  saveGame();
  try { Audio2.chime(); } catch (e) {}
  /* модалка подарка */
  const modal = document.querySelector('#ny-reward-modal');
  if (modal) {
    const src = bpRewardImg(r, day - 1);
    const cap = modal.querySelector('#nyr-cap');
    const art = modal.querySelector('#nyr-art');
    const name = modal.querySelector('#nyr-name');
    const sub = modal.querySelector('#nyr-sub');
    if (cap) cap.textContent = `День ${day} · Новогодний календарь`;
    if (art) {
      art.style.setProperty('--rc', bpRewardColor(r));
      art.innerHTML = src
        ? `<img src="${src}" alt="">`
        : `<div class="nyr-coin">${r.kind === 'money' ? fmtShort(r.value || 0) + ' ₽' : NY_GIFT_SVG}</div>`;
    }
    if (name) name.textContent = bpRewardName(r);
    if (sub) sub.textContent = bpRewardKindLabel(r) + nyRewardValueText(r) + (extra ? ` · ${extra}` : '');
    openOverlay('ov-ny');
  }
  renderAdvent();
  updateNavBadges();
  updateHeaderStats();
  try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  return true;
}

/* забрать все доступные на сегодня подарки разом */
function nyClaimAllAdvent() {
  const today = nyAdventToday();
  if (!today) return 0;
  const s = G.state;
  if (!s.advent || typeof s.advent !== 'object') s.advent = { claimed: {} };
  if (!s.advent.claimed || typeof s.advent.claimed !== 'object') s.advent.claimed = {};
  const cl = s.advent.claimed;
  let n = 0;
  for (let d = 1; d <= today; d++) {
    if (cl[d]) continue;
    try { bpGive(NY_ADVENT[d - 1]); } catch (e) {}
    cl[d] = Date.now();
    s.stats.nyAdvent = (s.stats.nyAdvent || 0) + 1;
    n++;
  }
  if (!n) return 0;
  incTask('advent', n);
  saveGame();
  try { Audio2.chime(); } catch (e) {}
  toast(`Подарков получено: ${n}`, 'Смотри инвентарь, склад и музыку', 'gold');
  renderAdvent();
  updateNavBadges();
  updateHeaderStats();
  try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  return n;
}

/* сколько уровней пасса открыто: уровень игрока + бонус за задания и достижения.
   Выполненные задания считаем накопительно (stats.tasksDone), а не только за сегодня:
   после ежедневного сброса заданий уровень пасса не должен падать. */
function bpProgress() {
  const s = G.state;
  const claimedNow = (s.tasks || []).filter(t => t.claimed).length;
  const tasksDone = Math.max(s.stats.tasksDone || 0, claimedNow);
  const ach = Object.keys(s.achievements || {}).length;
  const xp = (s.level - 1) + tasksDone * 0.6 + ach * 0.15;
  const tier = clamp(Math.floor(xp) + 1, 1, BP_TIERS);
  return {
    tier,
    into: clamp(xp - Math.floor(xp), 0, 1),
    left: Math.max(0, BP_TIERS - tier),
    tasksDone, ach,
    pct: clamp((xp / BP_TIERS) * 100, 0, 100),
    xpInTier: Math.round(clamp(xp - Math.floor(xp), 0, 1) * BP_XP_PER_TIER),
  };
}

function bpClaimable() {
  const s = G.state, p = bpProgress();
  let n = 0;
  for (let i = 1; i <= p.tier; i++) {
    if (!s.bp.claimed['f' + i] && bpTierRewards(i, i - 1).free) n++;
    if (s.bp.premium && !s.bp.claimed['p' + i]) n++;
  }
  return n;
}

function bpGive(reward, bound) {
  if (!reward) return null;
  const s = G.state;
  const bf = bound ? true : 0;
  if (reward.kind === 'money') { addMoney(reward.value || 0, bf); return null; }
  if (reward.kind === 'combo') {
    const all = [{ item: reward.item, wear: reward.wear || 'FT' }].concat(reward.extra || []);
    for (const x of all) {
      const it = x && x.item && G.items.get(x.item);
      if (it) addItem(it.id, x.wear || 'FT', false, null, null, null, bound);
    }
    if (reward.money) addMoney(reward.money, bf);
    s.stats.nyRewards = (s.stats.nyRewards || 0) + 1;
    return null;
  }
  if (reward.kind === 'skin') {
    const it = reward.item && G.items.get(reward.item);
    if (it) addItem(it.id, reward.wear || 'FT', false, null, null, null, bound);
    return null;
  }
  if (reward.kind === 'case') {
    const c = reward.case && G.cases.get(reward.case);
    const pickCase = c || G.caseList[G.caseList.length - 1];
    addStock('cases', pickCase.id, 1, bound);
    if (caseNeedsKey(pickCase)) addStock('keys', pickCase.id, 1, bound);
    return null;
  }
  if (reward.kind === 'key') {
    let cid = reward.case && G.cases.get(reward.case) ? reward.case : '';
    if (!cid) {
      const pool = (G.caseList || []).filter(c => caseNeedsKey(c));
      const c = pool.length ? pool[(Math.random() * pool.length) | 0] : null;
      cid = c ? c.id : '';
    }
    if (cid) addStock('keys', cid, Math.max(1, Math.floor(reward.value || 1)), bound);
    return null;
  }
  if (reward.kind === 'sticker') {
    if (reward.stickerId && G.stickerMap && G.stickerMap.get(reward.stickerId)) {
      addSticker(reward.stickerId, Math.max(1, reward.value || 1), bound);
      return null;
    }
    const pool = G.stickers.slice(0, 400);
    for (let k = 0; k < (reward.value || 1); k++) {
      const st = pool[(Math.random() * pool.length) | 0];
      if (st) addSticker(st.id, 1, bound);
    }
    return null;
  }
  if (reward.kind === 'agent') {
    const a = (reward.agentId && G.agentMap && G.agentMap.get(reward.agentId)) || G.agents[(Math.random() * G.agents.length) | 0];
    if (a) addStock('agents', a.id, 1, bound);
    /* агент попадает во вкладку «Агенты» инвентаря — оттуда его можно надеть на аватар */
    invUI.tab = 'agents';
    return null;
  }
  if (reward.kind === 'music') {
    const m = (reward.musicId && G.musicMap && G.musicMap.get(reward.musicId)) || G.music[(Math.random() * G.music.length) | 0];
    if (m) addStock('music', m.id, 1, bound);
    return null;
  }
  if (reward.kind === 'container') {
    const c = (G.containerMap && G.containerMap.get(reward.containerId)) || (G.capsuleMap && G.capsuleMap.get(reward.containerId));
    if (c) addStock('capsules', c.id, 1, bound);
    return null;
  }
  if (reward.kind === 'misc') {
    const m = reward.miscId && bpMiscMap().get(reward.miscId);
    if (m) addMisc(m.id, 1, bound);
    return null;
  }
  if (reward.kind === 'secret') {
    /* секретный дроп: случайная ценная награда, возвращаем описание для тоста */
    const roll = Math.random();
    if (roll < 0.22) {
      const v = 30000 + Math.floor(Math.random() * 13) * 10000;
      addMoney(v, bf);
      return '+' + fmtMoney(v);
    }
    if (roll < 0.40) {
      const covert = (G.itemList || []).filter(it => it && it.c === 'weapon' && it.r === 'covert' && (it.p || 0) > 0 && !it.ny && G.itemCases && G.itemCases.has(it.id));
      const it = covert[(Math.random() * covert.length) | 0];
      if (it) { addItem(it.id, 'FT', false, null, null, null, bound); return (it.w || '') + (it.s ? ' | ' + it.s : ''); }
    }
    if (roll < 0.54) {
      const kn = (G.itemList || []).filter(it => it && (it.c === 'knife' || it.c === 'gloves') && (it.p || 0) > 0 && !it.ny && G.itemCases && G.itemCases.has(it.id));
      const it = kn[(Math.random() * kn.length) | 0];
      if (it) { addItem(it.id, 'FT', false, null, null, null, bound); return (it.w || '') + (it.s ? ' | ' + it.s : ''); }
    }
    if (roll < 0.68) {
      const ag = (G.agents || []).slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, Math.max(1, Math.ceil((G.agents || []).length * 0.35)));
      const a = ag[(Math.random() * ag.length) | 0];
      if (a) { addStock('agents', a.id, 1, bound); invUI.tab = 'agents'; return 'Агент · ' + String(a.n || '').split('|')[0].trim(); }
    }
    if (roll < 0.78) {
      const mu = (G.music || []).slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, Math.max(1, Math.ceil((G.music || []).length * 0.4)));
      const m = mu[(Math.random() * mu.length) | 0];
      if (m) { addStock('music', m.id, 1, bound); return 'Музыка · ' + String(m.n || '').split('|').pop().trim().slice(0, 30); }
    }
    if (roll < 0.88) {
      /* топ-10% наклеек, но без ценовых аномалий (Plopski за 25,7 млн — вне пула) */
      const stBase = (G.stickers || []).filter(x => x && x.id && (x.p || 0) > 0 && (x.p || 0) <= 2000000).slice().sort((a, b) => (b.p || 0) - (a.p || 0));
      const topN = Math.min(stBase.length, Math.max(1, Math.ceil((G.stickers || []).length * 0.1)));
      const stAll = stBase.slice(0, topN);
      const st = stAll[(Math.random() * stAll.length) | 0];
      if (st) { addSticker(st.id, 1, bound); return 'Наклейка · ' + String(st.n || '').replace(/^Sticker \| /, '').slice(0, 34); }
    }
    addMoney(50000, bf);
    return '+' + fmtMoney(50000);
  }
  return null;
}

const bpUI = { tab: 'reward', sel: 0, needScroll: true, inited: false };

/* карточка уровня в горизонтальной ленте */
function bpTierCell(n, p, prem) {
  const i = n - 1;
  const { free, premium } = bpTierRewards(n, i);
  const unlocked = n <= p.tier;
  const claimedF = !!G.state.bp.claimed['f' + n];
  const claimedP = !!G.state.bp.claimed['p' + n];
  const cur = n === p.tier;
  const milestone = n % 10 === 0;

  const cell = (r, paid) => {
    if (!r) {
      return `<div class="bp-cell free off" title="Бесплатная дорожка — только до ${BP_FREE_TIERS} уровня">
        <span class="bp-cell-art"><i class="bp-cell-lock">${ISVG('lock')}</i></span>
        <span class="bp-cell-cap">только Gold</span>
      </div>`;
    }
    const claimed = paid ? claimedP : claimedF;
    const can = paid ? (prem && unlocked && !claimed) : (unlocked && !claimed);
    /* у забранного уровня показываем ту награду, которая реально выпала (мог быть другой план/секрет) */
    const saved = claimed && G.state.bp && G.state.bp.rewards ? G.state.bp.rewards[(paid ? 'p' : 'f') + n] : null;
    const rr = saved || r;
    const img = bpRewardImg(rr, i);
    const locked = paid && !prem;
    const rc = bpRewardColor(rr);
    const short = bpRewardShort(rr);
    const art = img
      ? `<img src="${img}" alt="" decoding="async" loading="lazy">`
      : (rr.kind === 'secret' ? '<span class="bp-secret">?</span>' : '<span class="bp-coin">₽</span>');
    return `<button class="bp-cell ${paid ? 'gold' : 'free'} ${unlocked ? '' : 'locked'} ${claimed ? 'taken' : ''} ${can ? 'can' : ''} ${bpUI.sel === i ? 'sel' : ''}"
        data-bptier="${n}" ${unlocked ? '' : 'disabled'} title="${adminEsc(rr.label || r.label || '')}" style="--rc:${rc}">
      <span class="bp-cell-art">${art}</span>
      <span class="bp-cell-cap">${adminEsc(short)}</span>
      ${claimed ? `<i class="bp-cell-ok">${ISVG('check')}</i>` : ''}
      ${locked && !claimed ? `<i class="bp-cell-lock">${ISVG('lock')}</i>` : ''}
      ${can ? '<i class="bp-cell-glow"></i>' : ''}
    </button>`;
  };

  return `<div class="bp-col ${unlocked ? 'on' : ''} ${cur ? 'cur' : ''} ${milestone ? 'milestone' : ''}">
    <div class="bp-col-n">${unlocked ? `<span>${n}</span>` : ISVG('lock')}</div>
    ${cell(premium, true)}
    ${cell(free, false)}
  </div>`;
}

/* вкладка «Задания» внутри пасса */
function bpTasksHtml() {
  const tasks = G.state.tasks || [];
  const done = tasks.filter(t => t.prog >= t.target).length;
  return `<div class="bp-tasks">
    <div class="bp-tasks-head">
      <b>Ежедневные задания</b>
      <span>${done} / ${tasks.length} · за задания дают очки пасса</span>
    </div>
    <div class="bp-tasks-list">
      ${tasks.map(t => {
        const complete = t.prog >= t.target;
        const pct = clamp((t.prog / t.target) * 100, 0, 100);
        return `<div class="bp-task ${complete ? 'done' : ''} ${t.ny ? 'ny-task' : ''}">
          <div class="bp-task-ic">${ICO(t.icon)}</div>
          <div class="bp-task-b">
            <div class="bp-task-n">${t.name}${t.ny ? ' <span class="ny-task-tag">Новый год</span>' : ''}</div>
            <div class="bp-task-bar"><i style="width:${pct}%"></i></div>
            <div class="bp-task-p">${Math.min(t.prog, t.target)} / ${t.target}</div>
          </div>
          <div class="bp-task-r">
            <span class="bp-task-rw">+${fmt(t.reward)} ₽</span>
            <button class="bp-task-btn ${complete && !t.claimed ? 'on' : ''}"
              data-bptask="${t.id}" ${complete && !t.claimed ? '' : 'disabled'}>
              ${t.claimed ? 'Получено' : complete ? 'Забрать' : 'В процессе'}
            </button>
          </div>
        </div>`;
      }).join('')}
    </div>
  </div>`;
}

function renderBattlepass() {
  const box = document.querySelector('#p-battlepass');
  const vis = !!(box && box.offsetParent !== null);
  if (vis && !bpUI.vis) bpUI.needScroll = true;
  bpUI.vis = vis;
  const prevScrollEl = box && box.querySelector('#bp-scroll');
  const prevScroll = prevScrollEl ? prevScrollEl.scrollLeft : 0;
  const s = G.state;
  const p = bpProgress();
  const prem = s.bp.premium;
  const claimable = bpClaimable();

  if (!G.state.bp) G.state.bp = { claimed: {}, premium: false };
  if (!bpUI.inited) { bpUI.inited = true; bpUI.sel = p.tier - 1; bpUI.needScroll = true; }
  if (bpUI.sel >= BP_TIERS) bpUI.sel = Math.max(0, p.tier - 1);

  const selN = clamp(bpUI.sel + 1, 1, BP_TIERS);
  const sel = bpTierRewards(selN, selN - 1);
  const selFree = sel.free;
  const selUnlocked = selN <= p.tier;
  const selClaimedF = !!s.bp.claimed['f' + selN];
  const selClaimedP = !!s.bp.claimed['p' + selN];
  const selImg = bpRewardImg(selFree, selN - 1);
  const selImgGold = bpRewardImg(sel.premium, selN - 1);
  /* для забранных наград показываем сохранённую фактическую награду */
  const bpSaved = (s.bp && s.bp.rewards) || {};
  const selRewP = selClaimedP && bpSaved['p' + selN] ? bpSaved['p' + selN] : sel.premium;
  const selRewF = selClaimedF && bpSaved['f' + selN] ? bpSaved['f' + selN] : selFree;
  const selImgGoldShow = selClaimedP && bpSaved['p' + selN] ? bpRewardImg(selRewP, selN - 1) : selImgGold;
  const selImgShow = selClaimedF && bpSaved['f' + selN] ? bpRewardImg(selRewF, selN - 1) : selImg;
  const ringPct = clamp((p.tier - 1 + p.into) / BP_TIERS * 100, 0, 100);

  const detailImg = (r, img) => img
    ? `<img src="${img}" alt="" decoding="async">`
    : (r && r.kind === 'secret' ? '<i class="bp-secret">?</i>' : '<i>₽</i>');

  box.innerHTML = `
    <div class="bp-h">
      <div class="bp-h-head">
        <div class="bp-tabs">
          <button class="bp-tab ${bpUI.tab === 'reward' ? 'on' : ''}" data-bptab="reward">НАГРАДЫ</button>
          <button class="bp-tab ${bpUI.tab === 'tasks' ? 'on' : ''}" data-bptab="tasks">ЗАДАНИЯ</button>
        </div>
        <div class="bp-season">
          <span class="bp-season-k">СЕЗОН 1 · БАТЛ-ПАСС</span>
          <b class="bp-season-t">DIA DE MUERTOS</b>
        </div>
        <div class="bp-head-r">
          <div class="pill">Доступно: <b>${claimable}</b></div>
          <button class="btn ghost mini" id="bp-all" ${claimable ? '' : 'disabled'}>Забрать всё</button>
        </div>
      </div>

      ${bpUI.tab === 'tasks' ? bpTasksHtml() : `
      <div class="bp-h-top">
        <div class="bp-h-prog">
          <div class="bp-prog-main-row">
            <div class="bp-lvl-ring" style="--p:${ringPct.toFixed(1)}">
              <div class="bp-lvl-in"><b>${p.tier}</b><span>УР.</span></div>
            </div>
            <div class="bp-prog-main">
              <div class="bp-xp-line">Уровень сезона <b>${p.tier}</b> / ${BP_TIERS}<span>${p.left} ур. до конца</span></div>
              <div class="bp-bar"><i style="width:${p.pct}%"></i></div>
              <div class="bp-xp-sub"><b>${fmt(p.xpInTier)}</b> / ${fmt(BP_XP_PER_TIER)} BP · ${p.tasksDone} заданий · ${p.ach} достижений</div>
            </div>
          </div>
          <div class="bp-prog-foot">
            <div class="bp-prog-note">${prem ? 'Gold Pass активен — открыты обе дорожки наград' : `Gold Pass открывает премиальную дорожку на всех ${BP_TIERS} уровнях, включая ножи, перчатки, наборы Cobblestone и секретные дропы`}</div>
            <button class="bp-gold-btn ${prem ? 'on' : ''}" id="bp-prem" ${prem ? 'disabled' : ''}>
              ${prem ? 'GOLD PASS АКТИВЕН' : `ПОЛУЧИТЬ GOLD PASS · ${fmtMoney(BP_PREMIUM_PRICE)}`}
            </button>
          </div>
        </div>

        <div class="bp-h-detail">
          <div class="bp-detail-head">
            <div>
              <div class="bp-detail-kicker">${selN === p.tier ? 'ТЕКУЩИЙ УРОВЕНЬ' : 'УРОВЕНЬ'} ${selN}</div>
              <div class="bp-detail-t">${selUnlocked ? 'Награды открыты' : 'Уровень закрыт'}</div>
              <div class="bp-detail-s">${selUnlocked ? 'Забери дроп в одну награду или всё сразу' : 'Откроется на ' + selN + '-м уровне сезона'}</div>
            </div>
            <div class="bp-detail-badge ${selUnlocked ? 'on' : ''}">${selUnlocked ? ISVG('check') : ISVG('lock')}</div>
          </div>
          <div class="bp-detail-rows">
            <div class="bp-drow gold">
              <span class="bp-drow-tag">GOLD</span>
              <span class="bp-drow-img">${detailImg(selRewP, selImgGoldShow)}</span>
              <span class="bp-drow-t">${adminEsc(selRewP.label || 'Секретная награда')}</span>
              ${selClaimedP ? `<b class="bp-ok">${ISVG('check')}</b>`
                : (prem && selUnlocked)
                  ? `<button class="bp-take" data-bp="p${selN}">Забрать</button>`
                  : `<b class="bp-lock">${prem ? 'закрыт' : 'нужен Gold'}</b>`}
            </div>
            ${selFree ? `
            <div class="bp-drow free">
              <span class="bp-drow-tag">FREE</span>
              <span class="bp-drow-img">${detailImg(selRewF, selImgShow)}</span>
              <span class="bp-drow-t">${adminEsc(selRewF.label || 'Секретная награда')}</span>
              ${selClaimedF ? `<b class="bp-ok">${ISVG('check')}</b>`
                : selUnlocked
                  ? `<button class="bp-take" data-bp="f${selN}">Забрать</button>`
                  : '<b class="bp-lock">закрыт</b>'}
            </div>` : `
            <div class="bp-drow free off">
              <span class="bp-drow-tag">FREE</span>
              <span class="bp-drow-img"><i>${ISVG('lock')}</i></span>
              <span class="bp-drow-t">Бесплатная дорожка — только до ${BP_FREE_TIERS} уровня</span>
              <b class="bp-lock">только Gold</b>
            </div>`}
          </div>
          <div class="bp-detail-note">Награды падают сразу в инвентарь. На ленте отмечены особые уровни: ножи, перчатки, наборы Cobblestone, агенты, музыка, наклейки, деньги и секретные дропы.</div>
        </div>
      </div>

      <div class="bp-h-pass">
        <div class="bp-h-labels">
          <div class="bp-h-label-spacer"><span>УР.</span></div>
          <div class="bp-h-label gold"><span>GOLD PASS · ${BP_TIERS} УР.</span></div>
          <div class="bp-h-label free"><span>FREE PASS · ${BP_FREE_TIERS} УР.</span></div>
        </div>
        <div class="bp-h-scroll" id="bp-scroll">
          <div class="bp-h-cols">
            ${Array.from({ length: BP_TIERS }, (_, i) => bpTierCell(i + 1, p, prem)).join('')}
          </div>
        </div>
      </div>
      <div class="bp-h-legend">
        <span><i class="bp-dot gold"></i>Gold Pass — все ${BP_TIERS} уровней</span>
        <span><i class="bp-dot free"></i>Free Pass — ${BP_FREE_TIERS} уровней бесплатно</span>
        <span class="bp-legend-r">Клик по ячейке — посмотреть награду · повторный клик по выбранной — забрать</span>
      </div>`}
    </div>
  `;

  /* вкладки */
  box.querySelectorAll('[data-bptab]').forEach(b => b.onclick = () => {
    bpUI.tab = b.dataset.bptab;
    if (bpUI.tab === 'reward') bpUI.needScroll = true;
    Audio2.click();
    renderBattlepass();
  });

  /* премиум */
  const premBtn = document.querySelector('#bp-prem');
  if (premBtn && !prem) premBtn.onclick = () => {
    const pay = spendMoneyEx(BP_PREMIUM_PRICE);
    if (!pay) { toast('Не хватает денег', fmtMoney(BP_PREMIUM_PRICE), 'bad'); return; }
    s.bp.premium = true;
    s.bp.premiumBound = pay.boundUsed > 0;   // куплен за ограниченные деньги — награды Gold ограничены
    saveGame(); Audio2.chime();
    toast('Gold Pass активирован', `Теперь доступны награды Gold на всех ${BP_TIERS} уровнях`, 'gold');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
  };

  /* выбор уровня в ленте */
  box.querySelectorAll('[data-bptier]').forEach(b => b.onclick = () => {
    const n = Number(b.dataset.bptier);
    if (!n) return;
    if (bpUI.sel === n - 1) {
      // повторный клик по выбранному уровню — забрать доступную награду
      const rf = bpTierRewards(n, n - 1);
      let code = '';
      if (rf.free && !s.bp.claimed['f' + n]) code = 'f' + n;
      else if (prem && !s.bp.claimed['p' + n]) code = 'p' + n;
      if (code && n <= p.tier) { claimBpTier(code); return; }
      return;
    }
    bpUI.sel = n - 1;
    Audio2.click();
    renderBattlepass();
  });

  /* забрать награду */
  box.querySelectorAll('[data-bp]').forEach(b => b.onclick = e => {
    e.stopPropagation();
    claimBpTier(b.dataset.bp);
  });

  function claimBpTier(code) {
    const paid = code[0] === 'p';
    const n = Number(code.slice(1));
    if (s.bp.claimed[code]) return;
    if (paid && !s.bp.premium) return;
    if (n > bpProgress().tier) return;
    const { free, premium } = bpTierRewards(n, n - 1);
    const reward = paid ? premium : free;
    if (!reward) return;
    const res = bpGive(reward, paid && s.bp.premiumBound);
    s.bp.claimed[code] = 1;
    if (!s.bp.rewards || typeof s.bp.rewards !== 'object') s.bp.rewards = {};
    s.bp.rewards[code] = res ? { kind: 'secret', label: res } : Object.assign({}, reward);
    saveGame();
    Audio2.chime();
    if (res) toast('Секретная награда', res, 'gold');
    else if (reward.kind === 'agent') toast('Агент получен', `${reward.label} · Инвентарь → вкладка «Агенты», оттуда можно надеть на аватар`, 'gold');
    else toast('Награда пасса', reward.label, 'gold');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
    if (window.GameAch) window.GameAch.sync();
  }

  /* задания внутри пасса */
  box.querySelectorAll('[data-bptask]').forEach(b => b.onclick = () => {
    const t = (G.state.tasks || []).find(x => x.id === b.dataset.bptask);
    if (!t || t.claimed || t.prog < t.target) return;
    t.claimed = true;
    addMoney(t.reward);
    addXP(15);
    G.state.stats.tasksDone = (G.state.stats.tasksDone || 0) + 1;
    if (t.ny) G.state.stats.nyTasks = (G.state.stats.nyTasks || 0) + 1;
    saveGame();
    toast('Награда получена', `+${fmtMoney(t.reward)}`, 'good');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
    if (window.GameAch) window.GameAch.sync();
  });

  /* забрать всё */
  const allBtn = document.querySelector('#bp-all');
  if (allBtn) allBtn.onclick = () => {
    let got = 0, secretNote = '', agentNote = '';
    if (!s.bp.rewards || typeof s.bp.rewards !== 'object') s.bp.rewards = {};
    for (let n = 1; n <= bpProgress().tier; n++) {
      for (const paid of [false, true]) {
        if (paid && !s.bp.premium) continue;
        const code = (paid ? 'p' : 'f') + n;
        if (s.bp.claimed[code]) continue;
        const { free, premium } = bpTierRewards(n, n - 1);
        const reward = paid ? premium : free;
        if (!reward) continue;
        const extra = bpGive(reward, paid && s.bp.premiumBound);
        if (extra) secretNote = extra;
        if (reward.kind === 'agent') agentNote = 'Агенты — в инвентаре, вкладка «Агенты»';
        s.bp.claimed[code] = 1;
        s.bp.rewards[code] = extra ? { kind: 'secret', label: extra } : Object.assign({}, reward);
        got++;
      }
    }
    if (!got) return;
    saveGame(); Audio2.chime();
    toast('Награды пасса забраны', secretNote ? `${got} шт. · Секрет: ${secretNote}${agentNote ? ' · ' + agentNote : ''}` : `${got} шт.${agentNote ? ' · ' + agentNote : ''}`, 'gold');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
    if (window.GameAch) window.GameAch.sync();
  };

  /* прокрутка ленты: к текущему уровню при открытии, иначе сохраняем позицию */
  const sc = document.querySelector('#bp-scroll');
  if (sc) {
    if (bpUI.needScroll) {
      bpUI.needScroll = false;
      const cur = sc.querySelector('.bp-col.cur');
      if (cur) sc.scrollLeft = Math.max(0, cur.offsetLeft - sc.clientWidth / 2 + cur.offsetWidth / 2);
    } else if (prevScroll > 0) {
      sc.scrollLeft = prevScroll;
    }
  }
}

/* =========================================================
   ТОПЫ ИГРОКОВ
   ========================================================= */
const topsUI = {
  tab: 'opened', entries: [], loaded: false, busy: false, online: false,
  at: 0, source: '', error: '', req: 0, lastTry: 0,
};

/* В топах только реальные игроки из общего рейтинга (Nostr) — без ботов. */
/* служебные аккаунты: вне рейтинга и без места; админ виден с пометкой */
/* админский аккаунт — старый 000000; новые игроки получают 000001, 000002… */
const TOP_ADMIN_ID = '000000';
/* тестовые снапшоты из наших проверок (в рейтинге/админке не показываем) */
const TOP_TEST_IDS = new Set(['986194', '399536', '468584', '671371', '303899', '218532', '330102']);
const SEQ_ID_RE = /^0{2}\d{4}$/;   // новые последовательные ID: 000001+ (000000 — админ)
function boardFlags(id) {
  id = String(id || '');
  const admin = id === TOP_ADMIN_ID;
  const test = !admin && TOP_TEST_IDS.has(id);
  return { admin, test, fair: !admin && !test };
}
/* служебный/тестовый снапшот: известный тестовый ID или пустой неименованный
   снапшот со старым случайным ID (так выглядели запуски тестовых браузеров) */
function isTestEntry(e) {
  if (!e || !e.id) return false;
  const id = String(e.id);
  if (id === TOP_ADMIN_ID) return false;
  if (TOP_TEST_IDS.has(id)) return true;
  if (id === String(G.state.playerId || '')) return false;
  if ((Number(e.opened) || 0) > 0) return false;
  const nm = String(e.name || '').trim();
  if (nm && nm !== 'Игрок') return false;
  return !SEQ_ID_RE.test(id);
}

/* реальный игрок для админ-панели: отсекаем пустые снапшоты ботов и тестовых
   браузеров (ник «Игрок», 1 уровень, 0 открытий, пустой инвентарь и профиль) */
function isRealPlayerEntry(p) {
  if (!p || !p.id) return false;
  if (String(p.id) === String(G.state.playerId || '')) return true;
  if (isTestEntry(p) || boardFlags(p.id).test) return false;
  if ((Number(p.opened) || 0) > 0) return true;
  if ((Number(p.level) || 1) > 1) return true;
  const nm = String(p.name || '').trim();
  if (nm && nm !== 'Игрок') return true;
  if ((Number(p.invN) || 0) > 0 || (Array.isArray(p.inv) && p.inv.length > 0)) return true;
  if (p.bestDrop) return true;
  const pf = p.pf || {};
  if ((Number(pf.prime) || 0) > 0) return true;
  if (pf.av && pf.av !== 'a-default') return true;
  if (pf.avImg) return true;
  if (pf.frame && pf.frame !== 'f-none') return true;
  if (pf.wall && pf.wall !== 'w-cs2-hero') return true;
  if (pf.title || pf.status) return true;
  if (Array.isArray(pf.medals) && pf.medals.length > 0) return true;
  if ((Number(pf.ach) || 0) > 0 || (Number(pf.wins) || 0) > 0 || (Number(pf.contracts) || 0) > 0) return true;
  return false;
}

function topRows(kind) {
  const key = kind === 'money' ? 'money' : kind === 'level' ? 'lvl' : 'opened';
  const O = window.GameOnline;
  const friends = O && O.friendsList ? O.friendsList() : [];
  const friendSet = new Set(friends);
  const myId = G.state.playerId;
  const st = G.state;

  /* реальные игроки из общего рейтинга (Nostr) */
  const real = [];
  (topsUI.entries || []).forEach(e => {
    if (!e || !e.id) return;
    const mine = e.id === myId;
    /* пустые/тестовые снапшоты (без открытых кейсов) в таблицу не попадают */
    if (!mine && ((Number(e.opened) || 0) <= 0 || isTestEntry(e))) return;
    const nm = mine ? String((st.profile && st.profile.name) || e.name || 'Игрок') : String(e.name || 'Игрок');
    const ownPf = mine ? ((ratingMySnap() || {}).pf || e.pf || {}) : (e.pf || {});
    real.push({
      id: String(e.id), real: true, bot: false,
      n: nm, av: nm.slice(0, 1).toUpperCase() || 'И', pf: ownPf,
      me: mine, friend: friendSet.has(e.id) && !mine,
      opened: Math.max(0, Number(e.opened) || 0),
      money: Math.max(0, Number(e.wealth) || 0),
      lvl: Math.max(1, Number(e.level) || 1),
      best: e.bestDrop || '—', at: Number(e.at) || 0,
    });
  });

  /* свой результат всегда в таблице, даже если снапшот ещё не загрузился */
  if (!real.some(r => r.me)) {
    const snap = ratingMySnap();
    const bd = st.stats.bestDrop;
    const bestIt = bd ? G.items.get(bd.id) : null;
    const nm = (st.profile && st.profile.name) || 'Игрок';
    real.push({
      id: myId, real: true, bot: false, n: nm, av: 'Я', pf: (snap && snap.pf) || {},
      me: true, friend: false,
      opened: snap ? snap.opened : (st.stats.opened || 0),
      money: snap ? snap.wealth : (st.stats.earned || 0),
      lvl: snap ? snap.level : (st.level || 1),
      best: bestIt ? (bestIt.w + (bestIt.s ? ' | ' + bestIt.s : '')) : '—', at: Date.now(),
    });
  }

  real.forEach(r => {
    const f = boardFlags(r.id);
    r.admin = f.admin; r.test = f.test; r.fair = f.fair;
  });
  real.sort((a, b) => (b[key] || 0) - (a[key] || 0) || (b.at || 0) - (a.at || 0));
  let place = 0;
  real.forEach(r => { r.place = r.fair ? ++place : 0; });
  const myRow = real.find(r => r.me);
  const myRank = myRow && myRow.fair ? myRow.place : 0;
  const realN = real.filter(r => r.fair).length;
  return { real, bots: [], rows: real, myRank, realN };
}

/* игрок сменил ник: сразу обновляем свой снапшот в кэше/релеях и таблицы */
function onOwnNameChanged() {
  const O = window.GameOnline;
  const s = G.state;
  if (O) {
    try {
      if (O.readCache && O.writeCache) {
        const c = O.readCache();
        const entries = (c.entries || []).map(e => (e && e.id === s.playerId) ? Object.assign({}, e, { name: (s.profile && s.profile.name) || 'Игрок' }) : e);
        O.writeCache(entries, c.at || Date.now());
      }
    } catch (e) {}
    try { if (O.publishSnapshot) O.publishSnapshot(true); } catch (e) {}
  }
  if (currentPage === 'tops') renderTops();
  else if (currentPage === 'rating') renderRating();
}

/* обновить данные «Топов» и «Рейтинга» из общего результата fetchBoard */
function applyBoardResult(res) {
  const entries = (res && res.entries) || [];
  const at = (res && res.at) || 0;
  const online = !!(res && res.online);
  const source = (res && res.source) || '';
  const err = (res && res.error) || '';
  topsUI.entries = entries;
  topsUI.at = at;
  topsUI.online = online;
  topsUI.source = source;
  topsUI.error = online ? '' : err;
  topsUI.loaded = true;
  ratingUI.entries = entries;
  ratingUI.at = at;
  ratingUI.online = online;
  ratingUI.source = source;
  ratingUI.error = online ? '' : (err === 'timeout' ? 'релеи не ответили' : '');
  ratingUI.loaded = true;
}

async function loadTopsOnline(force) {
  const O = window.GameOnline;
  if (!O || !O.fetchBoard) return;
  const now = Date.now();
  if (topsUI.busy) return;
  if (!force && now - topsUI.lastTry < 12000) return;
  topsUI.busy = true;
  topsUI.lastTry = now;
  topsUI.req++;
  const req = topsUI.req;
  if (currentPage === 'tops') renderTops();
  let res;
  try { res = await O.fetchBoard({ force: true }); }
  catch (e) { res = { entries: topsUI.entries || [], at: topsUI.at || 0, online: false, source: 'cache', error: String((e && e.message) || e || '') }; }
  if (req !== topsUI.req) { topsUI.busy = false; return; }
  applyBoardResult(res);
  topsUI.busy = false;
  if (currentPage === 'tops') renderTops();
  else if (currentPage === 'rating' && !ratingUI.busy) renderRating();
}

/* авто-обновление таблиц, пока открыта страница «Топы» или «Рейтинг» */
function autoRefreshBoards() {
  if (document.hidden) return;
  const now = Date.now();
  if (currentPage === 'tops') {
    if (!topsUI.busy && (!topsUI.loaded || now - (topsUI.at || 0) > 45000)) loadTopsOnline(false);
  } else if (currentPage === 'rating') {
    if (!ratingUI.busy && (!ratingUI.loaded || now - (ratingUI.at || 0) > 45000)) refreshRating(false);
  }
}

/* =========================================================
   ОБЩИЙ РЕЙТИНГ (Nostr) + ДРУЗЬЯ ПО ID
   ========================================================= */
const ratingUI = { friendsOnly: false, busy: false, loaded: false, entries: [], at: 0, online: false, source: '', error: '', req: 0 };

const escRating = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function ratingMySnap() {
  const O = window.GameOnline;
  if (!O) return null;
  try { return O.buildSnapshot(); } catch (e) { return null; }
}

function ratingRows() {
  const O = window.GameOnline;
  const friends = O ? O.friendsList() : [];
  const myId = G.state.playerId;
  /* пустые профили (ни одного открытого кейса) и тестовые снапшоты в рейтинг не попадают */
  let rows = (ratingUI.entries || []).filter(e => e && e.id && (e.id === myId || ((Number(e.opened) || 0) > 0 && !isTestEntry(e)))).slice();
  if (ratingUI.friendsOnly) {
    const set = new Set(friends); set.add(myId);
    rows = rows.filter(e => set.has(e.id));
  }
  rows.forEach(e => {
    const f = boardFlags(e.id);
    e.admin = f.admin; e.test = f.test; e.fair = f.fair;
  });
  rows.sort((a, b) => (b.wealth - a.wealth) || (b.at - a.at));
  let place = 0;
  rows.forEach(e => { e.place = e.fair ? ++place : 0; });
  return { rows, friends, myId };
}

function ratingTime(at) {
  if (!at) return '—';
  try {
    const d = new Date(at);
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return '—'; }
}

/* =========================================================
   ПРОСМОТР ПРОФИЛЕЙ ИГРОКОВ (аватар, стена, звание, медали)
   ========================================================= */
function pfOfEntry(e) {
  return (e && e.pf && typeof e.pf === 'object') ? e.pf : {};
}
function pfOwnSnap() {
  try {
    const O = window.GameOnline;
    return (O && O.buildSnapshot) ? O.buildSnapshot() : null;
  } catch (e) { return null; }
}
function pfAvaView(pf, name) {
  const A = ACH();
  const p = pf || {};
  if (p.av === 'a-custom' && p.avImg) return { bg: '#0d1117', html: `<img src="${escRating(p.avImg)}" alt="">` };
  if (A) {
    const av = A.avaOf(p.av || '');
    if (av && (av.img || av.icon)) return { bg: av.bg || '#1a2230', html: avaIcon(av) };
  }
  const h = avatarHue(name || 'И');
  return {
    bg: `linear-gradient(140deg,hsl(${h},55%,44%),hsl(${h},55%,24%))`,
    html: escRating(((name || 'И').slice(0, 1)).toUpperCase()),
  };
}
/* строка игрока в рейтинге/топах: реальный аватар (картинка, агент или буква) */
function pfRowAvaHtml(e, name, isMe, cls) {
  let pf = pfOfEntry(e);
  if (isMe) {
    const snap = pfOwnSnap();
    if (snap && snap.pf) pf = snap.pf;
  }
  const v = pfAvaView(pf, name);
  return `<div class="${cls}" style="--a:${avatarHue(name || 'И')};background:${v.bg}">${v.html}</div>`;
}

function openPlayerProfile(id, entry) {
  const modal = document.querySelector('#player-modal');
  if (!modal) return;
  const A = ACH();
  const O = window.GameOnline;
  id = String(id || '');
  if (!/^\d{6}$/.test(id)) return;
  const myId = G.state.playerId;
  const isMe = id === myId;
  let e = (entry && entry.id === id) ? entry : null;
  if (!e) {
    const all = [].concat(ratingUI.entries || [], topsUI.entries || [], devUI.players || []);
    e = all.find(x => x && x.id === id) || null;
  }
  let ownSnap = null;
  if (isMe) {
    ownSnap = pfOwnSnap();
    if (ownSnap) e = Object.assign({}, e || {}, ownSnap);
  }
  if (!e) { toast('Профиль не найден', 'Игрок ещё не публиковал результат', 'bad'); return; }
  const pf = (ownSnap && ownSnap.pf) ? ownSnap.pf : pfOfEntry(e);
  const name = isMe ? ((G.state.profile && G.state.profile.name) || e.name || 'Игрок') : (e.name || 'Игрок');
  const av = pfAvaView(pf, name);
  const pfTier = primeTierOfPf(pf);
  let wall = A ? A.wallOf(pf.wall) : { css: '' };
  let frame = A ? A.frameOf(pf.frame) : { css: '' };
  if (wall && wall.prime && pfTier < wall.prime) wall = A ? A.wallOf('w-cs2-hero') : { css: '' };
  if (frame && frame.prime && pfTier < frame.prime) frame = A ? A.frameOf('f-none') : { css: '' };
  const rk = (A && pf.title) ? A.rankOf(pf.title) : null;
  const pfSince = primeSinceText(pf.primeSince);
  const meds = (pf.medals || []).map(mid => (A && A.medalMap) ? A.medalMap.get(mid) : null).filter(Boolean);
  const invRows = (Array.isArray(e.inv) ? e.inv : []).map(row => {
    const it = G.items.get(String(row[0] || ''));
    if (!it) return null;
    const wear = String(row[1] || '').toUpperCase();
    const st = !!row[2];
    const phase = row[3] == null ? null : (String(row[3]) || null);
    const pat = row[4] == null ? null : Number(row[4]);
    const flt = row[5] == null ? null : Number(row[5]);
    const n = Math.max(1, Math.round(Number(row[6]) || 1));
    let val = 0;
    try { val = priceOf(it, wear || null, st, phase, pat, flt) * n; } catch (err) { val = (it.p || 0) * n; }
    return { it, n, wear, st, phase, pat, flt, val };
  }).filter(Boolean).sort((a, b) => b.val - a.val);
  const top = invRows.slice(0, 8);
  const invN = Math.max(0, Math.round(Number(e.invN) || invRows.reduce((a, r) => a + r.n, 0)));
  const invV = Math.max(0, Math.round(Number(e.invV) || invRows.reduce((a, r) => a + r.val, 0)));
  const friends = (O && O.friendsList) ? O.friendsList() : [];
  const isFriend = !isMe && friends.includes(id);
  let rankPos = 0;
  if (!isMe) {
    const f = boardFlags(id);
    if (f.fair) {
      const sorted = (ratingUI.entries || [])
        .filter(x => x && x.id && (Number(x.opened) || 0) > 0 && boardFlags(x.id).fair)
        .sort((a, b) => (b.wealth - a.wealth) || (b.at - a.at));
      rankPos = sorted.findIndex(x => x.id === id) + 1;
    }
  }
  const eFlags = boardFlags(id);

  const itemHtml = r => {
    const rr = rarityOf(r.it.r);
    return `<div class="player-item" style="--rc:${rr.color}">
      <span class="player-item-img"><img src="${itemImg(r.it)}" alt="" loading="lazy" decoding="async"></span>
      <span class="player-item-info">
        <b>${escRating(r.it.n)}${r.it.s ? ` <em>| ${escRating(r.it.s)}</em>` : ''}</b>
        <span>${escRating(rr.ru)} · ${escRating(r.wear || '—')}${r.st ? ' · StatTrak™' : ''}${r.n > 1 ? ` · ×${r.n}` : ''}</span>
      </span>
      <span class="player-item-val">${fmtMoney(r.val)}</span>
    </div>`;
  };

  modal.innerHTML = `
    <button class="icon-btn player-close" data-close="ov-player" title="Закрыть">✕</button>
    <div class="player-hero" style="background:${A ? A.wallCss(wall) : (wall.css || '')};background-size:cover;background-position:center">
      <div class="player-hero-glow"></div>
      <div class="player-ava" style="background:${av.bg};box-shadow:${frame.css || '0 12px 30px rgba(0,0,0,.5)'}">${av.html}</div>
      <div class="player-hero-info">
        <div class="player-name ${primeNameCls(pfTier)}">${escRating(name)} ${primeBadgeHtml(pfTier)}<span class="rt-id-pill">ID ${escRating(id)}</span>${isMe ? ' <span class="me-tag">это ты</span>' : ''}${isFriend ? ' <span class="rt-friend-tag">друг</span>' : ''}${eFlags.admin ? ' <span class="rt-special-tag admin" title="Служебный аккаунт — вне рейтинга">админ</span>' : eFlags.test ? ' <span class="rt-special-tag test" title="Тестовый аккаунт — вне рейтинга">тест</span>' : ''}</div>
        ${pfTier ? `<div class="player-prime-line"><b>${pfTier >= 2 ? 'PRIME ELITE' : 'PRIME'}</b>${pfSince ? ` · ${pfSince}` : ' · навсегда'}</div>` : ''}
        ${pf.status ? `<div class="player-status-line">«${escRating(pf.status)}»</div>` : ''}
        ${rk ? `<div class="pf-rank" style="--c:${rk.color}"><span class="pf-rank-ic">${rankGlyph(rk, 'sm')}</span><b>${escRating(rk.name)}</b></div>` : ''}
        <div class="player-sub">Уровень ${Math.max(1, Math.round(Number(e.level) || 1))} · открыто ${fmt(Math.max(0, Number(e.opened) || 0))} кейсов${rankPos ? ` · #${rankPos} в рейтинге` : ''}</div>
        <div class="pf-hero-medals">
          ${meds.length ? meds.map(m => `<span class="pf-medal" style="--c:${m.color}" title="${escRating(m.name)}">${medalGlyph(m)}</span>`).join('')
            : '<span class="pf-medal-empty">Медали не надеты</span>'}
        </div>
        <div class="player-actions">
          ${isMe
            ? '<button class="btn ghost small" id="pl-open-me">Открыть мой профиль</button>'
            : `<button class="btn ${isFriend ? 'ghost' : 'primary'} small" id="pl-friend">${isFriend ? 'Убрать из друзей' : 'Добавить в друзья'}</button>`}
          <button class="btn ghost small" id="pl-copy">Копировать ID</button>
        </div>
      </div>
    </div>
    <div class="player-stats">
      <div><span>Богатство</span><b class="gold">${fmtMoney(Math.max(0, Number(e.wealth) || 0))}</b></div>
      <div><span>Инвентарь</span><b>${fmtMoney(invV)}</b></div>
      <div><span>Предметов</span><b>${fmt(invN)}</b></div>
      <div><span>Достижения</span><b>${Math.max(0, Number(pf.ach) || 0)}</b></div>
      <div><span>Победы в апгрейде</span><b>${fmt(Math.max(0, Number(pf.wins) || 0))}</b></div>
      <div><span>Контракты</span><b>${fmt(Math.max(0, Number(pf.contracts) || 0))}</b></div>
    </div>
    <div class="player-best">Лучший дроп: <b>${escRating(e.bestDrop || '—')}</b></div>
    ${top.length ? `<div class="player-sec-t">Лучшие предметы <span>топ-${top.length} из ${fmt(invN)}</span></div><div class="player-items">${top.map(itemHtml).join('')}</div>` : ''}
  `;
  openOverlay('ov-player');

  const frBtn = modal.querySelector('#pl-friend');
  if (frBtn) frBtn.onclick = () => {
    if (!O) return;
    if (isFriend) { O.removeFriend(id); toast('Убран из друзей', id, 'info'); }
    else {
      const res = O.addFriend(id);
      if (!res || !res.ok) { toast('Не добавлен', (res && res.msg) || 'Проверь ID', 'bad'); return; }
      toast('Друг добавлен', id, 'good');
    }
    if (currentPage === 'rating') renderRating();
    else if (currentPage === 'tops') renderTops();
    openPlayerProfile(id, e);
  };
  const meBtn = modal.querySelector('#pl-open-me');
  if (meBtn) meBtn.onclick = () => { closeOverlay('ov-player'); go('profile'); };
  const cpBtn = modal.querySelector('#pl-copy');
  if (cpBtn) cpBtn.onclick = () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id);
    } catch (err) {}
    toast('ID скопирован', id, 'good');
  };
}

function renderRating() {
  const box = document.querySelector('#p-rating');
  if (!box) return;
  const O = window.GameOnline;
  const my = ratingMySnap();
  const myId = G.state.playerId;
  const myPf = (my && my.pf) || {};
  const myTier = primeTierOfPf(myPf);

  if (!O) {
    box.innerHTML = `<div class="rating-card"><div class="rating-empty"><b>Рейтинг недоступен</b><span>Не загрузился модуль онлайн-рейтинга (js/online.js). Игра работает офлайн, прогресс не потерян.</span></div></div>`;
    return;
  }

  if (!ratingUI.loaded && !ratingUI.busy) {
    setTimeout(() => refreshRating(false), 30);
  }

  const { rows, friends } = ratingRows();
  const friendSet = new Set(friends);
  const myRow = rows.find(r => r.id === myId);
  const myRank = myRow && myRow.fair ? myRow.place : 0;
  const total = rows.filter(r => r.fair).length;

  const statusText = ratingUI.busy
    ? 'Синхронизация с релеями…'
    : ratingUI.online
      ? `Онлайн · обновлено ${ratingTime(ratingUI.at)}`
      : ratingUI.loaded
        ? `${ratingUI.source === 'cache' ? 'Офлайн-кэш' : 'Офлайн'} · обновлено ${ratingTime(ratingUI.at)}${ratingUI.error ? ' · ' + escRating(ratingUI.error) : ''}`
        : 'Готовим рейтинг…';

  const myPub = (() => { try { return O.getPub(); } catch (e) { return ''; } })();
  const relayList = (O.RELAYS || []).map(r => String(r).replace(/^wss:\/\//, '')).join(' · ');

  box.innerHTML = `
    <div class="rating-hero">
      <div class="rating-me">
        ${(() => { const v = pfAvaView((my && my.pf) || {}, (G.state.profile && G.state.profile.name) || 'Я'); return `<div class="rating-av" style="--a:${avatarHue((G.state.profile && G.state.profile.name) || 'Я')};background:${v.bg}">${v.html}</div>`; })()}
        <div class="rating-me-info">
          <div class="rating-me-name"><span class="${primeNameCls(myTier)}">${escRating((G.state.profile && G.state.profile.name) || 'Игрок')}</span> ${primeBadgeHtml(myTier)}<span class="rt-id-pill">${escRating(myId)}</span></div>
          ${myPf.status ? `<div class="rt-status-line">«${escRating(myPf.status)}»</div>` : ''}
          <div class="rating-me-sub">Богатство: <b class="gold">${my ? fmtMoney(my.wealth) : '—'}</b> · уровень ${G.state.level} · открыто ${fmt((G.state.stats && G.state.stats.opened) || 0)} кейсов</div>
          <div class="rating-me-id">
            <span>ID: <b>${escRating(myId)}</b></span>
            <button class="btn ghost small" id="rt-copy">Копировать ID</button>
            <button class="btn ghost small" id="rt-friend-copy">ID для друзей</button>
          </div>
        </div>
      </div>
      <div class="rating-hero-stats">
        <div class="rating-cell"><span>Твоё место</span><b class="gold">${myRank ? '#' + myRank : '—'}</b></div>
        <div class="rating-cell"><span>Игроков</span><b>${total}</b></div>
        <div class="rating-cell"><span>Друзей</span><b>${friends.length}</b></div>
      </div>
    </div>

    <div class="rating-bar">
      <div class="rating-status ${ratingUI.online ? 'on' : (ratingUI.busy ? 'wait' : 'off')}"><i></i><span>${statusText}</span></div>
      <div class="rating-actions">
        <label class="rating-chk"><input type="checkbox" id="rt-friends-only" ${ratingUI.friendsOnly ? 'checked' : ''}><span>Только друзья</span></label>
        <button class="btn ghost small" id="rt-publish" ${ratingUI.busy ? 'disabled' : ''}>Опубликовать</button>
        <button class="btn primary small" id="rt-refresh" ${ratingUI.busy ? 'disabled' : ''}>${ratingUI.busy ? 'Обновляем…' : 'Обновить рейтинг'}</button>
      </div>
    </div>

    <div class="rating-friends">
      <div class="rating-friends-head">
        <div class="rating-friends-txt">
          <b>Друзья по ID</b>
          <span>Добавь ID друга — он подсветится в таблице, а «Только друзья» оставит в рейтинге лишь тебя и друзей. ID — номер из 6 цифр (например, 000001), список хранится локально.</span>
        </div>
        <div class="rating-friend-add">
          <input class="admin-input" id="rt-friend-in" maxlength="6" inputmode="numeric" placeholder="000001" autocomplete="off" spellcheck="false">
          <button class="btn primary small" id="rt-friend-add">Добавить</button>
        </div>
      </div>
      ${friends.length ? `<div class="rating-chips">
        ${friends.map(id => `<span class="rt-chip">${escRating(id)}<button data-rt-rm="${escRating(id)}" title="Убрать из друзей">✕</button></span>`).join('')}
      </div>` : `<div class="rating-nofriends">Пока никого нет. Попроси друга скинуть его ID из профиля или настроек.</div>`}
    </div>

    <div class="rating-table">
      <div class="rt-row head">
        <div class="rt-rank">#</div>
        <div class="rt-player">Игрок</div>
        <div class="rt-val">Богатство</div>
        <div class="rt-extra">Уровень · кейсы</div>
        <div class="rt-best">Лучший дроп</div>
      </div>
      ${ratingUI.busy && !total ? `<div class="rating-loading"><div class="rating-spin"></div><span>Запрашиваем рейтинг у релеев Nostr…</span></div>` : ''}
      ${rows.map((e, i) => {
        const isMe = e.id === myId;
        const isFr = friendSet.has(e.id);
        const medal = e.place === 1 ? 'gold' : e.place === 2 ? 'silver' : e.place === 3 ? 'bronze' : '';
        const rowName = isMe ? ((G.state.profile && G.state.profile.name) || e.name || 'Игрок') : (e.name || 'Игрок');
        const nm = escRating(rowName);
        const rPf = isMe ? myPf : pfOfEntry(e);
        const rTier = primeTierOfPf(rPf);
        return `<div class="rt-row ${isMe ? 'me' : ''} ${isFr ? 'friend' : ''} ${medal} ${rTier ? 'has-prime' + (rTier >= 2 ? ' elite' : '') : ''} ${e.fair ? '' : 'special ' + (e.admin ? 'admin' : 'test')} has-prof" data-prof-id="${escRating(e.id)}" title="Открыть профиль">
          <div class="rt-rank">${e.place || '—'}</div>
          <div class="rt-player">
            ${pfRowAvaHtml(e, rowName, isMe, 'rt-av')}
            <div class="rt-nm"><span class="${primeNameCls(rTier)}">${nm}</span>${primeBadgeHtml(rTier)}${isMe ? ' <span class="me-tag">это ты</span>' : ''}${isFr && !isMe ? ' <span class="rt-friend-tag">друг</span>' : ''}${e.admin ? ' <span class="rt-special-tag admin" title="Служебный аккаунт — вне рейтинга">админ</span>' : e.test ? ' <span class="rt-special-tag test" title="Тестовый аккаунт — вне рейтинга">тест</span>' : ''}</div>
            <div class="rt-id">${escRating(e.id)}${rPf && rPf.status ? ` · «${escRating(rPf.status)}»` : ''}</div>
          </div>
          <div class="rt-val">${fmtMoney(e.wealth)}</div>
          <div class="rt-extra">ур. ${e.level} · ${fmt(e.opened)}</div>
          <div class="rt-best">${escRating(e.bestDrop || '—')}</div>
        </div>`;
      }).join('')}
      ${ratingUI.loaded && !rows.length ? `<div class="rating-empty"><b>${ratingUI.friendsOnly ? 'Среди друзей пока пусто' : 'В рейтинге пока никого'}</b><span>${ratingUI.friendsOnly ? 'Проверь ID друзей или выключи фильтр.' : 'Нажми «Опубликовать» — твой результат появится в таблице.'}</span></div>` : ''}
    </div>

    <div class="rating-foot">
      <div><b>Как это работает:</b> игра подписывает твой результат ключом устройства и отправляет в публичные релеи Nostr (${escRating(relayList)}). Никто не может подделать чужой результат без ключа, а без сети показывается последний кэш. Пустые профили скрыты; служебные аккаунты (админ и тестовые) помечены и не занимают места в рейтинге.</div>
      <div class="rating-pub">Ключ подписи: <b>${myPub ? escRating(myPub.slice(0, 16)) + '…' : '—'}</b></div>
    </div>
  `;

  const copyId = () => copyPlayerId();
  const cp1 = box.querySelector('#rt-copy'); if (cp1) cp1.onclick = copyId;
  const cp2 = box.querySelector('#rt-friend-copy'); if (cp2) cp2.onclick = copyId;
  box.querySelectorAll('.rt-row[data-prof-id]').forEach(r => r.onclick = ev => {
    if (ev.target.closest('button')) return;
    const entry = rows.find(x => x.id === r.dataset.profId) || null;
    openPlayerProfile(r.dataset.profId, entry);
  });
  const btnR = box.querySelector('#rt-refresh'); if (btnR) btnR.onclick = () => refreshRating(true);
  const btnP = box.querySelector('#rt-publish'); if (btnP) btnP.onclick = async () => {
    if (ratingUI.busy) return;
    ratingUI.busy = true; renderRating();
    try { await O.publishSnapshot(true); toast('Результат опубликован', 'Рейтинг обновится при синхронизации', 'good'); }
    catch (e) { toast('Не удалось опубликовать', 'Проверь интернет', 'bad'); }
    ratingUI.busy = false;
    if (currentPage === 'rating') renderRating();
  };
  const chk = box.querySelector('#rt-friends-only'); if (chk) chk.onchange = () => { ratingUI.friendsOnly = !!chk.checked; renderRating(); };

  const addFriend = () => {
    const inp = box.querySelector('#rt-friend-in');
    if (!inp) return;
    const res = O.addFriend(inp.value);
    if (!res || !res.ok) { toast('Не добавлен', (res && res.msg) || 'Проверь ID', 'bad'); inp.focus(); return; }
    toast('Друг добавлен', inp.value.trim(), 'good');
    renderRating();
  };
  const fbtn = box.querySelector('#rt-friend-add'); if (fbtn) fbtn.onclick = addFriend;
  const finp = box.querySelector('#rt-friend-in');
  if (finp) finp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addFriend(); } };
  box.querySelectorAll('[data-rt-rm]').forEach(b => b.onclick = () => {
    O.removeFriend(b.dataset.rtRm);
    toast('Убран из друзей', b.dataset.rtRm, 'info');
    renderRating();
  });
}

async function refreshRating(publishFirst) {
  const O = window.GameOnline;
  if (!O || ratingUI.busy) return;
  ratingUI.busy = true;
  ratingUI.req++;
  const req = ratingUI.req;
  if (currentPage === 'rating') renderRating();
  try {
    if (publishFirst) { try { await O.publishSnapshot(true); } catch (e) {} }
    const res = await O.fetchBoard({ force: true });
    if (req !== ratingUI.req) return;
    applyBoardResult(res);
    topsUI.lastTry = Date.now();
  } catch (e) {
    if (req !== ratingUI.req) return;
    ratingUI.loaded = true;
    ratingUI.online = false;
    ratingUI.error = String((e && e.message) || e || '');
  }
  ratingUI.busy = false;
  if (currentPage === 'rating') renderRating();
}

function renderTops() {
  const box = document.querySelector('#p-tops');
  if (!box) return;
  const O = window.GameOnline;
  const kind = topsUI.tab;
  const { real, rows, myRank, realN } = topRows(kind);
  const myOpened = G.state.stats.opened;

  if (O && !topsUI.loaded && !topsUI.busy) {
    setTimeout(() => loadTopsOnline(false), 30);
  }

  const tabs = [
    ['opened', 'По кейсам', 'открыто'],
    ['money', 'По богатству', 'богатство'],
    ['level', 'По уровню', 'уровень'],
  ];
  const unitOf = k => k === 'money' ? (v => fmtMoney(v)) : k === 'level' ? (v => String(v)) : (v => fmt(v) + ' шт');
  const valOf = r => kind === 'money' ? r.money : kind === 'level' ? r.lvl : r.opened;

  const statusText = topsUI.busy
    ? 'Обновляем таблицу с релеев…'
    : topsUI.online
      ? `Онлайн · обновлено ${ratingTime(topsUI.at)}`
      : topsUI.loaded
        ? `${topsUI.source === 'cache' ? 'Офлайн-кэш' : 'Офлайн'} · обновлено ${ratingTime(topsUI.at)}${topsUI.error && topsUI.error !== 'timeout' ? ' · ' + escRating(topsUI.error) : ''}`
        : 'Загружаем игроков…';

  box.innerHTML = `
    <div class="tops-hero">
      <div class="tops-me">
        ${(() => { const v = pfAvaView(((ratingMySnap() || {}).pf) || {}, (G.state.profile && G.state.profile.name) || 'Я'); return `<div class="tops-av" style="--a:${avatarHue((G.state.profile && G.state.profile.name) || 'Я')};background:${v.bg}">${v.html}</div>`; })()}
        <div>
          <div class="tops-me-name">Твоя позиция</div>
          <div class="tops-me-sub">${myRank ? '#' + myRank : '—'} ${plural(myRank || 0, 'место', 'места', 'мест')} среди ${realN} ${plural(realN, 'игрока', 'игроков', 'игроков')} · открыто ${fmt(myOpened)}</div>
        </div>
      </div>
      <div class="tops-hero-stats">
        <div class="tops-cell"><span>Открыто кейсов</span><b>${fmt(myOpened)}</b></div>
        <div class="tops-cell"><span>Богатство</span><b class="gold">${fmtMoney(real.find(r => r.me) ? real.find(r => r.me).money : G.state.stats.earned)}</b></div>
        <div class="tops-cell"><span>Уровень</span><b>${G.state.level}</b></div>
      </div>
    </div>

    <div class="tops-bar">
      <div class="rating-status ${topsUI.online ? 'on' : (topsUI.busy ? 'wait' : 'off')}"><i></i><span>${statusText}</span></div>
      <div class="rating-actions">
        <button class="btn ghost small" id="tops-publish" ${topsUI.busy ? 'disabled' : ''}>Опубликовать себя</button>
        <button class="btn primary small" id="tops-refresh" ${topsUI.busy ? 'disabled' : ''}>${topsUI.busy ? 'Обновляем…' : 'Обновить'}</button>
      </div>
    </div>

    <div class="seg tops-tabs" id="tops-tabs">
      ${tabs.map(([k, n]) => `<button data-tt="${k}" class="${kind === k ? 'on' : ''}">${n}</button>`).join('')}
    </div>

    <div class="tops-table">
      <div class="tops-row head">
        <div class="tr-rank">#</div>
        <div class="tr-player">Игрок</div>
        <div class="tr-val">${kind === 'money' ? 'Богатство' : kind === 'level' ? 'Уровень' : 'Кейсов'}</div>
        <div class="tr-best">Лучший дроп</div>
      </div>
      ${!topsUI.loaded && topsUI.busy ? `<div class="rating-loading"><div class="rating-spin"></div><span>Запрашиваем игроков у релеев Nostr…</span></div>` : ''}
      ${rows.map((r, i) => {
        const val = valOf(r);
        const medal = r.place === 1 ? 'gold' : r.place === 2 ? 'silver' : r.place === 3 ? 'bronze' : '';
        const cls = [r.me ? 'me' : '', r.friend ? 'friend' : '', medal, r.fair ? '' : 'special ' + (r.admin ? 'admin' : 'test')].filter(Boolean).join(' ');
        const sub = `${r.id ? 'ID ' + escRating(r.id) + ' · ' : ''}ур. ${r.lvl}${r.at ? ' · ' + ratingTime(r.at) : ''}`;
        const rTier = primeTierOfPf(r.pf || {});
        return `<div class="tops-row ${cls} ${rTier ? 'has-prime' + (rTier >= 2 ? ' elite' : '') : ''} has-prof" data-prof-id="${escRating(r.id)}" title="Открыть профиль">
          <div class="tr-rank">${r.place || '—'}</div>
          <div class="tr-player">
            ${pfRowAvaHtml({ id: r.id, pf: r.pf || {} }, r.n, !!r.me, 'tr-av')}
            <div class="tr-nm"><span class="${primeNameCls(rTier)}">${escRating(r.n)}</span>${primeBadgeHtml(rTier)}${r.me ? ' <span class="me-tag">это ты</span>' : ''}${r.friend ? ' <span class="rt-friend-tag">друг</span>' : ''}${r.admin ? ' <span class="rt-special-tag admin" title="Служебный аккаунт — вне рейтинга">админ</span>' : r.test ? ' <span class="rt-special-tag test" title="Тестовый аккаунт — вне рейтинга">тест</span>' : ''}</div>
            <div class="tr-lvl">${sub}</div>
          </div>
          <div class="tr-val">${unitOf(kind)(val)}</div>
          <div class="tr-best">${escRating(r.best || '—')}</div>
        </div>`;
      }).join('')}
    </div>

    <div class="tops-note">
      ${realN <= 1
        ? `<b>В таблице пока только ты.</b> Пусть друг откроет «Рейтинг» (или «Топы») — его результат подписывается и уходит в релеи Nostr, после этого он появится здесь.`
        : `<b>Реальных игроков: ${realN}.</b> Это результаты из общего рейтинга Nostr (обновляются автоматически). В таблице только реальные игроки.`}${rows.some(r => !r.fair) ? ' Служебные аккаунты (админ и тестовые) помечены и не занимают места в рейтинге.' : ''}
    </div>
  `;

  box.querySelectorAll('#tops-tabs button').forEach(b => b.onclick = () => {
    topsUI.tab = b.dataset.tt; renderTops();
  });
  box.querySelectorAll('.tops-row[data-prof-id]').forEach(r => r.onclick = ev => {
    if (ev.target.closest('button')) return;
    const entry = (topsUI.entries || []).find(x => x && x.id === r.dataset.profId) || null;
    openPlayerProfile(r.dataset.profId, entry);
  });
  const btnR = box.querySelector('#tops-refresh');
  if (btnR) btnR.onclick = () => loadTopsOnline(true);
  const btnP = box.querySelector('#tops-publish');
  if (btnP) btnP.onclick = async () => {
    if (topsUI.busy || !O) return;
    topsUI.busy = true; renderTops();
    try {
      await O.publishSnapshot(true);
      toast('Результат опубликован', 'Обновляю таблицу…', 'good');
    } catch (e) { toast('Не удалось опубликовать', 'Проверь интернет', 'bad'); }
    topsUI.busy = false;
    await loadTopsOnline(true);
  };
}

function avatarHue(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

/* =========================================================
   ДОСТИЖЕНИЯ
   ========================================================= */
const achUI = { cat: 'all', hideDone: false };

function renderAch() {
  const box = document.querySelector('#p-ach');
  const A = ACH();
  if (!A) { box.innerHTML = '<div class="empty-state">Не загружено</div>'; return; }
  A.sync(true);
  const cats = A.catProgress();
  const done = A.doneCount();

  let items = A.list(achUI.cat === 'all' ? null : achUI.cat);
  if (achUI.hideDone) items = items.filter(a => !a.done);
  // внутри категории — сначала невыполненные, порядок остаётся как в списке
  items.sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1));

  box.innerHTML = `
    <div class="ach-hero">
      <div class="ach-ring" style="--p:${(done / A.total) * 100}">
        <div class="ach-ring-in">
          <b>${done}</b>
          <span>из ${A.total}</span>
        </div>
      </div>
      <div class="ach-hero-info">
        <div class="ach-hero-t">Прогресс достижений</div>
        <div class="ach-hero-s">Выполнено ${done} из ${A.total} · ${((done / A.total) * 100).toFixed(1)}%</div>
        <div class="ach-bar"><i style="width:${(done / A.total) * 100}%"></i></div>
        <div class="ach-cats">
          ${[['all', 'Все', '🏆', { done, total: A.total }]].concat(
            A_ACH_CATS.map(([k, n, ic]) => [k, n, ic, cats[k] || { done: 0, total: 0 }])
          ).map(([k, n, ic, pr]) => `
            <button class="ach-cat ${achUI.cat === k ? 'on' : ''}" data-ac="${k}">
              <span class="ic">${ICO(ic)}</span>
              <span class="nm">${n}</span>
              <span class="pr">${pr.done}/${pr.total}</span>
            </button>`).join('')}
        </div>
      </div>
    </div>

    <div class="ach-tools">
      <div class="ach-count">${items.length} ${plural(items.length, 'достижение', 'достижения', 'достижений')}</div>
      <label class="ach-chk">
        <input type="checkbox" id="ach-hide" ${achUI.hideDone ? 'checked' : ''}>
        <span>Скрыть выполненные</span>
      </label>
    </div>

    <div class="ach-grid">
      ${items.map(a => {
        const secret = a.secret && !a.done;
        return `<div class="ach-card ${a.done ? 'done' : ''} ${secret ? 'secret' : ''}">
          <div class="ach-ic">${secret ? ISVG('question') : ICO(a.icon)}</div>
          <div class="ach-body">
            <div class="ach-nm">${secret ? 'Секретное достижение' : a.name}</div>
            <div class="ach-ds">${secret ? 'Скрыто до выполнения' : a.desc}</div>
            <div class="ach-prog"><i style="width:${secret ? 0 : a.pct}%"></i></div>
          </div>
          <div class="ach-val">
            ${a.done ? `<span class="ach-ok">${ISVG('check')}</span>` : secret ? '???' : `${fmt(a.raw)}/${fmt(a.target)}`}
          </div>
        </div>`;
      }).join('') || '<div class="empty-state">Тут пусто</div>'}
    </div>
  `;

  box.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => {
    achUI.cat = b.dataset.ac;
    renderAch();
  });
  const hide = document.querySelector('#ach-hide');
  if (hide) hide.onchange = () => { achUI.hideDone = hide.checked; renderAch(); };
}

const A_ACH_CATS = (window.GameAch && window.GameAch.cats) || [];

/* =========================================================
   МЕДАЛИ
   ========================================================= */
const medalUI = { tab: 'service' };

/* короткие подписи для покупных медалей-монет */
const MEDAL_SHORT = {
  'b-bronze': 'Бр', 'b-silver': 'Ср', 'b-gold': 'Зл', 'b-plat': 'Пл',
  'b-obsidian': 'Об', 'b-diamond': 'Ал',
};
/* эмодзи-квадраты выглядят убого — такие медали рисуем монетой с буквами */
const BAD_EMOJI = new Set(['🟫', '⬜', '🟡', '⬛', '💠', '🟩', '🟦', '🟥', '🟪', '🔲', '🔳']);

/* единый вид медали: настоящие CS2-медали — картинкой, «плоские» эмодзи — рисунком */
function medalGlyph(m, cls) {
  if (!m) return '';
  if (m.img) {
    return `<i class="md-img ${cls || ''}" style="--c:${m.color || '#8a94a8'}"><img src="${m.img}" alt="" decoding="async"></i>`;
  }
  if (m.kind === 'buy' && BAD_EMOJI.has(m.icon)) {
    const s = MEDAL_SHORT[m.id] || m.name.slice(0, 2);
    return `<i class="md-dot ${cls || ''}" style="--c:${m.color || '#8a94a8'}">${s}</i>`;
  }
  return `<span class="md-em ${cls || ''} ${m.kind === 'ny' ? 'ny-md' : ''}">${ICO(m.icon || '🏅')}</span>`;
}

const MEDAL_TABS = [
  ['service', 'Служебные'],
  ['op', 'Операции'],
  ['pickem', 'Мейджоры'],
  ['veteran', 'Ветеранские'],
  ['ny', 'Новогодние'],
  ['prime', 'Prime'],
  ['ach', 'За достижения'],
  ['buy', 'Магазин'],
];

function renderMedals() {
  const box = document.querySelector('#p-medals');
  const A = ACH();
  if (!A) { box.innerHTML = '<div class="empty-state">Не загружено</div>'; return; }
  A.sync(true);
  const all = A.medalList();
  const owned = all.filter(m => m.owned);
  const list = all.filter(m => m.kind === medalUI.tab);
  const mSlots = A.medalSlots ? A.medalSlots() : 5;

  const card = m => {
    const price = m.price || 0;
    const ico = medalGlyph(m, 'lg');
    const progress = !m.owned && m.target > 0
      ? `<div class="md-prog"><i style="width:${m.pct}%"></i></div>
         <div class="md-prg-t">${fmt(m.raw)} / ${fmt(m.target)} ${m.metricLabel || ''}</div>`
      : '';
    return `<div class="md-card ${m.owned ? 'owned' : ''}" style="--c:${m.color || '#8a94a8'}">
      <div class="md-shine"></div>
      ${ico}
      <div class="md-nm">${m.name}</div>
      <div class="md-ds">${m.desc || (m.type || '')}</div>
      ${progress}
      <div class="md-foot">
        ${m.owned
          ? `<span class="md-tag got">Получена</span>
             <button class="btn ${G.state.profile.medals.includes(m.id) ? 'primary' : 'ghost'} md-btn" data-wear="${m.id}">
               ${G.state.profile.medals.includes(m.id) ? 'Надета' : 'Надеть'}</button>`
          : m.kind === 'buy'
            ? `<button class="btn ${G.state.money >= price ? 'primary' : 'ghost'} md-btn" data-buy="${m.id}" ${G.state.money < price ? 'disabled' : ''}>${fmtMoney(price)}</button>`
            : m.kind === 'prime'
              ? `<span class="md-tag lock">Только по статусу</span>`
              : `<span class="md-tag lock">${m.can ? 'Открывается' : 'Закрыта'}</span>`}
      </div>
    </div>`;
  };

  box.innerHTML = `
    <div class="md-hero">
      <div class="md-hero-l">
        <div class="md-big">${ISVG('medal')}</div>
        <div>
          <div class="md-hero-t">Медалей собрано: ${owned.length} из ${all.length}</div>
          <div class="md-hero-s">Все настоящие медали CS2: служебные, операции, мейджоры и ветеранские. Надень до ${mSlots} — они видны в профиле${primeTier() ? ' (слоты Prime)' : ''}</div>
        </div>
      </div>
      <div class="md-worn">
        ${Array.from({ length: mSlots }, (_, i) => {
          const id = G.state.profile.medals[i];
          const m = id ? A.medalMap.get(id) : null;
          return `<div class="md-slot ${m ? 'on' : ''}" style="--c:${m ? (m.color || '#8a94a8') : '#2a3240'}">
            ${m ? medalGlyph(m, 'lg') : '<span class="ph">+</span>'}
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="seg md-tabs" id="md-tabs">
      ${MEDAL_TABS.map(([k, label]) => {
        const n = all.filter(m => m.kind === k).length;
        const o = all.filter(m => m.kind === k && m.owned).length;
        return `<button data-mt="${k}" class="${medalUI.tab === k ? 'on' : ''}">${label} <b>${o}/${n}</b></button>`;
      }).join('')}
    </div>

    <div class="md-grid">${list.map(card).join('') || '<div class="empty-state">Пусто</div>'}</div>
  `;

  box.querySelectorAll('#md-tabs button').forEach(b => b.onclick = () => {
    medalUI.tab = b.dataset.mt; renderMedals();
  });
  box.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    if (A.buyMedal(b.dataset.buy)) { renderMedals(); updateHeaderStats(); renderProfile(); }
  });
  box.querySelectorAll('[data-wear]').forEach(b => b.onclick = () => {
    if (A.toggleWearMedal(b.dataset.wear)) { renderMedals(); renderProfile(); }
  });
}

/* =========================================================
   ПРОФИЛЬ
   ========================================================= */
/* плеер фоновой музыки в профиле: свой диск играет на всех страницах */
/* =========================================================
   «ЛЮБИМОЕ» В ПРОФИЛЕ — скин, кейс, агент
   ========================================================= */
function pfFavSkinOptions() {
  /* только скины из инвентаря, сгруппированные: один вариант на предмет+износ */
  const seen = new Map();
  for (const e of invEntries()) {
    if (seen.has(e.it.id)) continue;
    seen.set(e.it.id, e);
  }
  return [...seen.values()].sort((a, b) =>
    priceOfEx(b.it, b.wear, b.st, b.phase) - priceOfEx(a.it, a.wear, a.st, a.phase));
}

function pfFavHtml() {
  const p = G.state.profile;
  const fav = p.fav || {};
  const favSkin = fav.skin ? G.items.get(fav.skin) : null;
  const favCase = fav.case ? G.cases.get(fav.case) : null;
  const favAgent = fav.agent ? G.agentMap.get(fav.agent) : null;
  const favMusic = (p.fav && p.fav.music) ? G.musicMap.get(p.fav.music) : null;
  const skins = pfFavSkinOptions();
  const ownedAgents = Object.keys(G.state.agentsOwned || {}).filter(id => G.state.agentsOwned[id] > 0 && G.agentMap.get(id));

  const slot = (cls, img, title, sub, empty, attr) => `
    <button class="pf-fav ${img ? 'has' : 'empty'} ${cls}" ${attr}>
      <span class="pf-fav-img">${img ? `<img src="${img}" alt="" decoding="async">` : (cls === 'is-case' ? ISVG('box') : cls === 'is-agent' ? ISVG('agent') : cls === 'is-music' ? ISVG('disc') : ISVG('gun'))}</span>
      <span class="pf-fav-txt">
        <b>${title || empty}</b>
        <i>${sub || ''}</i>
      </span>
      <span class="pf-fav-edit">${img ? 'сменить' : 'выбрать'}</span>
    </button>`;

  const musicName = m => m ? m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '') : '';

  return `<div class="pf-sec-t">Любимое <span class="hint">твоя витрина в профиле</span></div>
  <div class="pf-favs">
    ${slot('is-skin', favSkin ? itemImg(favSkin) : '', favSkin ? `${favSkin.w}${favSkin.s ? ' | ' + favSkin.s : ''}` : '', favSkin ? 'любимый скин' : '', 'Выбрать любимый скин', 'data-fav="skin"')}
    ${slot('is-case', favCase ? `assets/img/${favCase.img}` : '', favCase ? favCase.nru : '', favCase ? `${fmt(favCase.price)} ₽ · кейс` : '', 'Выбрать любимый кейс', 'data-fav="case"')}
    ${slot('is-agent', favAgent ? `assets/img/${favAgent.img}` : '', favAgent ? favAgent.n.split(' | ')[0] : '', favAgent ? (favAgent.n.split(' | ')[1] || '') : '', 'Выбрать любимого агента', 'data-fav="agent"')}
    ${slot('is-music', favMusic ? `assets/img/${favMusic.img}` : '', musicName(favMusic), favMusic ? (favMusic.st ? 'StatTrak™ · пластинка' : 'музыкальный набор') : '', 'Выбрать любимую музыку', 'data-fav="music"')}
  </div>
  <div class="pf-fav-hint">
    ${skins.length ? '' : 'Скины появятся после первого открытия кейса. '}
    ${ownedAgents.length ? '' : 'Агентов пока нет — загляни в раздел «Агенты». '}
    ${G.state.settings.bg ? '' : 'Пластинку можно включить на фон — выбери её здесь или в разделе «Музыка».'}
  </div>`;
}

/* модалка выбора любимого */
function openFavPicker(kind) {
  const box = document.querySelector('#fav-modal');
  if (!box) return;
  const p = G.state.profile;
  p.fav = p.fav || { skin: '', case: '', agent: '' };
  const cur = p.fav[kind] || '';

  const tile = (id, img, name, sub, extra) => `
    <button class="fav-tile ${cur === id ? 'on' : ''}" data-favpick="${id}">
      <span class="fav-tile-img"><img src="${img}" alt="" decoding="async"></span>
      <span class="fav-tile-nm">${name}</span>
      <span class="fav-tile-sub">${sub || ''}</span>
      ${extra || ''}
    </button>`;

  let title = '', search = '', body = '';
  if (kind === 'skin') {
    title = 'Любимый скин';
    search = 'Поиск по инвентарю…';
    const list = pfFavSkinOptions();
    body = list.length
      ? `<div class="fav-grid">${list.map(e => tile(
          e.it.id, itemImg(e.it),
          `${e.it.w}${e.it.s ? ' | ' + e.it.s : ''}`,
          `${wearOf(e.wear).short} · ${fmtMoney(priceOfEx(e.it, e.wear, e.st, e.phase))}`
        )).join('')}</div>`
      : `<div class="empty-state" style="padding:34px">Инвентарь пуст — открой пару кейсов</div>`;
  } else if (kind === 'case') {
    title = 'Любимый кейс';
    search = 'Поиск по кейсам…';
    body = `<div class="fav-grid fav-grid-wide">${G.caseList.slice().sort((a, b) => b.price - a.price).map(c => tile(
      c.id, `assets/img/${c.img}`, c.nru.replace(/^Кейс /, ''), `${fmtMoney(c.price)}`
    )).join('')}</div>`;
  } else if (kind === 'agent') {
    title = 'Любимый агент';
    search = 'Поиск по коллекции…';
    const ids = Object.keys(G.state.agentsOwned || {}).filter(id => G.state.agentsOwned[id] > 0 && G.agentMap.get(id));
    const list = ids.map(id => G.agentMap.get(id));
    body = list.length
      ? `<div class="fav-grid">${list.map(a => tile(
          a.id, `assets/img/${a.img}`, a.n.split(' | ')[0], (a.n.split(' | ')[1] || a.rar)
        )).join('')}</div>`
      : `<div class="empty-state" style="padding:34px">Агентов нет — купи в разделе «Агенты»</div>`;
  } else {
    /* музыка */
    title = 'Любимая музыка';
    search = 'Поиск среди твоих наборов…';
    const ids = Object.keys(G.state.musicOwned || {}).filter(id => G.state.musicOwned[id] > 0 && G.musicMap.get(id));
    if (isNY() && G.musicMap.get(NY_MUSIC_ID) && !ids.includes(NY_MUSIC_ID)) ids.push(NY_MUSIC_ID);
    G.music.forEach(m => { if (m && m.prime && primeTier() >= (Number(m.prime) || 1) && !ids.includes(m.id)) ids.push(m.id); });
    const list = ids.map(id => G.musicMap.get(id));
    body = list.length
      ? `<div class="fav-grid">${list.map(m => tile(
          m.id, `assets/img/${m.img}`,
          m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, ''),
          m.prime ? (m.prime >= 2 ? 'Prime Elite' : 'Prime') : m.id === NY_MUSIC_ID && isNY() ? 'бесплатно в сезон' : m.st ? 'StatTrak™' : 'набор'
        )).join('')}</div>`
      : `<div class="empty-state" style="padding:34px">Музыкальных наборов нет — загляни в раздел «Музыка»</div>`;
  }

  box.innerHTML = `
    <div class="pm-head">
      <div class="pm-case" style="gap:10px">
        <div><h2>${title}</h2><p class="muted" style="margin:4px 0 0;font-size:11px">Нажми на предмет, чтобы поставить</p></div>
      </div>
      <button class="icon-btn" data-close="ov-fav">✕</button>
    </div>
    <div class="pm-body">
      <div class="search" style="margin-bottom:14px">
        <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
        <input id="fav-q" placeholder="${search}">
      </div>
      <div id="fav-list">${body}</div>
    </div>
    <div class="pm-foot">
      <div class="pm-odds"><span class="muted">Можно снять выбор — «Любимое» необязательно</span></div>
      <div class="pm-btns">
        <button class="btn ghost" id="fav-clear">Убрать</button>
        <button class="btn ghost" data-close="ov-fav">Готово</button>
      </div>
    </div>`;
  openOverlay('ov-fav');

  const bindTiles = () => {
    box.querySelectorAll('[data-favpick]').forEach(t => t.onclick = () => {
      p.fav[kind] = t.dataset.favpick;
      /* любимую музыку сразу ставим на фон — как «любимую пластинку» */
      if (kind === 'music') {
        try { window.GameCore.Ambient.setBg(t.dataset.favpick); } catch (e) {}
        try { window.GamePages.musicBarSync(); } catch (e) {}
      }
      saveGame();
      Audio2.click();
      closeOverlay('ov-fav');
      renderProfilePage();
      toast('Любимое обновлено', title, 'good');
    });
  };
  bindTiles();

  const q = box.querySelector('#fav-q');
  if (q) q.oninput = () => {
    const v = q.value.trim().toLowerCase();
    box.querySelectorAll('.fav-tile').forEach(t => {
      const hay = (t.querySelector('.fav-tile-nm').textContent + ' ' + t.querySelector('.fav-tile-sub').textContent).toLowerCase();
      t.style.display = !v || hay.includes(v) ? '' : 'none';
    });
  };
  box.querySelector('#fav-clear').onclick = () => {
    p.fav[kind] = '';
    if (kind === 'music') {
      try { window.GameCore.Ambient.setBg(''); } catch (e) {}
      try { window.GamePages.musicBarSync(); } catch (e) {}
    }
    saveGame();
    closeOverlay('ov-fav');
    renderProfilePage();
    toast('Любимое очищено', '', 'good');
  };
}

function pfMusicHtml() {
  const s = G.state.settings;
  const owned = [];
  for (const id in (G.state.musicOwned || {})) {
    if (G.state.musicOwned[id] > 0) {
      const m = G.musicMap.get(id);
      if (m) owned.push(m);
    }
  }
  /* новогодний набор бесплатен в сезон — показываем его в списке даже без покупки */
  const nyKit = isNY() ? G.musicMap.get(NY_MUSIC_ID) : null;
  const nyOwned = !!nyKit && owned.some(m => m.id === NY_MUSIC_ID);
  if (nyKit && !nyOwned) owned.unshift(nyKit);
  /* эксклюзивный Prime-набор доступен по статусу */
  G.music.forEach(m => {
    if (m && m.prime && primeTier() >= (Number(m.prime) || 1) && !owned.some(x => x.id === m.id)) owned.unshift(m);
  });
  const hasBg = owned.some(m => m.id === s.bg);
  const cur = s.bg && hasBg ? G.musicMap.get(s.bg) : null;
  const vol = s.ambientVol != null ? s.ambientVol : 30;

  const card = m => {
    const on = s.bg === m.id;
    const nm = m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '');
    const nyFree = m.id === NY_MUSIC_ID && isNY() && !(G.state.musicOwned[m.id] > 0);
    const primeFree = !!m.prime;
    return `<button class="pfm-card ${on ? 'on' : ''} ${nyFree ? 'ny-free-card' : ''} ${primeFree ? 'prime-free-card' : ''}" data-pfm="${m.id}" title="${nm}">
      <span class="pfm-img"><img src="assets/img/${m.img}" alt="" decoding="async"></span>
      <span class="pfm-nm">${nm}</span>
      <span class="pfm-st">${primeFree ? (m.prime >= 2 ? 'Prime Elite' : 'Prime') : nyFree ? 'Бесплатно в Новый год' : m.st ? 'StatTrak™' : 'Набор'}</span>
      ${on ? `<span class="pfm-live">${ISVG('music')} играет</span>` : ''}
    </button>`;
  };

  return `<div class="pf-sec-t">Музыка профиля <span class="hint">
      ${owned.length ? `${owned.length} наборов · выбери диск, он зазвучит везде${isNY() ? ' · новогодний набор бесплатно' : ''}` : 'сначала купи музыкальный набор'}
    </span></div>
    <div class="pf-music">
      <div class="pfm-now">
        <div class="pfm-disc ${cur ? 'on' : ''}">
          ${cur ? `<img src="assets/img/${cur.img}" alt="" decoding="async">` : ISVG('disc')}
        </div>
        <div class="pfm-info">
          <div class="pfm-t">${cur ? cur.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '') : 'Тихий фон'}</div>
          <div class="pfm-s">${cur ? 'Играет на всех страницах · тихо, под игру' : 'Фоновая музыка не выбрана'}</div>
          <div class="pfm-vrow">
            <span>Громкость</span>
            <input type="range" id="pf-mvol" min="0" max="100" value="${vol}">
            <b id="pf-mvolv">${vol}%</b>
          </div>
        </div>
        <button class="btn ${cur ? 'ghost' : 'primary'} small pfm-off" id="pf-moff" ${cur ? '' : 'disabled'}>
          ${cur ? 'Выключить' : 'Не выбран'}
        </button>
      </div>
      ${owned.length
        ? `<div class="pfm-grid">${owned.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).map(card).join('')}</div>`
        : `<div class="pfm-empty">${ISVG('music')} Музыкальных наборов пока нет — загляни в раздел «Музыка»</div>`}
    </div>`;
}

function renderProfilePage() {
  const box = document.querySelector('#p-profile');
  const A = ACH();
  if (!A) { box.innerHTML = '<div class="empty-state">Не загружено</div>'; return; }
  const s = G.state;
  const p = s.profile;
  const customAv = A.customAv();
  const curAva = A.avaOf(p.av);
  /* если надет аватар агента, которого больше нет в коллекции — откатываем на «свой» */
  const avActive = (!customAv && A.avaOwned && !A.avaOwned(curAva)) ? false : true;
  const av = customAv ? { bg: '#0d1117', icon: `<img src="${customAv}" alt="">` }
    : avActive ? curAva
    : { bg: 'linear-gradient(140deg,#2a3342,#141a23)', icon: ISVG('agent') };
  const wall = A.wallOf(p.wall);
  const frame = A.frameOf(p.frame);
  const done = A.doneCount();
  const wornMeds = p.medals.map(id => A.medalMap.get(id)).filter(Boolean);
  const wornRank = A.rankOf(p.title);
  const ranks = A.rankList();
  const tier = primeTier();
  const sinceTxt = primeSinceText(s.prime && s.prime.since);
  const primeInfo = primePlayersInfo(tier);
  const nextPrimeTier = tier < 2 ? tier + 1 : 0;
  const nextPrimeCost = nextPrimeTier ? primeCostFor(nextPrimeTier) : 0;

  const wallCard = w => {
    const own = A.wallOwned ? A.wallOwned(w) : p.wallsOwned.includes(w.id);
    return `<div class="pf-wall ${p.wall === w.id ? 'on' : ''} ${own ? '' : 'locked'} ${w.ny ? 'ny-cosmetic' : ''} ${w.prime ? 'prime-cosmetic' : ''}" data-wall="${w.id}">
      <div class="pf-wall-bg" style="background:${A.wallCss(w)}"></div>
      <div class="pf-wall-nm">${w.name}</div>
      ${own
        ? (p.wall === w.id ? '<div class="pf-wall-tag">Выбрано</div>' : '')
        : w.prime
          ? `<div class="pf-wall-tag prime-lock">${w.prime >= 2 ? 'PRIME ELITE' : 'PRIME'}</div>`
          : w.ny
            ? '<div class="pf-wall-tag ny-lock">В Новый год</div>'
            : `<button class="pf-wall-buy" data-bwall="${w.id}" ${s.money < w.price ? 'disabled' : ''}>${fmtMoney(w.price)}</button>`}
    </div>`;
  };
  const frameCard = f => {
    const own = A.frameOwned ? A.frameOwned(f) : p.framesOwned.includes(f.id);
    return `<div class="pf-frame ${p.frame === f.id ? 'on' : ''} ${own ? '' : 'locked'} ${f.ny ? 'ny-cosmetic' : ''} ${f.prime ? 'prime-cosmetic' : ''}" data-frame="${f.id}">
      <div class="pf-frame-ring" style="box-shadow:${f.css || '0 0 0 2px #2a3240'}">${ISVG('target')}</div>
      <div class="pf-frame-nm">${f.name}</div>
      ${own
        ? (p.frame === f.id ? '<div class="pf-wall-tag">Выбрано</div>' : '')
        : f.prime
          ? `<div class="pf-wall-tag prime-lock">${f.prime >= 2 ? 'PRIME ELITE' : 'PRIME'}</div>`
          : f.ny
            ? '<div class="pf-wall-tag ny-lock">В Новый год</div>'
            : `<button class="pf-wall-buy" data-bframe="${f.id}" ${s.money < f.price ? 'disabled' : ''}>${fmtMoney(f.price)}</button>`}
    </div>`;
  };
  const wallsOwnedN = A_WALLS.filter(w => A.wallOwned ? A.wallOwned(w) : p.wallsOwned.includes(w.id)).length;
  const framesOwnedN = A_FRAMES.filter(f => A.frameOwned ? A.frameOwned(f) : p.framesOwned.includes(f.id)).length;
  const medalMax = A.medalSlots ? A.medalSlots() : 5;
  const tierName = tier >= 2 ? 'PRIME ELITE' : 'PRIME';
  const primePerks = [
    'Бейдж и золотая подсветка ника в профиле, рейтинге и топах',
    'Эксклюзивные рамки аватара и свои обои профиля (у Prime Elite — больше всего)',
    'Статусная медаль, личная строка-статус и музыкальный набор Prime',
    tier >= 2
      ? '+2 слота медалей (7 вместо 5), +10% XP, +2 бонусных спина колеса в неделю'
      : '+1 слот медалей (6 вместо 5), +5% XP, +1 бонусный спин колеса в неделю',
    tier >= 2
      ? 'Ежедневно +3 задания (11 вместо 8, не считая сезонных), +20% к наградам и бонусу за все задания'
      : 'Ежедневно +1 задание (9 вместо 8, не считая сезонных), +10% к наградам и бонусу за все задания',
    tier >= 2
      ? 'Апгрейд: +1,5 п.п. к шансу успеха; ежедневный кейс «Сны и кошмары» со 100% шансом'
      : 'Апгрейд: +0,5 п.п. к шансу успеха; ежедневный кейс «Сны и кошмары» со 100% шансом',
    tier >= 2
      ? 'Магазин: постоянная скидка 5% на кейсы, ключи, контейнеры, агентов, музыку, наклейки и коллекционное'
      : 'Магазин: постоянная скидка 3% на кейсы, ключи, контейнеры, агентов, музыку, наклейки и коллекционное',
  ];
  const primeCard = tier
    ? `<div class="pf-prime-card on ${tier >= 2 ? 'elite' : ''}">
        <div class="pf-prime-head">
          <div>
            <div class="pf-prime-title">${tier >= 2 ? 'PRIME ELITE' : 'PRIME'}</div>
            <div class="pf-prime-sub">Статус активен навсегда${sinceTxt ? ' · ' + sinceTxt : ''}${primeInfo.place ? ` · #${primeInfo.place} из ${primeInfo.total} среди Prime-игроков` : ''}</div>
          </div>
          ${tier < 2 ? `<button class="btn primary small" data-buy-prime="2" ${s.money < nextPrimeCost ? 'disabled' : ''}>Получить PRIME ELITE · ${fmtMoney(nextPrimeCost)}</button>` : ''}
        </div>
        <div class="pf-status-edit">
          <input class="pf-status-input" id="pf-status" maxlength="24" placeholder="Личная строка-статус (до 24 символов)" value="${escRating(p.status || '')}">
          <button class="btn ghost small" id="pf-status-save">Сохранить</button>
        </div>
        <ul class="pf-prime-benefits">${primePerks.map(x => `<li>${x}</li>`).join('')}</ul>
        ${tier < 2 ? `<div class="pf-prime-note">Доплата до Prime Elite: ${fmtMoney(nextPrimeCost)} (всего ${fmtMoney(PRIME_PRICE[2])}). Статус сохраняется навсегда.</div>` : ''}
      </div>`
    : `<div class="pf-prime-card">
        <div class="pf-prime-head">
          <div>
            <div class="pf-prime-title">Prime / Prime Elite ${primeBadgeHtml(1)}${primeBadgeHtml(2)}</div>
            <div class="pf-prime-sub">Разовая покупка навсегда · статус, косметика и бонусы: задания, апгрейд, ежедневный кейс и скидка в магазине. Рейтинг считается по общим правилам</div>
          </div>
          <div class="pf-prime-buyrow">
            <button class="btn primary small" data-buy-prime="1" ${s.money < PRIME_PRICE[1] ? 'disabled' : ''}>PRIME · ${fmtMoney(PRIME_PRICE[1])}</button>
            <button class="btn primary small elite-btn" data-buy-prime="2" ${s.money < PRIME_PRICE[2] ? 'disabled' : ''}>PRIME ELITE · ${fmtMoney(PRIME_PRICE[2])}</button>
          </div>
        </div>
        <ul class="pf-prime-benefits">${primePerks.map(x => `<li>${x}</li>`).join('')}
          <li>Prime Elite: анимированный бейдж, 2 рамки Prime Elite и 3 своих обоев + доступ ко всей косметике Prime, медаль «Prime Elite», 7 слотов медалей, +10% XP, +2 бонусных спина в неделю, +3 задания, +20% к наградам, +1,5 п.п. к апгрейду, ежедневный кейс «Сны и кошмары» со 100% шансом и скидка 5% в магазине</li>
        </ul>
      </div>`;

  box.innerHTML = `
    <div class="pf-hero" style="background:${A.wallCss(wall)};background-size:cover;background-position:center">
      <div class="pf-hero-glow"></div>
      <div class="pf-ava-wrap">
        <div class="pf-ava" style="background:${av.bg};box-shadow:${frame.css || '0 12px 30px rgba(0,0,0,.5)'}">${avaIcon(av)}</div>
      </div>
      <div class="pf-hero-info">
        <div class="pf-name-row">
          <input class="pf-name-input ${primeNameCls(tier)}" id="pf-name" maxlength="18" value="${(p.name || 'Игрок').replace(/"/g, '&quot;')}">
          ${primeBadgeHtml(tier)}
        </div>
        ${tier ? `<div class="pf-prime-line"><b>${tierName}</b>${sinceTxt ? ` · ${sinceTxt}` : ' · навсегда'}</div>` : ''}
        ${p.status ? `<div class="pf-status-line">«${escRating(p.status)}»</div>` : ''}
        ${wornRank ? `<div class="pf-rank" style="--c:${wornRank.color}">
          <span class="pf-rank-ic">${rankGlyph(wornRank, 'sm')}</span>
          <b>${wornRank.name}</b>
        </div>` : ''}
        <div class="pf-hero-sub">ID: <b class="pf-id" id="pf-id">${s.playerId}</b>
          <button class="btn ghost small pf-id-copy" id="pf-id-copy" title="Скопировать ID игрока">Копировать</button>
        </div>
        <div class="pf-hero-sub">Уровень ${s.level} · ${A.doneCount()} / ${A.total} достижений · медалей ${Object.keys(s.medals).length}</div>
        <div class="pf-hero-medals">
          ${wornMeds.length ? wornMeds.map(m => `<span class="pf-medal" style="--c:${m.color}" title="${m.name}">${medalGlyph(m)}</span>`).join('')
            : '<span class="pf-medal-empty">Медали не надеты — выбери ниже</span>'}
        </div>
        <div class="pf-hero-actions">
          <button class="btn primary small" data-go="agents">${ISVG('agent')} Выбрать агента</button>
          <button class="btn ghost small" data-pf-av>${ISVG('picture')} Сменить аватар</button>
        </div>
      </div>
      <div class="pf-hero-stats">
        <div><span>Инвентарь</span><b>${fmtMoney(invValue())}</b></div>
        <div><span>Открыто</span><b>${fmt(s.stats.opened)}</b></div>
        <div><span>Заработано</span><b class="gold">${fmtMoney(s.stats.earned)}</b></div>
      </div>
    </div>

    ${primeCard}

    <div class="pf-cols">
      <div class="pf-col">
        ${(() => {
          const all = (A.avaList ? A.avaList() : A_AVA.map(a => ({ ...a, owned: true })));
          const mine = all.filter(a => a.owned);
          const rest = all.filter(a => !a.owned);
          const cell = (a, locked) => `<button class="pf-av ${p.av === a.id ? 'on' : ''} ${locked ? 'locked' : ''}" data-av="${a.id}" style="background:${a.bg}" title="${locked ? 'Сначала получи агента' : (a.agentName || a.id)}">${avaIcon(a)}${locked ? `<span class="pf-av-lock">${ISVG('lock')}</span>` : ''}</button>`;
          return `<div class="pf-sec-t">Аватар <span class="hint">${mine.length} ${plural(mine.length, 'агент', 'агента', 'агентов')} в коллекции</span></div>
          <div class="pf-avas">
            ${mine.length ? mine.map(a => cell(a, false)).join('') : '<div class="pf-av-empty">Агентов пока нет — купи в разделе «Агенты» или выбей из контейнера.</div>'}
            ${customAv ? `<button class="pf-av on pf-av-custom" data-av="a-custom" title="Твоя картинка"><img src="${customAv}" alt=""></button>` : ''}
          </div>
          <input type="file" id="pf-av-file" accept="image/*" hidden>
          <div class="pf-av-row">
            <button class="btn primary small" id="pf-av-pick">
              <svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px;margin-right:5px"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
              ${customAv ? 'Заменить картинку' : 'Загрузить свою'}
            </button>
            ${customAv ? `<button class="btn ghost small" id="pf-av-del">Убрать</button>` : ''}
          </div>
          <div class="pf-av-hint">PNG, JPG или WebP. Картинка обрежется по центру и сожмётся — размер файла любой.</div>
          ${rest.length ? `<details class="pf-av-all">
            <summary>Все агенты CS2 <span class="hint">${rest.length} закрыто</span></summary>
            <div class="pf-avas">${rest.map(a => cell(a, true)).join('')}</div>
            <div class="pf-av-hint">Аватар открывается, когда этот агент появляется у тебя в коллекции.</div>
          </details>` : ''}`;
        })()}
      </div>

      <div class="pf-col">
        <div class="pf-sec-t">Надетые медали <span class="hint">${p.medals.length} / ${medalMax}</span></div>
        <div class="pf-medals-row">
          ${Array.from({ length: medalMax }, (_, i) => {
            const id = p.medals[i];
            const m = id ? A.medalMap.get(id) : null;
            return `<button class="pf-mslot ${m ? 'on' : ''}" style="--c:${m ? (m.color || '#8a94a8') : '#242c38'}" ${m ? `data-unwear="${id}"` : 'disabled'}>
              ${m ? medalGlyph(m, 'lg') : '<span class="ph">+</span>'}
            </button>`;
          }).join('')}
        </div>
        <div class="pf-medals-all">
          ${A.medalList().filter(m => m.owned).map(m => `<button class="pf-mini ${p.medals.includes(m.id) ? 'on' : ''}" style="--c:${m.color || '#8a94a8'}" data-wearm="${m.id}" title="${m.name}">${medalGlyph(m)}</button>`).join('') || '<span class="hint">Сначала получи медали</span>'}
        </div>
      </div>
    </div>

    ${pfFavHtml()}

    <div class="pf-sec-t">Звание <span class="hint">${ranks.filter(r => r.open).length} / ${ranks.length} открыто</span></div>
    <div class="pf-rank-prog">
      <div><span>Уровень</span><b>${s.level}</b></div>
      <div><span>Открыто кейсов и капсул</span><b>${openedTotal(s)}</b></div>
      <div class="pf-rank-prog-hint">Звание даётся за уровень <b>или</b> за количество открытий — что наступит раньше.</div>
    </div>
    <div class="pf-ranks">
      <div class="pf-rank-none ${p.title ? '' : 'on'}" data-rank="">
        <span class="pf-rank-ic">—</span>
        <b>Без звания</b>
        <i>скрыть</i>
      </div>
      ${ranks.map(r => `<div class="pf-rank-card ${r.open ? '' : 'locked'} ${r.worn ? 'on' : ''}" data-rank="${r.id}" style="--c:${r.color}">
        <span class="pf-rank-ic">${r.open ? rankGlyph(r, 'md') : ISVG('lock')}</span>
        <b>${r.name}</b>
        <i>${r.open ? (r.lvl <= s.level ? r.lvlHint : r.opensHint) : `${r.lvl} ур. · ${r.opens} откр.`}</i>
      </div>`).join('')}
    </div>

    <div class="pf-sec-t">Обои профиля <span class="hint">${wallsOwnedN} / ${A_WALLS.length} открыто</span></div>
    <div class="pf-walls">${A_WALLS.map(wallCard).join('')}</div>

    <div class="pf-sec-t">Рамка аватара <span class="hint">${framesOwnedN} / ${A_FRAMES.length} открыто</span></div>
    <div class="pf-frames">${A_FRAMES.map(frameCard).join('')}</div>

    ${pfMusicHtml()}

    <div class="pf-stats-card">
      <div class="pf-sec-t" style="margin:0 0 12px">Статистика</div>
      <div class="pf-stats">
        ${[
          ['Открыто кейсов', fmt(s.stats.opened)],
          ['Успешных апгрейдов', fmt(s.stats.upWins || 0)],
          ['Провалов апгрейда', fmt(s.stats.upLosses || 0)],
          ['Контрактов', fmt(s.stats.contracts)],
          ['Куплено на рынке', fmt(s.stats.bought || 0)],
          ['Продано', fmt(s.stats.sold || 0)],
          ['Наклеек наклеено', fmt(s.stats.stickersApplied || 0)],
          ['Круток колеса', fmt(s.stats.wheelSpins)],
          ['Максимум на счету', fmtMoney(s.stats.maxMoney || 0)],
          ['Лучший дроп', fmtMoney(s.stats.bestDropValue || 0)],
        ].map(([k, v]) => `<div class="pf-stat"><span>${k}</span><b>${v}</b></div>`).join('')}
      </div>
    </div>
  `;

  const nameIn = document.querySelector('#pf-name');
  if (nameIn) {
    nameIn.onchange = () => { A.setName(nameIn.value); onOwnNameChanged(); renderProfile(); renderProfilePage(); };
    nameIn.onblur = () => { A.setName(nameIn.value); onOwnNameChanged(); renderProfile(); };
  }

  /* Prime / Prime Elite: покупка статуса и личная строка-статус */
  box.querySelectorAll('[data-buy-prime]').forEach(b => b.onclick = () => {
    const t = Number(b.dataset.buyPrime) === 2 ? 2 : 1;
    const cur = primeTier();
    if (cur >= t) return;
    const cost = primeCostFor(t);
    const q = t === 2 && cur >= 1
      ? `Доплатить ${fmtMoney(cost)} и получить статус PRIME ELITE?\n\nВсего за статус: ${fmtMoney(PRIME_PRICE[2])}.`
      : `Получить статус ${t === 2 ? 'PRIME ELITE' : 'PRIME'} за ${fmtMoney(cost)}?\n\nПокупка разовая и навсегда.`;
    if (!confirm(`${q}\n\nЭто статус, косметика и бонусы: больше заданий и выше награды, бонус к апгрейду, ежедневный кейс «Сны и кошмары» со 100% шансом и скидка в магазине. Рейтинг считается по общим правилам.\nПродолжить?`)) return;
    if (A.buyPrime(t)) { updateHeaderStats(); updateNavBadges(); renderProfile(); renderProfilePage(); }
  });
  const stIn = box.querySelector('#pf-status');
  const stSave = box.querySelector('#pf-status-save');
  const saveStatus = () => {
    if (!stIn) return;
    const v = A.setStatus(stIn.value);
    stIn.value = v;
    toast('Статус обновлён', v ? `«${v}»` : 'Строка статуса очищена', 'good');
    renderProfile(); renderProfilePage();
  };
  if (stSave) stSave.onclick = saveStatus;
  if (stIn) stIn.onchange = saveStatus;

  /* быстрые кнопки в шапке профиля */
  box.querySelectorAll('[data-pf-av]').forEach(b => b.onclick = () => {
    const f = document.querySelector('#pf-av-file');
    if (f) f.click();
  });
  const pfIdCopy = box.querySelector('#pf-id-copy');
  if (pfIdCopy) pfIdCopy.onclick = () => copyPlayerId();

  /* «Любимое»: скин / кейс / агент */
  box.querySelectorAll('[data-fav]').forEach(b => b.onclick = () => openFavPicker(b.dataset.fav));
  box.querySelectorAll('[data-av]').forEach(b => b.onclick = () => {
    const id = b.dataset.av;
    const a = A.avaMap && A.avaMap.get(id);
    if (a && A.avaOwned && !A.avaOwned(a)) {
      toast('Агент не получен', 'Сначала выбей или купи этого агента', 'bad');
      return;
    }
    if (A.setAva(id) === false) { toast('Недоступно', 'Этого агента нет в коллекции', 'bad'); return; }
    try { A.sync(true); } catch (e) {}
    renderProfile(); renderProfilePage();
  });

  /* своя аватарка */
  const avFile = document.querySelector('#pf-av-file');
  const avPick = document.querySelector('#pf-av-pick');
  const avLoad = document.querySelector('#pf-av-load');
  const openPick = () => avFile && avFile.click();
  if (avPick) avPick.onclick = openPick;
  if (avLoad) avLoad.onclick = openPick;
  if (avFile) avFile.onchange = () => {
    const f = avFile.files && avFile.files[0];
    if (!f) return;
    avFile.value = '';
    if (avPick) avPick.textContent = 'Обрабатываю…';
    A.setCustomAv(f).then(() => {
      Audio2.click();
      toast('Аватар обновлён', 'Твоя картинка сохранена', 'good');
      renderProfile(); renderProfilePage();
    }).catch(err => {
      toast('Не вышло', String(err && err.message || err), 'bad');
      renderProfilePage();
    });
  };
  const avDel = document.querySelector('#pf-av-del');
  if (avDel) avDel.onclick = () => {
    A.clearCustomAv(); renderProfile(); renderProfilePage();
  };
  box.querySelectorAll('[data-wall]:not(.locked)').forEach(b => b.onclick = (e) => {
    if (e.target.closest('[data-bwall]')) return;
    A.setWall(b.dataset.wall); try { A.sync(true); } catch (err) {} renderProfilePage(); renderProfile();
  });
  box.querySelectorAll('[data-rank]').forEach(b => b.onclick = () => {
    const id = b.dataset.rank;
    if (id) {
      if (!A.setRank(id)) { toast('Звание закрыто', 'Выполни условие', 'bad'); return; }
      toast('Звание надето', A.rankOf(id).name, 'gold');
    } else {
      A.clearRank();
    }
    renderProfilePage(); renderProfile();
  });
  box.querySelectorAll('[data-bwall]').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    if (A.buyCosmetic('wall', b.dataset.bwall)) { renderProfilePage(); updateHeaderStats(); }
  });
  box.querySelectorAll('[data-frame]:not(.locked)').forEach(b => b.onclick = (e) => {
    if (e.target.closest('[data-bframe]')) return;
    A.setFrame(b.dataset.frame); try { A.sync(true); } catch (err) {} renderProfilePage(); renderProfile();
  });
  box.querySelectorAll('[data-bframe]').forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    if (A.buyCosmetic('frame', b.dataset.bframe)) { renderProfilePage(); updateHeaderStats(); }
  });
  box.querySelectorAll('[data-wearm]').forEach(b => b.onclick = () => {
    A.toggleWearMedal(b.dataset.wearm); renderProfilePage(); renderProfile();
  });
  box.querySelectorAll('[data-unwear]').forEach(b => b.onclick = () => {
    A.toggleWearMedal(b.dataset.unwear); renderProfilePage(); renderProfile();
  });

  /* музыка профиля */
  box.querySelectorAll('[data-pfm]').forEach(b => b.onclick = () => {
    const id = b.dataset.pfm;
    const on = G.state.settings.bg === id;
    /* если громкость фона случайно на нуле — включаем 30%, иначе кажется, что музыка «не работает» */
    if (!on && !(G.state.settings.ambientVol > 0)) {
      G.state.settings.ambientVol = 30;
      G.state.settings.ambient = true;
    }
    Ambient.setBg(on ? '' : id);
    G.state.settings.nyBgAuto = !on;
    if (isNY()) { if (!on && id === NY_MUSIC_ID) delete G.state.settings.nyBgOff; else G.state.settings.nyBgOff = true; }
    saveGame();
    Audio2.click();
    if (!on && id === NY_MUSIC_ID && isNY()) { G.state.stats.nyMusic = 1; if (window.GameAch) window.GameAch.sync(); }
    toast(on ? 'Фон выключен' : 'Диск звучит', on ? 'Вернулись к тишине' : 'Музыка играет на всех страницах', on ? '' : 'gold');
    renderProfilePage();
  });
  const moff = box.querySelector('#pf-moff');
  if (moff) moff.onclick = () => {
    Ambient.setBg('');
    G.state.settings.nyBgAuto = false;
    if (isNY()) G.state.settings.nyBgOff = true;
    saveGame();
    renderProfilePage();
  };
  const mvol = box.querySelector('#pf-mvol');
  const mvolv = box.querySelector('#pf-mvolv');
  if (mvol) {
    mvol.oninput = () => {
      G.state.settings.ambientVol = +mvol.value;
      if (mvolv) mvolv.textContent = mvol.value + '%';
      G.state.settings.ambient = true;
      Ambient.setVolume();
      if (Ambient.bgId && Ambient.bgId()) Ambient.setBg(Ambient.bgId());
      saveGame();
    };
  }
}

const A_WALLS = (window.GameAch && window.GameAch.walls) || [];
const A_FRAMES = (window.GameAch && window.GameAch.frames) || [];
const A_AVA = (window.GameAch && window.GameAch.avas) || [];

/* =========================================================
   НАСТРОЙКИ
   ========================================================= */
/* масштаб интерфейса: правит zoom на body, правила в extra.css */
function applyUiScale() {
  const v = (G.state && G.state.settings && G.state.settings.uiScale) || '100';
  document.body.dataset.scale = v === '100' ? '' : String(v);
}

/* Полный сброс с двойным подтверждением.
   Чистим ВСЕ сохранения игры (включая v3/v4 и служебные ключи),
   иначе загрузчик подхватывал старый сейв и прогресс «возвращался». */
function confirmHardReset() {
  if (!confirm('Сбросить весь прогресс?\n\nКейсы, инвентарь, деньги и достижения будут удалены.')) return;
  if (!confirm('Точно сбросить? Это нельзя отменить.\n\nПосле сброса игра запустится заново.')) return;
  const fn = window.GameCore && window.GameCore.hardReset;
  if (typeof fn === 'function') fn();
  else {
    try {
      Object.keys(localStorage).forEach(k => {
        if (k.indexOf('cs2tycoon') === 0 || k.indexOf('navg_') === 0 || k.indexOf('cs2_') === 0) localStorage.removeItem(k);
      });
    } catch (e) {}
  }
  try { location.reload(); } catch (e) { location.href = location.href; }
}

/* выбор пластинки на фон — общий для настроек и профиля */
function openBgPicker() {
  const box = document.querySelector('#fav-modal');
  if (!box) return;
  const s = G.state.settings;
  const ids = Object.keys(G.state.musicOwned || {}).filter(id => G.state.musicOwned[id] > 0 && G.musicMap.get(id));
  if (isNY() && G.musicMap.get(NY_MUSIC_ID) && !ids.includes(NY_MUSIC_ID)) ids.unshift(NY_MUSIC_ID);
  G.music.forEach(m => { if (m && m.prime && primeTier() >= (Number(m.prime) || 1) && !ids.includes(m.id)) ids.unshift(m.id); });
  const list = ids.map(id => G.musicMap.get(id));
  const nm = m => m.n.replace(/^StatTrak™ Music Kit \| /, '').replace(/^Music Kit \| /, '');
  const tile = m => `<button class="fav-tile ${s.bg === m.id ? 'on' : ''}" data-bgpick="${m.id}">
      <span class="fav-tile-img"><img src="assets/img/${m.img}" alt="" decoding="async"></span>
      <span class="fav-tile-nm">${nm(m)}</span>
      <span class="fav-tile-sub">${m.prime ? (m.prime >= 2 ? 'Prime Elite' : 'Prime') : m.id === NY_MUSIC_ID && isNY() ? 'бесплатно в сезон' : m.st ? 'StatTrak™' : 'набор'}</span>
    </button>`;

  box.innerHTML = `
    <div class="pm-head">
      <div class="pm-case" style="gap:10px">
        <div><h2>Пластинка на фон</h2><p class="muted" style="margin:4px 0 0;font-size:11px">Нажми на набор — он зазвучит на всех страницах</p></div>
      </div>
      <button class="icon-btn" data-close="ov-fav">✕</button>
    </div>
    <div class="pm-body">
      ${list.length
        ? `<div class="fav-grid">${list.map(tile).join('')}</div>`
        : `<div class="empty-state" style="padding:34px">Музыкальных наборов нет — купи в разделе «Музыка»</div>`}
    </div>
    <div class="pm-foot">
      <div class="pm-odds"><span class="muted">${s.bg ? 'Сейчас играет: ' + (G.musicMap.get(s.bg) ? nm(G.musicMap.get(s.bg)) : '—') : 'Фоновая музыка не выбрана'}</span></div>
      <div class="pm-btns">
        <button class="btn ghost" id="bgp-off">Без музыки</button>
        <button class="btn ghost" data-close="ov-fav">Готово</button>
      </div>
    </div>`;
  openOverlay('ov-fav');

  box.querySelectorAll('[data-bgpick]').forEach(t => t.onclick = () => {
    const id = t.dataset.bgpick;
    s.bg = id;
    s.nyBgAuto = true;
    if (isNY()) { if (id === NY_MUSIC_ID) delete s.nyBgOff; else s.nyBgOff = true; }
    if (id === NY_MUSIC_ID && isNY()) G.state.stats.nyMusic = 1;
    G.state.profile.fav = G.state.profile.fav || {};
    G.state.profile.fav.music = id;
    try { window.GameCore.Ambient.setBg(id); } catch (e) {}
    try { musicBarSync(); } catch (e) {}
    saveGame(); Audio2.click();
    if (id === NY_MUSIC_ID && isNY()) { try { if (window.GameAch) window.GameAch.sync(); } catch (e) {} }
    closeOverlay('ov-fav');
    toast('Пластинка поставлена на фон', nm(G.musicMap.get(id)), 'good');
    if (currentPage === 'settings') renderSettings();
    if (currentPage === 'profile') renderProfilePage();
  });
  box.querySelector('#bgp-off').onclick = () => {
    s.bg = '';
    s.nyBgAuto = false;
    if (isNY()) s.nyBgOff = true;
    try { window.GameCore.Ambient.setBg(''); } catch (e) {}
    try { musicBarSync(); } catch (e) {}
    saveGame();
    closeOverlay('ov-fav');
    toast('Фоновая музыка выключена', '', 'good');
    if (currentPage === 'settings') renderSettings();
    if (currentPage === 'profile') renderProfilePage();
  };
}

function renderSettings() {
  const box = document.querySelector('#p-settings');
  const st = G.state.settings;
  const row = (label, desc, ctrl) => `<div class="set-row"><div><div class="lbl">${label}</div>${desc ? `<div class="dsc">${desc}</div>` : ''}</div>${ctrl}</div>`;
  const tog = (key) => `<div class="toggle ${st[key] ? 'on' : ''}" data-set="${key}"></div>`;

  box.innerHTML = `
    <div class="settings-grid">
      <div class="set-card">
        <h3><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1 17.9A8 8 0 0 1 4 12c0-.6.1-1.2.2-1.8L9 15v1a2 2 0 0 0 2 2v1.9zm6.9-2.5A2 2 0 0 0 16 16h-1v-3a1 1 0 0 0-1-1H8v-2h2a1 1 0 0 0 1-1V7h2a2 2 0 0 0 2-2v-.4A8 8 0 0 1 19 12a8 8 0 0 1-1.1 5.4z"/></svg>Основное</h3>
        ${row('ID игрока', 'Твой номер игрока для общего рейтинга и друзей. Выдаётся один раз и не меняется.', `<div class="set-id"><b id="set-id">${G.state.playerId}</b><button class="btn ghost small" id="set-id-copy">Копировать</button></div>`)}
        ${row('Обучение по игре', 'Короткий тур по разделам игры. Можно запустить в любой момент', `<button class="btn ghost" style="padding:7px 13px;font-size:11.5px" id="set-tour">Запустить</button>`)}
        ${row('Звук', 'Эффекты и клики', tog('sound'))}
        ${row('Анимации', 'Прокрутка при открытии', tog('animations'))}
        ${row('Мгновенное открытие', 'Без анимации, сразу результат', tog('instantOpen'))}
        ${row('Подтверждение покупки', 'Спрашивать перед покупкой', tog('confirmBuy'))}
        ${row('Русские названия', 'Перевод названий предметов на русский', tog('ruNames'))}
        ${row('Масштаб интерфейса', 'Размер элементов', `<div class="seg small" id="set-scale">
          ${[['90', '90%'], ['100', '100%'], ['110', '110%'], ['125', '125%']].map(([v, n]) =>
            `<button data-sc="${v}" class="${(st.uiScale || '100') === v ? 'on' : ''}">${n}</button>`).join('')}
        </div>`)}
      </div>
      <div class="set-card">
        <h3><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3a4 4 0 0 0-2.5-3.7v7.4a4 4 0 0 0 2.5-3.7z"/></svg>Звук</h3>
        ${row('Громкость', '', `<div class="range"><input type="range" min="0" max="100" value="${st.soundVol}" id="set-vol"><div class="val">${st.soundVol}%</div></div>`)}
        ${row('Клик', 'Проверить звук', `<button class="btn ghost" style="padding:7px 13px;font-size:11.5px" id="set-test">Тест</button>`)}
        ${row('Музыка на дисках', 'Настоящие треки вместо синтеза. Выключи, если что-то не так', tog('realMusic'))}
        ${row('Тише музыка', 'Диски играют вполовину громче эффектов', `<div class="range"><input type="range" min="0" max="100" value="${st.musicVol != null ? st.musicVol : 70}" id="set-mvol"><div class="val">${st.musicVol != null ? st.musicVol : 70}%</div></div>`)}
        ${row('Фоновая музыка', 'Тихий эмбиент во время игры (генерируется, файлы не нужны)', tog('ambient'))}
        ${row('Музыка профиля', st.bg && G.musicMap.get(st.bg)
          ? `Диск «${G.musicMap.get(st.bg).n.replace(/^StatTrak™ Music Kit \| /, '')}» играет на всех страницах`
          : 'Выбери диск в профиле — он будет играть везде',
          `<button class="btn ghost" style="padding:7px 13px;font-size:11.5px" id="set-bgpick">${st.bg ? 'Сменить' : 'Выбрать'}</button>`)}
        ${row('Громкость фона', 'Отдельно от эффектов и дисков', `<div class="range"><input type="range" min="0" max="100" value="${st.ambientVol != null ? st.ambientVol : 30}" id="set-ambvol"><div class="val">${st.ambientVol != null ? st.ambientVol : 30}%</div></div>`)}
        ${row('Лицензия', 'Kevin MacLeod (incompetech.com), CC BY 4.0', `<span class="dsc">CC BY</span>`)}
      </div>
      <div class="set-card">
        <h3><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>Прогресс</h3>
        ${row('Уровень', `Опыт: ${fmt(G.state.xp)} / ${fmt(xpNeed(G.state.level))}`, `<b style="font-size:16px;color:var(--acc)">${G.state.level}</b>`)}
        ${row('Баланс', '', `<b style="font-size:14px;color:var(--acc)">${fmtMoney(G.state.money)}</b>`)}
        ${row('Всего открыто', `${G.state.stats.opened} ${plural(G.state.stats.opened, 'кейс', 'кейса', 'кейсов')}`, `<b>${fmt(G.state.stats.opened)}</b>`)}
        ${row('Потрачено', '', `<b style="color:var(--red)">${fmtMoney(G.state.stats.spent)}</b>`)}
        ${row('Заработано', '', `<b style="color:var(--green)">${fmtMoney(G.state.stats.earned)}</b>`)}
        <button class="btn red full" style="margin-top:14px" id="set-reset">Сбросить прогресс</button>
      </div>
      <div class="set-card">
        <h3><svg viewBox="0 0 24 24"><path d="M11 7h2v2h-2zm0 4h2v6h-2zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/></svg>Информация</h3>
        ${row('Версия', 'Сборка 3.7.9 · ' + (adminIsDev() ? 'Dev' : 'Desktop'), `<b>v3.7.9${adminIsDev() ? ' · dev' : ''}</b>`)}
        ${row('База предметов', `${G.caseList.length} ${plural(G.caseList.length, 'кейс', 'кейса', 'кейсов')} · ${G.itemList.length} ${plural(G.itemList.length, 'скин', 'скина', 'скинов')}`, `<b>${G.caseList.length} / ${G.itemList.length}</b>`)}
        ${row('Источник цен', 'Реальный рынок CS2', '<b style="color:var(--green)">онлайн</b>')}
        ${row('Данные', 'Обновлены', `<span class="dsc">${new Date(G.data.generated).toLocaleDateString('ru-RU')}</span>`)}
      </div>
    </div>
  `;

  box.querySelectorAll('[data-set]').forEach(t => t.onclick = () => {
    const k = t.dataset.set;
    st[k] = !st[k];
    t.classList.toggle('on', st[k]);
    saveGame();
    if (k === 'sound') Audio2.click();
    if (k === 'ambient') window.GameCore.Ambient.sync();
    if (k === 'ruNames' && window.GameNames) {
      window.GameNames.applyRuNames();
      const page = currentPage;
      if (PAGE_RENDERERS[page]) PAGE_RENDERERS[page]();
      updateHeaderStats(); updateNavBadges();
    }
  });
  const vol = document.querySelector('#set-vol');
  if (vol) vol.oninput = () => {
    st.soundVol = +vol.value;
    const v = document.querySelector('#set-vol').parentElement.querySelector('.val');
    if (v) v.textContent = st.soundVol + '%';
    MusicPlayer.setVolume && MusicPlayer.setVolume();
    saveGame();
  };
  const mvol = document.querySelector('#set-mvol');
  if (mvol) mvol.oninput = () => {
    st.musicVol = +mvol.value;
    const v = mvol.parentElement.querySelector('.val');
    if (v) v.textContent = st.musicVol + '%';
    MusicPlayer.setVolume && MusicPlayer.setVolume();
    saveGame();
  };
  const ambvol = document.querySelector('#set-ambvol');
  if (ambvol) ambvol.oninput = () => {
    st.ambientVol = +ambvol.value;
    const v = ambvol.parentElement.querySelector('.val');
    if (v) v.textContent = st.ambientVol + '%';
    window.GameCore.Ambient.setVolume();
    saveGame();
  };
  const setTour = document.querySelector('#set-tour');
  if (setTour) setTour.onclick = () => startGameTour();
  const test = document.querySelector('#set-test');
  if (test) test.onclick = () => Audio2.chime();
  const bgpick = document.querySelector('#set-bgpick');
  if (bgpick) bgpick.onclick = () => openBgPicker();
  box.querySelectorAll('#set-scale button').forEach(b => b.onclick = () => {
    st.uiScale = b.dataset.sc;
    applyUiScale();
    saveGame();
    box.querySelectorAll('#set-scale button').forEach(x => x.classList.toggle('on', x === b));
  });
  const setid = document.querySelector('#set-id-copy');
  if (setid) setid.onclick = () => copyPlayerId();
  const reset = document.querySelector('#set-reset');
  if (reset) reset.onclick = () => confirmHardReset();
}

/* =========================================================
   АДМИН-ПАНЕЛЬ
   ========================================================= */
const ADMIN_RARITIES = [
  ['extraordinary', 'Особо редкий'],
  ['covert', 'Тайное'],
  ['classified', 'Засекреченное'],
  ['restricted', 'Запрещённое'],
  ['milspec', 'Армейское'],
];

/* разблокировка админки живёт только в памяти: ушёл со страницы — снова нужен пароль */
let adminUnlocked = false;

/* базовые веса редкостей берём из пула любого кейса */
function adminBaseWeights() {
  const out = {};
  const c = G.caseList[0];
  if (c && c.pool) c.pool.forEach(p => { out[p.r] = p.w; });
  return out;
}
function adminBasePct() {
  const out = {};
  const c = G.caseList[0];
  if (c && c.pool) c.pool.forEach(p => { out[p.r] = Math.round(p.w * 1000) / 10; });
  return out;
}
/* кейс, в пуле которого есть все пять редкостей — по нему показываем эффективные % */
function adminOddsCase() {
  const rs = ADMIN_RARITIES.map(x => x[0]);
  return G.caseList.find(c => c.pool && rs.every(r => c.pool.some(p => p.r === r))) || G.caseList[0];
}
function adminChanceVal(r) {
  const ad = G.state.admin || {};
  if (ad.chances && ad.chances[r] != null && isFinite(Number(ad.chances[r]))) return Number(ad.chances[r]);
  const bp = adminBasePct();
  return bp[r] != null ? bp[r] : 0;
}
function adminEffectiveOdds() {
  const c = adminOddsCase();
  const out = {};
  if (c) (GameMarket.caseOdds(c.id) || []).forEach(o => { out[o.r] = o.pct; });
  return out;
}
function adminFmtW(v) {
  const n = Math.round(Number(v || 0) * 100) / 100;
  return String(n);
}
function adminFmtPct(v) {
  const n = Number(v || 0);
  if (!isFinite(n)) return '0';
  if (n >= 10) return String(Math.round(n * 10) / 10);
  if (n >= 1) return String(Math.round(n * 100) / 100);
  return String(Math.round(n * 1000) / 1000);
}
function adminEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

/* ---------- доступ к админ-панели ----------
   Версия разработчика (window.GAME_DEV): вход по паролю, полная панель —
   плюс коды доступа и инвентари игроков.
   Простая сборка: пароля нет — панель открывается одноразовым кодом
   от разработчика. Разрешение подписано ключом администратора и
   подтверждается ключом игрока в релеях Nostr. Доступ хранится
   в сохранении (admin.granted) до полного сброса. */

function adminIsDev() {
  const O = window.GameOnline;
  return !!(O && O.isDevBuild && O.isDevBuild());
}
const ACCESS_MODE_LABELS = {
  admin: 'Простая админка',
  admin_dev: 'Админка + Dev',
  dev_once: 'Dev на один раз',
  dev_only: 'Только Dev-функции',
};
function adminGrantMode(g) {
  const m = String(g && g.mode || 'admin');
  return ACCESS_MODE_LABELS[m] ? m : 'admin';
}
function adminGrant() {
  const ad = G.state.admin || (G.state.admin = {});
  const g = ad.granted;
  if (!g || typeof g !== 'object') return null;
  const codeOk = /^(?:[A-Z0-9]{4}-[A-Z0-9]{4}|[A-Z0-9]{12})$/.test(String(g.code || ''));
  const modeOk = !!ACCESS_MODE_LABELS[String(g.mode || '')];
  return (codeOk || modeOk) ? g : null;
}
function adminApplyGrant(code, at, mode, once) {
  const ad = G.state.admin || (G.state.admin = {});
  const m = ACCESS_MODE_LABELS[String(mode || '')] ? String(mode) : 'admin';
  ad.granted = { code: String(code || ''), at: Number(at) || Date.now(), mode: m, once: (m === 'dev_once') || !!once };
  saveGame();
}
/* тип текущего доступа: у dev-сборки — полный (админка + Dev) */
function adminAccessMode() {
  if (adminIsDev()) return 'admin_dev';
  const g = adminGrant();
  return g ? adminGrantMode(g) : '';
}
/* доступ к панели: у разработчика — открыт сразу и навсегда (без пароля),
   у игрока — по активированному коду или прямому доступу по ID */
function adminHasAccess() {
  return adminIsDev() ? true : !!adminGrant();
}
/* простая админ-панель (шансы, выдача, деньги, кейсы и т.д.) */
function adminHasAdminPanel() {
  const m = adminAccessMode();
  return m === 'admin' || m === 'admin_dev' || m === 'dev_once';
}
/* Dev-функции (промокоды, игроки/команды, коды, смена ID) */
function adminHasDevFns() {
  const m = adminAccessMode();
  return m === 'admin_dev' || m === 'dev_once' || m === 'dev_only';
}
/* форматирование кода доступа при вводе: xxxx-xxxx */
function grantCodeInputFmt(raw) {
  let s = String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (s.length > 4) s = s.slice(0, 4) + '-' + s.slice(4);
  return s;
}

/* ввод пароля: русская раскладка переводится в латиницу, регистр не важен,
   дефис ставится сам после 4 символов (xxxx-xxxx) */
const ADMIN_LAYOUT_MAP = { 'Й':'Q','Ц':'W','У':'E','К':'R','Е':'T','Н':'Y','Г':'U','Ш':'I','Щ':'O','З':'P','Х':'[','Ъ':']','Ф':'A','Ы':'S','В':'D','А':'F','П':'G','Р':'H','О':'J','Л':'K','Д':'L','Ж':';','Э':"'",'Я':'Z','Ч':'X','С':'C','М':'V','И':'B','Т':'N','Ь':'M','Б':',','Ю':'.' };
function adminNormPass(raw) {
  let s = String(raw == null ? '' : raw).toUpperCase();
  s = s.replace(/[А-ЯЁ]/g, ch => ADMIN_LAYOUT_MAP[ch] || '');
  s = s.replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return s.length > 4 ? s.slice(0, 4) + '-' + s.slice(4) : s;
}

function adminLockHtml() {
  return `<div class="admin-lock">
    <div class="admin-lock-ic">${ISVG('lock')}</div>
    <h2>Панель администратора</h2>
    <p class="muted">Введи пароль, чтобы открыть расширенное меню. Пароль хранится только в сохранении игры.</p>
    <div class="admin-lock-row">
      <input class="admin-input" id="adm-pass" type="password" placeholder="xxxx-xxxx" autocomplete="off" maxlength="9">
      <button class="btn primary" id="adm-pass-go">Войти</button>
    </div>
    <div class="admin-lock-err" id="adm-pass-err"></div>
    <div class="admin-lock-hint">Формат пароля: 4 символа, дефис, 4 символа (A–Z, 0–9). Пароль нигде не показывается. Раскладка и регистр не важны — можно вводить с русской клавиатурой, дефис поставится сам.</div>
  </div>`;
}

function bindAdminLock() {
  const submit = () => {
    const inp = document.querySelector('#adm-pass');
    const err = document.querySelector('#adm-pass-err');
    if (!inp) return;
    const val = adminNormPass(inp.value);
    if (adminHash(val) === G.state.admin.passHash) {
      adminUnlocked = true;
      Audio2.chime();
      renderAdmin();
    } else {
      if (err) err.textContent = 'Неверный пароль. Попробуй ещё раз.';
      inp.classList.add('adm-shake');
      setTimeout(() => inp.classList.remove('adm-shake'), 420);
      inp.select();
    }
  };
  const go = document.querySelector('#adm-pass-go');
  if (go) go.onclick = submit;
  const inp = document.querySelector('#adm-pass');
  if (inp) {
    inp.oninput = () => {
      const v = adminNormPass(inp.value);
      if (inp.value !== v) inp.value = v;
      const errEl = document.querySelector('#adm-pass-err');
      if (errEl) errEl.textContent = '';
    };
    inp.onkeydown = e => { if (e.key === 'Enter') submit(); };
    setTimeout(() => { try { inp.focus(); } catch (e) {} }, 40);
  }
}

function consumeDevOnce() {
  /* Dev на один раз: доступ тратится, когда игрок уходит из открытой панели */
  if (adminIsDev()) return false;
  const g = adminGrant();
  if (!g || adminGrantMode(g) !== 'dev_once') return false;
  if (!g.seen) return false;
  G.state.admin.granted = null;
  saveGame();
  const O = window.GameOnline;
  if (O && O.publishDelegUsed) { try { Promise.resolve(O.publishDelegUsed()).catch(() => {}); } catch (e) {} }
  try { toast('Dev-доступ на один раз использован', 'Нужен новый доступ от разработчика', 'info'); } catch (e) {}
  return true;
}

/* ---------- делегирование Dev-функций для публичной сборки ---------- */
const adminDeleg = { checkedAt: 0, active: false, mode: '', busy: false, online: false };
function adminDevReady() {
  if (adminIsDev()) return true;
  return !!adminDeleg.active;
}
function adminDelegLabel() {
  if (adminIsDev()) return '';
  if (adminDeleg.active) return 'Dev-функции подтверждены' + (adminDeleg.mode === 'dev_once' ? ' · на один раз' : '');
  if (adminDeleg.busy) return 'Dev-функции: проверяю подтверждение…';
  if (adminDeleg.online === false) return 'Dev-функции: нет связи с релеями';
  return 'Dev-функции: ожидают подтверждения разработчика (открой панель разработчика)';
}
function adminDelegPaint() {
  const el = document.querySelector('#adm-deleg-note');
  if (!el) return;
  const txt = adminDelegLabel();
  el.textContent = txt || '';
  el.style.display = txt ? '' : 'none';
  el.classList.toggle('ok', !!adminDeleg.active);
  el.classList.toggle('bad', !adminDeleg.active && !adminDeleg.busy && adminDeleg.online !== false);
}
async function ensureDevDelegation(force) {
  if (adminIsDev() || !adminHasDevFns()) { adminDelegPaint(); return false; }
  const O = window.GameOnline;
  if (!O || !O.findMyDelegation) return false;
  if (!force && (adminDeleg.busy || Date.now() - adminDeleg.checkedAt < 20000)) { adminDelegPaint(); return adminDeleg.active; }
  adminDeleg.busy = true; adminDeleg.checkedAt = Date.now();
  adminDelegPaint();
  let res = null;
  try { res = await O.findMyDelegation(); } catch (e) { res = null; }
  adminDeleg.busy = false;
  adminDeleg.online = !!(res && res.online);
  adminDeleg.active = !!(res && res.active);
  adminDeleg.mode = (res && res.mode) || '';
  if (!adminDeleg.active && adminDeleg.online !== false && O.publishDelegRequest) {
    try { await O.publishDelegRequest(false); } catch (e) {}
  }
  adminDelegPaint();
  return adminDeleg.active;
}

/* ---------- гейт простой сборки: одноразовый код от разработчика ---------- */
const adminCodeState = { autoKey: '', autoBusy: false, manualBusy: false };

function adminCodeLockHtml() {
  return `<div class="admin-lock admin-code-lock">
    <div class="admin-lock-ic">${ISVG('key')}</div>
    <h2>Доступ к админ-панели</h2>
    <p class="muted">Доступ открывается по коду от разработчика или сам, если разработчик выдал доступ твоему ID.</p>
    <div class="admin-lock-row">
      <input class="admin-input adm-code-in" id="adm-code" placeholder="xxxx-xxxx" autocomplete="off" maxlength="9" spellcheck="false">
      <button class="btn primary" id="adm-code-go">Активировать</button>
    </div>
    <div class="admin-lock-err" id="adm-code-err"></div>
    <div class="admin-code-auto" id="adm-code-auto"><i></i><span id="adm-code-status">Проверяю, есть ли разрешение для ID ${G.state.playerId}…</span></div>
    <div class="admin-lock-hint">Код из <b>8 символов</b> в формате <b>xxxx-xxxx</b> (4 символа, дефис, 4 символа; A–Z, 0–9) выдаёт разработчик. Если он разрешил доступ твоему ID — код активируется сам при открытии панели. Нужен интернет.</div>
  </div>`;
}

function adminCodeStatus(text, cls) {
  const el = document.querySelector('#adm-code-status');
  if (el) el.textContent = text;
  const box = document.querySelector('#adm-code-auto');
  if (box) {
    box.classList.remove('ok', 'bad', 'wait');
    if (cls) box.classList.add(cls);
  }
}
function adminCodeFail(msg) {
  const err = document.querySelector('#adm-code-err');
  if (err) err.textContent = msg || '';
  const inp = document.querySelector('#adm-code');
  if (inp) {
    inp.classList.add('adm-shake');
    setTimeout(() => inp.classList.remove('adm-shake'), 420);
    try { inp.select(); } catch (e) {}
  }
}
function adminCodeButtons() {
  const btn = document.querySelector('#adm-code-go');
  const inp = document.querySelector('#adm-code');
  const busy = adminCodeState.manualBusy;
  if (btn) { btn.disabled = busy; btn.textContent = busy ? 'Проверяю…' : 'Активировать'; }
  if (inp) inp.disabled = busy;
}

function bindAdminCodeLock() {
  const O = window.GameOnline;
  const inp = document.querySelector('#adm-code');
  const err = document.querySelector('#adm-code-err');
  const submit = async () => {
    if (!inp || adminCodeState.manualBusy) return;
    const code = (O && O.normGrantCode) ? O.normGrantCode(inp.value) : '';
    if (err) err.textContent = '';
    if (!code) { adminCodeFail('Код доступа должен быть в формате xxxx-xxxx (A–Z, 0–9)'); return; }
    if (!O || !O.redeemCode) { adminCodeFail('Модуль доступа недоступен'); return; }
    adminCodeState.manualBusy = true;
    adminCodeButtons();
    adminCodeStatus('Проверяю код в сети…', 'wait');
    let res;
    try { res = await O.redeemCode(code); } catch (e) { res = { ok: false, msg: String(e && e.message || e) }; }
    adminCodeState.manualBusy = false;
    if (res && res.ok) {
      adminApplyGrant(res.code || code, res.at, res.mode, res.once);
      Audio2.chime();
      toast('Доступ открыт', 'Код ' + (res.code || code) + ' активирован', 'gold');
      renderAdmin();
    } else {
      adminCodeButtons();
      adminCodeFail((res && res.msg) || 'Не удалось активировать код');
      adminCodeStatus('Код не активирован', 'bad');
    }
  };
  const go = document.querySelector('#adm-code-go');
  if (go) go.onclick = submit;
  if (inp) {
    inp.oninput = () => {
      /* формат xxxx-xxxx: 8 символов, дефис ставится сам после 4-го */
      let v = String(inp.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      if (v.length > 4) v = v.slice(0, 4) + '-' + v.slice(4);
      inp.value = v;
      if (err) err.textContent = '';
    };
    inp.onkeydown = e => { if (e.key === 'Enter') submit(); };
  }

  /* авто-активация: ищем разрешение, выданное лично этому ID */
  const myId = G.state.playerId;
  if (adminCodeState.autoKey === myId) return;
  adminCodeState.autoKey = myId;
  adminCodeState.autoBusy = true;
  adminCodeStatus('Проверяю, есть ли разрешение для ID ' + myId + '…', 'wait');
  const done = res => {
    adminCodeState.autoBusy = false;
    if (currentPage !== 'admin') return;
    if (adminCodeState.manualBusy) return;       // игрок уже активирует код вручную
    if (!document.querySelector('#p-admin .admin-code-lock')) return; // панель уже открыта
    if (res && res.ok) {
      adminApplyGrant(res.code, res.at, res.mode, res.once);
      Audio2.chime();
      toast('Доступ открыт', 'Разрешение для ID ' + myId + ' активировано', 'gold');
      renderAdmin();
      return;
    }
    const reason = res && res.reason;
    if (reason === 'used') adminCodeStatus('Разрешение для твоего ID уже использовано. Нужен новый код от разработчика.', 'bad');
    else if (reason === 'offline' || reason === 'no-nostr') adminCodeStatus('Нет сети — разрешение и код проверяются только онлайн.', 'bad');
    else adminCodeStatus('Разрешения для ID ' + myId + ' пока нет. Введи код от разработчика.', '');
  };
  if (!O || !O.fetchMyGrant || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    done({ ok: false, reason: 'offline' });
  } else {
    Promise.resolve().then(() => O.fetchMyGrant()).then(done, () => done({ ok: false, reason: 'offline' }));
  }
}

function adminPasswordCardHtml() {
  return `<div class="set-card">
        <h3><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Пароль админки</h3>
        <p class="muted" style="font-size:11.5px;margin-bottom:10px">Новый пароль: 4 символа, дефис, 4 символа (A–Z, 0–9). Пароль нигде не показывается — запомни его.</p>
        <div class="admin-col">
          <input class="admin-input" id="adm-pass-new" maxlength="9" placeholder="xxxx-xxxx" autocomplete="off">
          <input class="admin-input" id="adm-pass-new2" maxlength="9" placeholder="повтори пароль" autocomplete="off">
          <div class="admin-row">
            <button class="btn primary" id="adm-pass-save">Сменить пароль</button>
          </div>
        </div>
      </div>`;
}

/* ---------- панель разработчика: коды доступа и инвентари игроков ---------- */
const devUI = {
  grants: null, redeems: [], grantsOnline: false, grantsAt: 0, grantsBusy: false,
  players: [], playersLoaded: false, playersOnline: false, playersBusy: false, playersAt: 0,
  playersHidden: 0, playersQ: '',
  openInv: '', invLimit: 60,
  openCtl: '', givePick: {}, cmdBusy: {},
  cmds: null, cmdsOnline: false, cmdsAt: 0, cmdsBusy: false,
  promos: null, promoRedeems: [], promosOnline: false, promosAt: 0, promosBusy: false,
  promoDraft: null,
  accMode: 'admin', accBusy: false,
  delegBusy: false, delegAt: 0,
};

function devFmtTime(ts) {
  const d = new Date(Number(ts) || 0);
  if (!ts || !isFinite(d.getTime())) return '—';
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/* ---------- блокировка игрока администратором ----------
   Команда block приходит с ключа разработчика; состояние хранится в сохранении
   (admin.blocked) и показывается экраном поверх игры. Синхронизация команд
   продолжает работать, поэтому разблокировка применяется сама. */
function isBlocked() {
  const ad = G.state && G.state.admin;
  return !!(ad && ad.blocked && ad.blocked.on);
}
function syncBlockScreen() {
  const blocked = isBlocked();
  let el = document.getElementById('block-screen');
  if (!blocked) {
    if (el) el.classList.add('hidden');
    document.body.classList.remove('is-blocked');
    return;
  }
  if (typeof gameTour !== 'undefined' && gameTour.on) gameTourClose(false);
  if (typeof adminTour !== 'undefined' && adminTour.on) adminTourClose(false);
  const info = (G.state.admin && G.state.admin.blocked) || {};
  if (!el) {
    el = document.createElement('div');
    el.id = 'block-screen';
    el.className = 'block-screen hidden';
    el.innerHTML = `<div class="block-card">
      <div class="block-ic"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 0 1 5.3 2L6 17.3A8 8 0 0 1 12 4zm0 16a8 8 0 0 1-5.3-2L17.7 6.7A8 8 0 0 1 12 20z"/></svg></div>
      <h2>Игра заблокирована</h2>
      <p>Администратор ограничил доступ к игре для твоего ID <b id="block-id"></b>.</p>
      <div class="block-reason" id="block-reason"></div>
      <div class="block-note">Если это ошибка — свяжись с разработчиком и укажи свой ID. Разблокировка применится автоматически, когда администратор её подтвердит.</div>
    </div>`;
    document.body.appendChild(el);
  }
  const idEl = el.querySelector('#block-id');
  if (idEl) idEl.textContent = String(G.state.playerId || '—');
  const rEl = el.querySelector('#block-reason');
  if (rEl) {
    const parts = [];
    if (info.reason) parts.push('Причина: ' + String(info.reason));
    if (info.at) parts.push('Заблокирован: ' + devFmtTime(info.at));
    rEl.textContent = parts.join(' · ');
    rEl.style.display = parts.length ? '' : 'none';
  }
  el.classList.remove('hidden');
  document.body.classList.add('is-blocked');
}

/* описание не-скинового имущества (кейсы, ключи, контейнеры, агенты, музыка, наклейки, коллекционное) */
function devExtraInfo(kind, id) {
  id = String(id || '');
  try {
    if (kind === 'case' || kind === 'key') {
      const c = G.cases.get(id); if (!c) return null;
      if (kind === 'case') return { kind, id, name: c.nru || id, img: c.img, price: c.price || 0 };
      return { kind, id, name: 'Ключ · ' + String(c.nru || id).replace(/^Кейс /, ''), img: c.keyImg || c.img, price: c.keyPrice || 0 };
    }
    if (kind === 'cont') {
      const c = typeof containerById === 'function' ? containerById(id) : null; if (!c) return null;
      return { kind, id, name: c.n || id, img: c.img, price: c.p || 0 };
    }
    if (kind === 'agent') {
      const a = G.agentMap.get(id); if (!a) return null;
      return { kind, id, name: a.n || id, img: a.img, price: a.p || 0 };
    }
    if (kind === 'music') {
      const m = G.musicMap.get(id); if (!m) return null;
      return { kind, id, name: m.n || id, img: m.img, price: m.p || 0 };
    }
    if (kind === 'sticker') {
      const st = G.stickerMap.get(id); if (!st) return null;
      return { kind, id, name: st.n || id, img: st.img, price: st.p || 0 };
    }
    if (kind === 'misc') {
      const it = G.miscMap.get(id); if (!it) return null;
      return { kind, id, name: it.n || id, img: it.img, price: it.p || 0 };
    }
  } catch (e) {}
  return null;
}
function devBoundField(kind) {
  return { case: 'cases', key: 'keys', cont: 'capsules', agent: 'agents', music: 'music', sticker: 'stickers', misc: 'misc' }[kind] || '';
}
function devExtraStock(kind) {
  const s = G.state;
  if (kind === 'case') return s.caseStock || (s.caseStock = {});
  if (kind === 'key') return s.keyStock || (s.keyStock = {});
  if (kind === 'cont') return s.capsuleStock || (s.capsuleStock = {});
  if (kind === 'agent') return s.agentsOwned || (s.agentsOwned = {});
  if (kind === 'music') return s.musicOwned || (s.musicOwned = {});
  if (kind === 'sticker') return s.stickerInv || (s.stickerInv = {});
  if (kind === 'misc') return s.miscInv || (s.miscInv = {});
  return null;
}

/* ---------- команды администратора игрокам (деньги, предметы, шансы, блокировка) ----------
   Команда подписывается ключом разработчика и публикуется в релеи Nostr
   (kind 30080). Клиент игрока проверяет подпись и применяет команды,
   адресованные его ID. Для себя команда применяется сразу. */
function applyAdminCommand(cmd) {
  if (!cmd || !cmd.data) return { skip: true };
  const d = cmd.data;
  if (String(d.to || '') !== G.state.playerId) return { skip: true };
  const op = String(d.op || cmd.op || '');
  const s = G.state;
  if (op === 'money') {
    const amount = Math.round(Number(d.amount) || 0);
    if (d.mode === 'set') {
      const v = Math.max(0, amount);
      setMoney(v);
      setBoundMoney(v);   // установленный админом баланс — ограниченные средства
      return { ok: true, msg: 'Баланс установлен: ' + fmtMoney(v) };
    }
    if (!amount) return { skip: true };
    if (amount > 0) {
      addMoney(amount, true);
      return { ok: true, msg: 'Начислено ' + fmtMoney(amount) };
    }
    setMoney(Math.max(0, s.money + amount));
    return { ok: true, msg: 'Списано ' + fmtMoney(Math.abs(amount)) };
  }
  if (op === 'item') {
    const act = String(d.act || '');
    const kind = String(d.kind || 'skin');
    if (kind !== 'skin') {
      const info = devExtraInfo(kind, d.itemId);
      const stock = devExtraStock(kind);
      if (!info || !stock) return { skip: true };
      const qty = Math.max(1, Math.min(999, Math.round(Number(d.qty) || 1)));
      const bf = devBoundField(kind);
      if (act === 'give') {
        stock[info.id] = (stock[info.id] || 0) + qty;
        if (bf) boundAdd(bf, info.id, qty);
        return { ok: true, msg: 'Выдано: ' + info.name + (qty > 1 ? ' ×' + qty : '') };
      }
      if (act === 'take') {
        const have = Math.round(Number(stock[info.id]) || 0);
        if (!(have > 0)) return { skip: true };
        const take = Math.min(qty, have);
        if (bf) boundTake(bf, info.id, take);
        stock[info.id] = have - take;
        if (stock[info.id] <= 0) delete stock[info.id];
        if (kind === 'case' && s.caseFree && (s.caseFree[info.id] || 0) > (stock[info.id] || 0)) {
          s.caseFree[info.id] = stock[info.id] || 0;
          if (!(s.caseFree[info.id] > 0)) delete s.caseFree[info.id];
        }
        return { ok: true, msg: 'Забрано: ' + info.name + ' ×' + take };
      }
      return { skip: true };
    }
    const it = G.items.get(String(d.itemId || ''));
    if (!it) return { skip: true };
    if (act === 'give') {
      const qty = Math.max(1, Math.min(99, Math.round(Number(d.qty) || 1)));
      for (let i = 0; i < qty; i++) {
        addItem(it.id, d.wear || 'FT', !!d.st, d.phase || null,
          d.pat == null ? null : Number(d.pat), d.flt == null ? null : Number(d.flt), true);
      }
      return { ok: true, msg: 'Выдан предмет: ' + it.w + ' | ' + it.s + (qty > 1 ? ' ×' + qty : '') };
    }
    if (act === 'take') {
      const qty = Math.max(1, Math.min(999, Math.round(Number(d.qty) || 1)));
      const wear = d.wear || null, st = !!d.st, phase = d.phase || null;
      const pat = d.pat == null ? null : Number(d.pat);
      const flt = d.flt == null ? null : Number(d.flt);
      let left = qty, removed = 0;
      try {
        const k0 = invKey(it.id, wear, st, phase, pat, flt);
        if (s.inv[k0] > 0) {
          const take = Math.min(left, s.inv[k0]);
          if (removeItem(k0, take)) { left -= take; removed += take; }
        }
      } catch (e) {}
      if (left > 0) {
        for (const k of Object.keys(s.inv)) {
          if (left <= 0) break;
          if (!(s.inv[k] > 0)) continue;
          let p; try { p = parseKey(k); } catch (e) { continue; }
          if (p.id !== it.id) continue;
          if (wear && p.wear !== wear) continue;
          if (p.st !== st) continue;
          if (phase && p.phase !== phase) continue;
          if (pat != null && p.pat !== pat) continue;
          if (flt != null && (p.flt == null || Math.abs(p.flt - flt) > 1e-6)) continue;
          const take = Math.min(left, s.inv[k]);
          if (removeItem(k, take)) { left -= take; removed += take; }
        }
      }
      if (!removed) return { skip: true };
      return { ok: true, msg: 'Забран предмет: ' + it.w + ' | ' + it.s + ' ×' + removed };
    }
    return { skip: true };
  }
  if (op === 'chances') {
    const ad = s.admin || (s.admin = {});
    if (d.reset) {
      ad.chances = {}; ad.chancesV = 2; ad.luck = 0;
      return { ok: true, msg: 'Шансы сброшены к базовым (Valve)' };
    }
    if (d.chances && typeof d.chances === 'object') {
      const ch = {};
      ADMIN_RARITIES.forEach(([r]) => {
        if (d.chances[r] == null) return;
        const v = Number(d.chances[r]);
        if (isFinite(v)) ch[r] = clamp(Math.round(v * 10) / 10, 0, 100);
      });
      if (Object.keys(ch).length) { ad.chances = ch; ad.chancesV = 2; }
    }
    if (d.luck != null && isFinite(Number(d.luck))) ad.luck = clamp(Math.round(Number(d.luck)), 0, 100);
    return { ok: true, msg: 'Шансы обновлены · удача ' + (ad.luck || 0) + '%' };
  }
  if (op === 'block') {
    if (typeof d.blocked !== 'boolean') return { skip: true };
    const ad = s.admin || (s.admin = {});
    if (d.blocked) {
      ad.blocked = { on: true, at: Date.now(), reason: String(d.reason || '').replace(/[<>]/g, '').slice(0, 160) };
    } else {
      ad.blocked = null;
    }
    try { syncBlockScreen(); } catch (e) {}
    return { ok: true, msg: d.blocked ? 'Игра заблокирована администратором' : 'Игра разблокирована' };
  }
  if (op === 'access') {
    const ad = s.admin || (s.admin = {});
    if (d.revoke) {
      ad.granted = null;
      adminDeleg.active = false; adminDeleg.mode = ''; adminDeleg.checkedAt = 0;
      return { ok: true, msg: 'Доступ администратора отозван' };
    }
    const mode = ACCESS_MODE_LABELS[String(d.mode || '')] ? String(d.mode) : 'admin';
    ad.granted = {
      code: '', at: Date.now(), mode, once: mode === 'dev_once' || !!d.once,
      source: 'id', by: String(d.id || ''),
    };
    adminDeleg.checkedAt = 0;
    if (adminHasDevFns() && !adminIsDev()) { try { setTimeout(() => { ensureDevDelegation(true); }, 50); } catch (e) {} }
    return { ok: true, msg: 'Доступ выдан: ' + ACCESS_MODE_LABELS[mode] };
  }
  if (op === 'prime') {
    const tier = Math.max(0, Math.min(2, Math.round(Number(d.tier) || 0)));
    const cur = primeTier();
    if (tier === cur) {
      return { ok: true, msg: tier ? 'Статус уже активен: ' + (tier === 2 ? 'PRIME ELITE' : 'PRIME') : 'Статус Prime уже снят' };
    }
    if (tier === 1 && cur === 2) return { ok: true, msg: 'У игрока уже PRIME ELITE' };
    const p = s.profile || (s.profile = {});
    const A = window.GameAch || {};
    if (tier === 0) {
      /* снимаем статус и всё, что он открывал: медали, Prime-задания, косметику */
      s.prime = { tier: 0, since: 0 };
      if (s.medals && typeof s.medals === 'object') { delete s.medals['m-prime']; delete s.medals['m-prime-elite']; }
      if (Array.isArray(p.medals)) p.medals = p.medals.filter(id => id !== 'm-prime' && id !== 'm-prime-elite');
      const wallDef = (A.walls || []).find(w => w && w.id === p.wall);
      if (wallDef && wallDef.prime) p.wall = (window.WALL_DATA && window.WALL_DATA[0]) ? window.WALL_DATA[0].id : 'w-cs2-hero';
      const frameDef = (A.frames || []).find(f => f && f.id === p.frame);
      if (frameDef && frameDef.prime) p.frame = 'f-none';
      if (s.primeWheel && typeof s.primeWheel === 'object') { s.primeWheel.week = ''; s.primeWheel.used = 0; }
      if (s.primeOffer && typeof s.primeOffer === 'object') s.primeOffer.never = false;
      try { ensurePrimeTasks(true); } catch (e) {}
      try { if (window.GameAch) window.GameAch.sync(true); } catch (e) {}
      try { const O = window.GameOnline; if (O && O.schedulePublish) O.schedulePublish(true); } catch (e) {}
      return { ok: true, msg: 'Статус Prime снят' };
    }
    /* выдаём статус бесплатно (как покупка, но без списания денег) */
    const first = cur === 0;
    s.prime = { tier, since: first ? Date.now() : ((s.prime && s.prime.since) || Date.now()) };
    if (s.primeOffer && typeof s.primeOffer === 'object') s.primeOffer.never = true;
    try { ensurePrimeTasks(true); } catch (e) {}
    if (!s.medals || typeof s.medals !== 'object') s.medals = {};
    if (tier >= 1) s.medals['m-prime'] = 1;
    if (tier >= 2) s.medals['m-prime-elite'] = 1;
    try { if (window.GameAch) window.GameAch.sync(true); } catch (e) {}
    try { const O = window.GameOnline; if (O && O.schedulePublish) O.schedulePublish(true); } catch (e) {}
    return { ok: true, msg: 'Выдан статус: ' + (tier === 2 ? 'PRIME ELITE' : 'PRIME') };
  }
  if (op === 'id') {
    const nid = String(d.newId || '').replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(nid)) return { skip: true };
    const oldId = String(s.playerId || '');
    if (nid === oldId) return { ok: true, msg: 'ID не изменился: ' + nid };
    s.playerId = nid;
    const O = window.GameOnline;
    if (O) {
      try {
        const c = O.readCache();
        O.writeCache((c.entries || []).filter(e => e && e.id !== oldId), c.at || Date.now());
      } catch (e) {}
    }
    try { adminCmdLastTry = 0; } catch (e) {}
    return { ok: true, msg: 'ID изменён: ' + oldId + ' → ' + nid };
  }
  if (op === 'profile') {
    const p = s.profile || (s.profile = {});
    const clean = (v, n) => String(v == null ? '' : v).replace(/[<>&"']/g, '').trim().slice(0, n);
    if (d.name != null) {
      const v = clean(d.name, 18) || 'Игрок';
      if (window.GameAch && window.GameAch.setName) { try { window.GameAch.setName(v); } catch (e) { p.name = v; } }
      else p.name = v;
    }
    if (d.title != null) p.title = clean(d.title, 30);
    if (d.av != null) p.av = clean(d.av, 60);
    if (d.frame != null) p.frame = clean(d.frame, 30);
    if (d.wall != null) p.wall = clean(d.wall, 40);
    if (Array.isArray(d.medals)) p.medals = d.medals.slice(0, 5).map(x => clean(x, 40)).filter(Boolean);
    try { onOwnNameChanged(); } catch (e) {}
    return { ok: true, msg: 'Профиль обновлён администратором' };
  }
  if (op === 'level') {
    if (d.level != null) s.level = clamp(Math.round(Number(d.level) || 1), 1, 999);
    if (d.xp != null) s.xp = Math.max(0, Math.round(Number(d.xp) || 0));
    return { ok: true, msg: 'Уровень: ' + s.level + ' · XP ' + s.xp };
  }
  if (op === 'stats') {
    const f = d.fields && typeof d.fields === 'object' ? d.fields : {};
    if (!s.stats || typeof s.stats !== 'object') s.stats = {};
    let n = 0;
    for (const k in f) {
      if (!Object.prototype.hasOwnProperty.call(f, k)) continue;
      const v = Number(f[k]);
      if (!isFinite(v) || v < 0) continue;
      s.stats[k] = Math.round(v); n++;
    }
    if (!n) return { skip: true };
    return { ok: true, msg: 'Статы обновлены: ' + n };
  }
  if (op === 'cosmetics') {
    const kind = String(d.kind || 'all');
    const revoke = !!d.revoke;
    const A = ACH();
    const p = s.profile || (s.profile = {});
    let n = 0;
    const doAch = () => {
      const defs = (window.GameAch && window.GameAch.defs) || [];
      if (!s.achievements || typeof s.achievements !== 'object') s.achievements = {};
      if (revoke) { defs.forEach(a => { if (s.achievements[a.id]) { delete s.achievements[a.id]; n++; } }); }
      else defs.forEach(a => { if (!s.achievements[a.id]) { s.achievements[a.id] = Date.now(); n++; } });
    };
    const doMedals = () => {
      if (!s.medals || typeof s.medals !== 'object') s.medals = {};
      if (revoke) { for (const k in s.medals) { if (s.medals[k]) { delete s.medals[k]; n++; } } }
      else if (A && A.medalList) A.medalList().forEach(m => { if (!(s.medals[m.id] > 0)) { s.medals[m.id] = 1; n++; } });
    };
    const doWalls = () => {
      if (!Array.isArray(p.wallsOwned)) p.wallsOwned = [];
      const walls = (A && A.walls) || [];
      if (revoke) {
        const base = (window.WALL_DATA && window.WALL_DATA[0]) ? window.WALL_DATA[0].id : (p.wallsOwned[0] || 'w-cs2-hero');
        p.wallsOwned = [base]; if (!walls.some(w => w.id === base)) p.wallsOwned = [];
        p.wall = base; n++;
      } else walls.forEach(w => { if (w && w.id && !p.wallsOwned.includes(w.id)) { p.wallsOwned.push(w.id); n++; } });
    };
    const doFrames = () => {
      if (!Array.isArray(p.framesOwned)) p.framesOwned = [];
      const frames = (A && A.frames) || [];
      if (revoke) { p.framesOwned = ['f-none']; p.frame = 'f-none'; n++; }
      else frames.forEach(f => { if (f && f.id && !p.framesOwned.includes(f.id)) { p.framesOwned.push(f.id); n++; } });
    };
    if (kind === 'all' || kind === 'achievements') doAch();
    if (kind === 'all' || kind === 'medals') doMedals();
    if (kind === 'all' || kind === 'walls') doWalls();
    if (kind === 'all' || kind === 'frames') doFrames();
    try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
    return { ok: true, msg: (revoke ? 'Косметика снята' : 'Косметика открыта') + (n ? ' · ' + n : '') };
  }
  if (op === 'bound') {
    const action = String(d.action || '');
    if (action === 'clear') {
      s.bound = emptyBound();
      return { ok: true, msg: 'Ограничения админа сняты — предметы снова можно передавать' };
    }
    if (action === 'money') {
      const b = s.bound || (s.bound = emptyBound());
      b.money = Math.max(0, Math.round(s.money || 0));
      return { ok: true, msg: 'Все деньги помечены как выданные админом' };
    }
    if (action === 'all') {
      const b = s.bound || (s.bound = emptyBound());
      b.money = Math.max(0, Math.round(s.money || 0));
      BOUND_FIELDS.forEach(f => {
        const tot = s[BOUND_TOTAL[f]] || {};
        b[f] = {};
        for (const k in tot) { const n = Math.round(Number(tot[k]) || 0); if (n > 0) b[f][k] = n; }
      });
      return { ok: true, msg: 'Все деньги и предметы помечены как выданные админом' };
    }
    return { skip: true };
  }
  if (op === 'trade') {
    if (!s.trades || typeof s.trades !== 'object') s.trades = { applied: {}, banned: false, banReason: '' };
    if (!s.trades.applied || typeof s.trades.applied !== 'object') s.trades.applied = {};
    if (typeof d.banned === 'boolean') { s.trades.banned = d.banned; s.trades.banReason = d.banned ? String(d.reason || 'Запрет администратора').slice(0, 120) : ''; }
    if (d.clearHistory) {
      let n = 0;
      const ap = s.trades.applied;
      for (const k in ap) { if (Object.prototype.hasOwnProperty.call(ap, k)) { delete ap[k]; n++; } }
      return { ok: true, msg: 'История трейдов очищена: ' + n };
    }
    return { ok: true, msg: s.trades.banned ? 'Трейды запрещены: ' + s.trades.banReason : 'Трейды разрешены' };
  }
  if (op === 'reset') {
    const what = String(d.what || '');
    const wipeMap = m => { if (m && typeof m === 'object') for (const k in m) delete m[k]; };
    if (what === 'inventory' || what === 'all') {
      wipeMap(s.inv); wipeMap(s.stickerInv); wipeMap(s.miscInv); wipeMap(s.applied); wipeMap(s.fav);
      if (s.bound) { if (s.bound.inv) wipeMap(s.bound.inv); if (s.bound.stickers) wipeMap(s.bound.stickers); if (s.bound.misc) wipeMap(s.bound.misc); }
    }
    if (what === 'stocks' || what === 'all') {
      wipeMap(s.caseStock); wipeMap(s.keyStock); wipeMap(s.capsuleStock); wipeMap(s.agentsOwned); wipeMap(s.musicOwned); wipeMap(s.caseFree);
      if (s.bound) { ['cases', 'keys', 'capsules', 'agents', 'music'].forEach(f => wipeMap(s.bound[f])); }
    }
    if (what === 'orders' || what === 'all') { s.orders = []; }
    if (what === 'market' || what === 'all') { s.market = {}; G._marketReady = false; }
    if (what === 'cosmetics' || what === 'all') {
      s.achievements = {}; s.medals = {};
      if (s.profile) {
        s.profile.wallsOwned = ['w-cs2-hero']; s.profile.framesOwned = ['f-none'];
        s.profile.wall = 'w-cs2-hero'; s.profile.frame = 'f-none'; s.profile.medals = []; s.profile.title = '';
      }
    }
    if (what === 'all') {
      setMoney(0); s.bound = emptyBound();
      try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
    }
    return { ok: true, msg: 'Сброшено: ' + what };
  }
  if (op === 'notify') {
    const title = String(d.title || 'Сообщение от администратора').slice(0, 100);
    const sub = String(d.sub || '').slice(0, 200);
    addNotification({ title, sub, personal: true });
    return { ok: true, msg: title + (sub ? ' — ' + sub : '') };
  }
  if (op === 'settings') {
    const st = d.settings && typeof d.settings === 'object' ? d.settings : {};
    const cfg = s.settings || (s.settings = {});
    for (const k in st) if (Object.prototype.hasOwnProperty.call(st, k)) cfg[k] = st[k];
    try { if (window.GameMain && GameMain.applySettings) GameMain.applySettings(); } catch (e) {}
    return { ok: true, msg: 'Настройки обновлены: ' + Object.keys(st).length };
  }
  return { skip: true };
}

let adminCmdBusy = false, adminCmdLastTry = 0;
async function syncAdminCommands(force) {
  const O = window.GameOnline;
  if (!O || !O.fetchMyCommands) return 0;
  if (adminCmdBusy) return 0;
  if (!force && Date.now() - adminCmdLastTry < 20000) return 0;
  adminCmdBusy = true; adminCmdLastTry = Date.now();
  let list = [];
  try { list = await O.fetchMyCommands(); } catch (e) { list = []; }
  adminCmdBusy = false;
  try { syncBlockScreen(); } catch (e) {}
  try { ensureDevDelegation(false); } catch (e) {}
  if (!Array.isArray(list) || !list.length) return 0;
  let applied = 0, lastMsg = '';
  for (const cmd of list) {
    let res = null;
    try { res = applyAdminCommand(cmd); } catch (e) { res = null; }
    if (res && (res.ok || res.skip)) { try { O.markCmdApplied(cmd.id); } catch (e) {} }
    if (res && res.ok) { applied++; if (res.msg) lastMsg = res.msg; }
  }
  try { syncBlockScreen(); } catch (e) {}
  if (!applied) return 0;
  saveGame();
  try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  try { updateHeaderStats(); updateNavBadges(); renderProfile(); } catch (e) {}
  try {
    if (currentPage === 'admin') renderAdmin();
    else if ((currentPage === 'home' || currentPage === 'inventory' || currentPage === 'profile' ||
      currentPage === 'rating' || currentPage === 'tops' || currentPage === 'tasks') && PAGE_RENDERERS[currentPage]) {
      PAGE_RENDERERS[currentPage]();
    }
  } catch (e) {}
  try { if (O.publishSnapshot) O.publishSnapshot(true); } catch (e) {}
  try { toast('Сообщение от администратора', lastMsg || 'Изменения применены', 'gold'); Audio2.chime(); } catch (e) {}
  return applied;
}

function devCmdText(c) {
  if (!c) return '';
  const d = c.data || {};
  const op = c.op || d.op;
  if (op === 'money') {
    const amount = Math.abs(Math.round(Number(d.amount) || 0));
    if (d.mode === 'set') return 'Установить баланс ' + fmtMoney(amount);
    return (Number(d.amount) < 0 ? 'Забрать ' : 'Выдать ') + fmtMoney(amount);
  }
  if (op === 'item') {
    const kind = String(d.kind || 'skin');
    const info = kind !== 'skin' ? devExtraInfo(kind, d.itemId) : null;
    const it = kind === 'skin' && d.itemId && G.items.get(d.itemId);
    const nm = info ? info.name : (it ? (it.w + ' | ' + it.s) : String(d.itemId || 'предмет'));
    const qty = Math.max(1, Math.round(Number(d.qty) || 1));
    return (d.act === 'take' ? 'Забрать: ' : 'Выдать: ') + nm + (qty > 1 ? ' ×' + qty : '');
  }
  if (op === 'chances') {
    if (d.reset) return 'Сбросить шансы к базовым';
    const parts = [];
    if (d.chances) ADMIN_RARITIES.forEach(([r, name]) => { if (d.chances[r] != null) parts.push(name + ' ' + d.chances[r]); });
    if (d.luck != null) parts.push('удача ' + d.luck + '%');
    return 'Шансы: ' + (parts.join(' · ') || '—');
  }
  if (op === 'block') return d.blocked ? 'Заблокировать игрока' : 'Разблокировать игрока';
  if (op === 'access') {
    if (d.revoke) return 'Забрать доступ администратора';
    const label = ACCESS_MODE_LABELS[String(d.mode || 'admin')] || 'Простая админка';
    return 'Выдать доступ: ' + label;
  }
  if (op === 'prime') {
    const tier = Math.max(0, Math.min(2, Math.round(Number(d.tier) || 0)));
    if (!tier) return 'Снять статус Prime / Prime Elite';
    return 'Выдать статус: ' + (tier === 2 ? 'PRIME ELITE' : 'PRIME');
  }
  if (op === 'id') return 'Сменить ID: ' + String(c.to || d.to || '') + ' → ' + String(d.newId || '');
  if (op === 'profile') {
    const parts = [];
    if (d.name != null) parts.push('имя «' + d.name + '»');
    if (d.title != null) parts.push('звание «' + d.title + '»');
    if (d.av != null) parts.push('аватар ' + d.av);
    if (d.frame != null) parts.push('рамка ' + d.frame);
    if (d.wall != null) parts.push('обои ' + d.wall);
    if (Array.isArray(d.medals)) parts.push('медали: ' + (d.medals.join(', ') || 'нет'));
    return 'Профиль: ' + (parts.join(' · ') || '—');
  }
  if (op === 'level') {
    const parts = [];
    if (d.level != null) parts.push('уровень ' + d.level);
    if (d.xp != null) parts.push('XP ' + d.xp);
    return 'Уровень/XP: ' + (parts.join(' · ') || '—');
  }
  if (op === 'stats') return 'Статы: ' + Object.keys(d.fields || {}).map(k => k + '=' + d.fields[k]).join(' · ');
  if (op === 'cosmetics') {
    const names = { all: 'вся косметика', medals: 'медали', achievements: 'достижения', walls: 'обои', frames: 'рамки' };
    return (d.revoke ? 'Снять: ' : 'Открыть: ') + (names[d.kind] || d.kind);
  }
  if (op === 'bound') {
    if (d.action === 'clear') return 'Снять ограничения админа';
    if (d.action === 'money') return 'Пометить все деньги как выданные админом';
    if (d.action === 'all') return 'Пометить всё имущество как выданное админом';
    return 'Ограничения';
  }
  if (op === 'trade') {
    if (d.clearHistory && typeof d.banned !== 'boolean') return 'Очистить историю трейдов';
    return d.banned ? 'Запретить трейды' + (d.reason ? ': ' + d.reason : '') : 'Разрешить трейды';
  }
  if (op === 'reset') {
    const names = { inventory: 'инвентарь', stocks: 'кейсы/ключи/агенты/музыка', orders: 'заявки', market: 'рынок', cosmetics: 'косметика', all: 'ВСЁ (инвентарь, стоки, деньги, заявки, косметика)' };
    return 'Сброс: ' + (names[d.what] || d.what);
  }
  if (op === 'notify') return 'Уведомление: ' + String(d.title || '') + (d.sub ? ' — ' + d.sub : '');
  if (op === 'settings') return 'Настройки: ' + Object.keys(d.settings || {}).join(', ');
  return String(op || 'Команда');
}

function renderDevCmdLog() {
  const list = document.querySelector('#dev-cmds-list');
  if (!list) return;
  const cmds = (devUI.cmds || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 30);
  if (!cmds.length) {
    list.innerHTML = `<div class="muted dev-empty">Команд пока нет. Открой «Управление» у игрока — можно выдать или забрать деньги и предметы, настроить шансы и удачу.</div>`;
    return;
  }
  list.innerHTML = `<div class="dev-codes-meta">${devUI.cmdsOnline ? 'Данные из сети' : 'Локальный список'} · последних: <b>${cmds.length}</b></div>` +
    cmds.map(c => `<div class="dev-cmd-item">
      <b class="dev-cmd-id">ID ${adminEsc(c.to)}</b>
      <span class="dev-cmd-txt">${adminEsc(devCmdText(c))}</span>
      <span class="dev-cmd-time">${devFmtTime(c.at)}</span>
    </div>`).join('');
}

async function loadDevCommands() {
  const O = window.GameOnline;
  if (!O || !O.fetchCommands) return;
  if (devUI.cmdsBusy) return;
  devUI.cmdsBusy = true;
  let res;
  try { res = await O.fetchCommands(); } catch (e) { res = { online: false, commands: devUI.cmds || [] }; }
  devUI.cmdsBusy = false;
  if (!document.querySelector('#dev-cmds-list')) return;
  if (res.online) {
    const map = new Map();
    (res.commands || []).forEach(c => { if (c && c.id) map.set(c.id, c); });
    (devUI.cmds || []).forEach(c => { if (c && c.id && !map.has(c.id)) map.set(c.id, c); });
    devUI.cmds = [...map.values()].sort((a, b) => (b.at || 0) - (a.at || 0));
    devUI.cmdsOnline = true;
  } else {
    if (!devUI.cmds || !devUI.cmds.length) devUI.cmds = res.commands || [];
    devUI.cmdsOnline = false;
  }
  devUI.cmdsAt = Date.now();
  renderDevCmdLog();
  try { if (document.querySelector('#dev-players-list')) renderDevPlayersList(); } catch (e) {}
  devRefreshIdPicks();
  try { approveDelegations(false); } catch (e) {}
}

async function devSendCommand(toId, op, payload, label) {
  const O = window.GameOnline;
  const id = String(toId || '').trim();
  if (!/^\d{6}$/.test(id)) { toast('Неверный ID', 'ID игрока — 6 цифр', 'bad'); return false; }
  if (!adminHasDevFns()) { toast('Только для версии разработчика или Dev-доступа', '', 'bad'); return false; }
  if (!adminIsDev() && !adminDevReady()) {
    try { ensureDevDelegation(true); } catch (e) {}
    toast('Dev-функции ещё не подтверждены', 'Открой панель разработчика — подтверждение придёт автоматически', 'bad');
    return false;
  }
  if (!O || !O.publishCommand) { toast('Команды недоступны', 'Нет модуля Nostr', 'bad'); return false; }
  let res;
  try { res = await O.publishCommand(id, op, payload); } catch (e) { res = { ok: false, error: String(e && e.message || e) }; }
  if (!res || !res.ok) { toast('Не удалось отправить', (res && res.error) || 'Проверь интернет', 'bad'); return false; }
  if (id === G.state.playerId) {
    try {
      const cmd = { id: res.id, to: id, op, at: res.at, data: res.data || Object.assign({ v: 1, t: 'cmd', id: res.id, to: id, at: res.at, op }, payload) };
      const ap = applyAdminCommand(cmd);
      if (ap && (ap.ok || ap.skip)) O.markCmdApplied(res.id);
      if (ap && ap.ok) {
        try { syncBlockScreen(); } catch (e) {}
        saveGame();
        try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
        try {
          const snap = O.buildSnapshot();
          const idx = (devUI.players || []).findIndex(p => p.id === snap.id);
          if (idx >= 0) devUI.players[idx] = snap; else devUI.players.unshift(snap);
        } catch (e) {}
        updateHeaderStats(); updateNavBadges(); renderProfile();
      }
    } catch (e) {}
  }
  const entry = { id: res.id, to: id, op, at: res.at || Date.now(), data: res.data || Object.assign({ op }, payload) };
  devUI.cmds = [entry].concat((devUI.cmds || []).filter(c => c && c.id !== res.id));
  renderDevCmdLog();
  try { if (document.querySelector('#dev-players-list')) renderDevPlayersList(); } catch (e) {}
  try { Audio2.chime(); toast('Команда отправлена', (label || 'Команда') + ' · ID ' + id, 'gold'); } catch (e) {}
  if (id === G.state.playerId && currentPage === 'admin') {
    try { renderAdmin(); } catch (e) {}
  } else {
    setTimeout(() => { if (currentPage === 'admin' && document.querySelector('#dev-players-list')) loadDevPlayers(true); }, 2500);
  }
  return true;
}

function adminDevCodesCardHtml() {
  return `
      <!-- ДОСТУПЫ И КОДЫ (только версия разработчика) -->
      <div class="set-card dev-card" id="dev-codes-card">
        <h3><svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>Доступы и коды <span class="dev-tag">DEV</span></h3>
        <p class="muted adm-mini" style="margin-bottom:10px">Выбери ID игрока и нажми <b>«Выдать»</b> — доступ придёт сразу, без кода. Можно выдать простую админку, админку + Dev, Dev на один раз или только Dev-функции без простой админки. <b>«Забрать»</b> отзывает доступ. Код <b>xxxx-xxxx</b> тоже работает: он открывает доступ выбранного типа и активируется у игрока сам при открытии админки.</p>
        <div class="dev-access" id="dev-access">
          <div class="dev-sub"><span>Доступ по ID — без кода</span></div>
          <div class="admin-row">
            <div class="dev-idpick">
              <input class="admin-input" id="dev-acc-to" placeholder="ID игрока (6 цифр)" maxlength="6" inputmode="numeric" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dev-acc-to-list" aria-autocomplete="list">
              <button type="button" class="dev-idpick-btn" data-idpick-toggle="dev-acc-to" title="Все игроки: ID и ник">Все ▾</button>
              <div class="dev-idpick-list" id="dev-acc-to-list" role="listbox"></div>
            </div>
            <button class="btn primary" id="dev-acc-give">Выдать</button>
            <button class="btn red" id="dev-acc-revoke">Забрать</button>
          </div>
          <div class="dev-promo-seg dev-acc-seg" id="dev-acc-mode" role="tablist" aria-label="Тип доступа">
            ${Object.keys(ACCESS_MODE_LABELS).map(m => `<button type="button" class="dev-promo-seg-btn" data-dev-acc-mode="${m}" role="tab" aria-selected="false">${adminEsc(ACCESS_MODE_LABELS[m])}</button>`).join('')}
          </div>
          <div class="dev-ctl-note" id="dev-acc-note">Доступ по ID приходит игроку сразу (в течение минуты, если игра запущена). «Забрать» отзывает и доступ по ID, и доступ по коду.</div>
        </div>
        <div class="dev-sub"><span>Доступ по коду xxxx-xxxx</span></div>
        <div class="admin-row">
          <input class="admin-input dev-code-in" id="dev-code-val" placeholder="xxxx-xxxx" maxlength="9" autocomplete="off" spellcheck="false">
          <button class="btn ghost" id="dev-code-new">Новый код</button>
        </div>
        <div class="admin-row" style="margin-top:8px">
          <div class="dev-idpick">
            <input class="admin-input" id="dev-code-to" placeholder="ID игрока (или пусто — любой)" maxlength="6" inputmode="numeric" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dev-code-to-list" aria-autocomplete="list">
            <button type="button" class="dev-idpick-btn" data-idpick-toggle="dev-code-to" title="Все игроки: ID и ник">Все ▾</button>
            <div class="dev-idpick-list" id="dev-code-to-list" role="listbox"></div>
          </div>
          <select class="select dev-code-mode" id="dev-code-mode" title="Тип доступа по коду">
            ${Object.keys(ACCESS_MODE_LABELS).map(m => `<option value="${m}">${adminEsc(ACCESS_MODE_LABELS[m])}</option>`).join('')}
          </select>
          <button class="btn primary" id="dev-code-send">Создать и выдать</button>
        </div>
        <div class="admin-lock-err" id="dev-code-err"></div>
        <div class="dev-code-result" id="dev-code-result"></div>
        <div class="dev-sub">
          <span>Выданные коды</span>
          <button class="btn ghost small" id="dev-codes-refresh">Обновить</button>
        </div>
        <div class="dev-codes" id="dev-codes-list"><div class="muted dev-empty">Загружаю список…</div></div>
      </div>`;
}

function adminDevPlayersCardHtml() {
  return `
      <!-- ИГРОКИ И ИНВЕНТАРИ (только версия разработчика) -->
      <div class="set-card dev-card" id="dev-players-card">
        <h3><svg viewBox="0 0 24 24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.2 0-8 2.1-8 4.7V21h16v-2.3c0-2.6-3.8-4.7-8-4.7z" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>Игроки, деньги, предметы и шансы <span class="dev-tag">DEV</span></h3>
        <p class="muted adm-mini" style="margin-bottom:10px">Реальные игроки из общего рейтинга (релеи Nostr): пустые снапшоты ботов и тестовых запусков скрыты. «Инвентарь» — последняя опубликованная коллекция. «Управление» — выдать или забрать деньги и предметы, выдать статус Prime / Prime Elite, настроить шансы и удачу: команда подписывается ключом администратора и применяется у игрока при синхронизации (в течение минуты, если игра запущена). «Выдать доступ» сразу выдаёт доступ по ID выбранного в блоке выше типа, «Забрать доступ» — отзывает. Клик по имени или аватару открывает профиль игрока.</p>
        <div class="admin-row" style="margin-bottom:8px">
          <button class="btn ghost" id="dev-pl-refresh">Обновить список</button>
          <input class="admin-input" id="dev-pl-q" placeholder="Поиск: имя или ID" style="flex:1;min-width:140px" autocomplete="off" spellcheck="false">
          <span class="muted adm-mini" id="dev-pl-status"></span>
        </div>
        <div class="dev-pl-cols">
          <div class="dev-pl-col">
            <div class="dev-players" id="dev-players-list"><div class="muted dev-empty">Загружаю игроков из релеев…</div></div>
          </div>
          <div class="dev-pl-col dev-pl-cmds">
            <div class="dev-sub">
              <span>Команды игрокам</span>
              <button class="btn ghost small" id="dev-cmds-refresh">Обновить</button>
            </div>
            <div class="dev-cmds" id="dev-cmds-list"><div class="muted dev-empty">Загружаю команды…</div></div>
          </div>
        </div>
      </div>`;
}

/* ---------- панель разработчика: конструктор промокодов ---------- */
function promoDraft() {
  if (!devUI.promoDraft) {
    devUI.promoDraft = {
      code: '', target: 'one', to: '', toList: [], note: '', uses: 3, ttl: '', notify: true,
      money: 0, bp: false, stickers: 0,
      itemId: '', itemQty: 1, itemWear: 'FT', itemSt: false, q: '',
      caseId: '', caseQty: 1, keyId: '', keyQty: 1,
      containerId: '', containerQty: 1, agentId: '', agentQty: 1, musicId: '', musicQty: 1,
    };
  }
  const d = devUI.promoDraft;
  if (!Array.isArray(d.toList)) d.toList = (d.to && /^\d{6}$/.test(String(d.to))) ? [String(d.to)] : [];
  if (d.target !== 'one' && d.target !== 'few' && d.target !== 'all') d.target = d.mode === 'multi' ? 'all' : 'one';
  return d;
}

function promoCardHtml() {
  const d = promoDraft();
  const target = d.target;
  const wearOpts = G.data.wear.map(w => `<option value="${w.code}" ${d.itemWear === w.code ? 'selected' : ''}>${adminEsc(w.short)} · ${adminEsc(w.ru)}</option>`).join('');
  const caseOpts = sel => `<option value="">— не добавлять —</option>` + G.caseList.map(c => `<option value="${adminEsc(c.id)}" ${sel === c.id ? 'selected' : ''}>${adminEsc(c.nru)}</option>`).join('');
  const contOpts = `<option value="">— не добавлять —</option>` + G.containers.slice().sort((a, b) => String(a.n || '').localeCompare(String(b.n || ''), 'ru')).map(c => `<option value="${adminEsc(c.id)}" ${d.containerId === c.id ? 'selected' : ''}>${adminEsc(c.n || c.id)}</option>`).join('');
  const agentOpts = `<option value="">— не добавлять —</option>` + G.agents.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).map(a => `<option value="${adminEsc(a.id)}" ${d.agentId === a.id ? 'selected' : ''}>${adminEsc(a.n)}</option>`).join('');
  const musicOpts = `<option value="">— не добавлять —</option>` + G.music.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).map(m => `<option value="${adminEsc(m.id)}" ${d.musicId === m.id ? 'selected' : ''}>${adminEsc(m.n)}</option>`).join('');
  const allMode = d.mode === 'multi' ? 'multi' : 'single';
  return `
      <!-- ПРОМОКОДЫ (только версия разработчика) -->
      <div class="set-card dev-card" id="dev-promo-card">
        <h3><svg viewBox="0 0 24 24"><path d="M4 11h16v9H4z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 7.6h18V11H3zM12 7.6V20" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.6S11 3.6 8.8 3.6a2.2 2.2 0 0 0 0 4.4M12 7.6s1-4 3.2-4a2.2 2.2 0 0 1 0 4.4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>Промокоды <span class="dev-tag">DEV</span></h3>
        <p class="muted adm-mini" style="margin-bottom:10px">Создай код из <b>12 символов</b> (буквы и цифры, без дефиса) или нажми «Новый код», выбери награды — деньги, <b>Gold Pass (батл-пасс)</b>, кейсы, ключи, предмет и другое. Ниже выбери, <b>кому</b> выдать код: одному игроку, нескольким сразу или всем. Адресные коды приходят получателям в уведомления, каждый активирует код один раз. В списке ниже видно, сколько раз и кем активирован код.</p>
        <div class="admin-row">
          <input class="admin-input dev-code-in" id="dev-promo-code" placeholder="XXXXXXXXXXXX" maxlength="12" autocomplete="off" spellcheck="false" value="${adminEsc(d.code || '')}">
          <button class="btn ghost" id="dev-promo-new">Новый код</button>
          <button class="btn ghost" id="dev-promo-copy">Копировать</button>
        </div>

        <div class="dev-sub"><span>Кому выдать промокод</span></div>
        <div class="dev-promo-seg" id="dev-promo-target" role="tablist" aria-label="Кому выдать промокод">
          <button type="button" class="dev-promo-seg-btn${target === 'one' ? ' on' : ''}" data-promo-target="one" role="tab" aria-selected="${target === 'one'}">Одному игроку</button>
          <button type="button" class="dev-promo-seg-btn${target === 'few' ? ' on' : ''}" data-promo-target="few" role="tab" aria-selected="${target === 'few'}">Нескольким</button>
          <button type="button" class="dev-promo-seg-btn${target === 'all' ? ' on' : ''}" data-promo-target="all" role="tab" aria-selected="${target === 'all'}">Всем игрокам</button>
        </div>
        <div class="dev-promo-pane" data-promo-pane="one"${target === 'one' ? '' : ' style="display:none"'}>
          <div class="admin-row" style="margin-top:8px">
            <div class="dev-idpick">
              <input class="admin-input" id="dev-promo-to" placeholder="ID игрока (6 цифр)" maxlength="6" inputmode="numeric" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dev-promo-to-list" aria-autocomplete="list" value="${adminEsc(d.to || '')}">
              <button type="button" class="dev-idpick-btn" data-idpick-toggle="dev-promo-to" title="Все игроки: ID и ник">Все ▾</button>
              <div class="dev-idpick-list" id="dev-promo-to-list" role="listbox"></div>
            </div>
            <button class="btn ghost small" id="dev-promo-me" title="Подставить мой ID">Мой ID</button>
          </div>
          <div class="dev-ctl-note">Код получит один игрок: он придёт ему в уведомления, активируется один раз.</div>
        </div>
        <div class="dev-promo-pane" data-promo-pane="few"${target === 'few' ? '' : ' style="display:none"'}>
          <div class="admin-row" style="margin-top:8px">
            <div class="dev-idpick">
              <input class="admin-input" id="dev-promo-many" placeholder="ID игрока (6 цифр) — добавить в список" maxlength="6" inputmode="numeric" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="dev-promo-many-list" aria-autocomplete="list">
              <button type="button" class="dev-idpick-btn" data-idpick-toggle="dev-promo-many" title="Все игроки: ID и ник">Все ▾</button>
              <div class="dev-idpick-list" id="dev-promo-many-list" role="listbox"></div>
            </div>
            <button class="btn ghost small" id="dev-promo-many-add" title="Добавить ID в получатели">＋ Добавить</button>
          </div>
          <div class="dev-promo-recips" id="dev-promo-recips"></div>
          <div class="dev-ctl-note">Добавь до 100 игроков. Каждый получит код в уведомления и сможет активировать его один раз: например, 3 игрока — 3 активации.</div>
        </div>
        <div class="dev-promo-pane" data-promo-pane="all"${target === 'all' ? '' : ' style="display:none"'}>
          <div class="dev-promo-opts" style="margin-top:8px">
            <label class="dev-promo-opt">Тип общего кода
              <select class="select" id="dev-promo-mode">
                <option value="single" ${allMode === 'single' ? 'selected' : ''}>Одноразовый — 1 активация</option>
                <option value="multi" ${allMode === 'multi' ? 'selected' : ''}>Многоразовый — несколько активаций</option>
              </select>
            </label>
            <label class="dev-promo-opt" id="dev-promo-uses-wrap">Сколько активаций
              <input class="admin-input" id="dev-promo-uses" type="number" min="2" max="100" step="1" value="${Math.max(2, Math.min(100, Math.round(Number(d.uses) || 3)))}">
            </label>
            <label class="adm-chk dev-promo-chk"><input type="checkbox" id="dev-promo-notify" ${d.notify ? 'checked' : ''}> Показывать в уведомлениях всем игрокам</label>
          </div>
          <div class="dev-ctl-note">Общий код доступен любым игрокам: одноразовый — только первому, многоразовый — до указанного числа активаций. Без показа в уведомлениях код активируют вручную на вкладке «Промокоды».</div>
        </div>

        <div class="admin-row" style="margin-top:8px">
          <input class="admin-input" id="dev-promo-note" placeholder="Подпись в уведомлении (необязательно)" maxlength="120" autocomplete="off" value="${adminEsc(d.note || '')}">
        </div>
        <div class="dev-promo-opts">
          <label class="dev-promo-opt">Срок действия
            <select class="select" id="dev-promo-ttl">
              <option value="" ${d.ttl ? '' : 'selected'}>Бессрочно</option>
              <option value="1" ${d.ttl === '1' ? 'selected' : ''}>1 день</option>
              <option value="7" ${d.ttl === '7' ? 'selected' : ''}>7 дней</option>
              <option value="30" ${d.ttl === '30' ? 'selected' : ''}>30 дней</option>
            </select>
          </label>
        </div>
        <div class="dev-sub"><span>Награды промокода</span><span class="dev-sub-note">отметь любые награды — можно несколько</span></div>
        <div class="dev-promo-grid">
          <div class="dev-ctl-box">
            <div class="dev-ctl-t">Деньги и батл-пасс</div>
            <label class="dev-promo-field">Сумма, ₽
              <input class="admin-input" id="dev-promo-money" type="number" min="0" step="1" placeholder="0" value="${d.money > 0 ? d.money : ''}">
            </label>
            <label class="adm-chk dev-promo-bp"><input type="checkbox" id="dev-promo-bp" ${d.bp ? 'checked' : ''}> <span><b>Gold Pass — батл-пасс</b><br>премиум-дорожка на все 140 уровней</span></label>
            <label class="dev-promo-field">Случайные наклейки, шт.
              <input class="admin-input" id="dev-promo-stickers" type="number" min="0" max="999" step="1" placeholder="0" value="${d.stickers > 0 ? d.stickers : ''}">
            </label>
          </div>
          <div class="dev-ctl-box">
            <div class="dev-ctl-t">Кейсы и ключи</div>
            <div class="dev-promo-pair">
              <select class="select" id="dev-promo-case" title="Кейс">${caseOpts(d.caseId)}</select>
              <input class="admin-input dev-promo-qty" id="dev-promo-case-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.caseQty) || 1)))}" title="Количество кейсов">
            </div>
            <div class="dev-promo-pair">
              <select class="select" id="dev-promo-key" title="Ключ к кейсу">${caseOpts(d.keyId)}</select>
              <input class="admin-input dev-promo-qty" id="dev-promo-key-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.keyQty) || 1)))}" title="Количество ключей">
            </div>
            <div class="dev-ctl-note">Кейс и ключ выбираются из списка кейсов; ключ выдаётся к выбранному кейсу.</div>
          </div>
          <div class="dev-ctl-box">
            <div class="dev-ctl-t">Контейнер, агент, музыка</div>
            <div class="dev-promo-pair">
              <select class="select" id="dev-promo-container" title="Контейнер">${contOpts}</select>
              <input class="admin-input dev-promo-qty" id="dev-promo-container-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.containerQty) || 1)))}" title="Количество контейнеров">
            </div>
            <div class="dev-promo-pair">
              <select class="select" id="dev-promo-agent" title="Агент">${agentOpts}</select>
              <input class="admin-input dev-promo-qty" id="dev-promo-agent-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.agentQty) || 1)))}" title="Количество агентов">
            </div>
            <div class="dev-promo-pair">
              <select class="select" id="dev-promo-music" title="Музыкальный набор">${musicOpts}</select>
              <input class="admin-input dev-promo-qty" id="dev-promo-music-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.musicQty) || 1)))}" title="Количество наборов">
            </div>
          </div>
          <div class="dev-ctl-box dev-ctl-wide">
            <div class="dev-ctl-t">Предмет / скин <span>необязательная награда · нажми на предмет в списке, чтобы выбрать</span></div>
            <div class="admin-row">
              <input class="admin-input" id="dev-promo-item-q" type="text" placeholder="Поиск: AK-47, Karambit, Printstream…" value="${adminEsc(d.q || '')}">
            </div>
            <div class="dev-give-list" id="dev-promo-give-list"></div>
            <div class="dev-give-foot">
              <span class="dev-give-lab">Качество (износ)</span>
              <select class="select" id="dev-promo-item-wear" title="Качество (износ) предмета">${wearOpts}</select>
              <label class="adm-chk"><input type="checkbox" id="dev-promo-item-st" ${d.itemSt ? 'checked' : ''}> StatTrak™</label>
              <input class="admin-input dev-ctl-qty" id="dev-promo-item-qty" type="number" min="1" max="999" step="1" value="${Math.max(1, Math.min(999, Math.round(Number(d.itemQty) || 1)))}" title="Количество предметов">
              <button class="btn ghost small" id="dev-promo-item-clear" title="Убрать предмет из промокода">Убрать предмет</button>
            </div>
            <div class="dev-ctl-note dev-give-sel" id="dev-promo-item-sel"></div>
          </div>
        </div>
        <div class="dev-promo-preview" id="dev-promo-preview"></div>
        <div class="admin-lock-err" id="dev-promo-err"></div>
        <div class="admin-row" style="margin-top:8px">
          <button class="btn primary" id="dev-promo-create">Создать промокод</button>
          <button class="btn ghost" id="dev-promo-reset">Сбросить награды</button>
        </div>
        <div class="dev-code-result" id="dev-promo-result"></div>
        <div class="dev-sub">
          <span>Созданные промокоды</span>
          <button class="btn ghost small" id="dev-promos-refresh">Обновить</button>
        </div>
        <div class="dev-promos" id="dev-promos-list"><div class="muted dev-empty">Загружаю список…</div></div>
      </div>`;
}

function promoDraftReward() {
  const d = promoDraft();
  const r = {};
  const qty = v => Math.max(1, Math.min(999, Math.round(Number(v) || 1)));
  const money = Math.round(Number(d.money) || 0);
  if (isFinite(money) && money > 0) r.money = Math.min(1000000000000, money);
  if (d.bp) r.bp = true;
  if (d.itemId && G.items.get(d.itemId) && !isWinterExclusive(G.items.get(d.itemId))) {
    r.item = { id: d.itemId, qty: qty(d.itemQty), wear: /^(FN|MW|FT|WW|BS)$/.test(String(d.itemWear || '')) ? d.itemWear : 'FT', st: !!d.itemSt };
  }
  const stickers = Math.round(Number(d.stickers) || 0);
  if (isFinite(stickers) && stickers > 0) r.stickers = Math.min(999, stickers);
  if (d.caseId && G.cases.get(d.caseId)) r.case = { id: d.caseId, qty: qty(d.caseQty) };
  if (d.keyId && G.cases.get(d.keyId)) r.key = { id: d.keyId, qty: qty(d.keyQty) };
  let cont = null;
  try { cont = d.containerId ? containerById(d.containerId) : null; } catch (e) { cont = null; }
  if (cont) r.container = { id: d.containerId, qty: qty(d.containerQty) };
  if (d.agentId && G.agentMap.get(d.agentId)) r.agent = { id: d.agentId, qty: qty(d.agentQty) };
  if (d.musicId && G.musicMap.get(d.musicId)) r.music = { id: d.musicId, qty: qty(d.musicQty) };
  return Object.keys(r).length ? r : null;
}

function renderPromoItemSel() {
  const el = document.querySelector('#dev-promo-item-sel');
  if (!el) return;
  const d = promoDraft();
  const it = d.itemId && G.items.get(d.itemId);
  const w = wearOf(d.itemWear || 'FT');
  el.innerHTML = it
    ? `Предмет в промокоде: <b>${adminEsc(it.n)}</b>${d.itemSt ? ' · StatTrak™' : ''}${w && w.short ? ' · ' + adminEsc(w.short) : ''} · ×${Math.max(1, Math.min(999, Math.round(Number(d.itemQty) || 1)))}`
    : 'Предмет не выбран — это нормально, если хочешь выдать только деньги, Gold Pass, кейсы, ключи и другое.';
}

/* краткое описание получателей промокода из черновика */
function promoDraftTargetText(d) {
  if (!d) d = promoDraft();
  if (d.target === 'few') {
    const list = Array.isArray(d.toList) ? d.toList : [];
    return list.length ? `${list.length} ${plural(list.length, 'игрок', 'игрока', 'игроков')}: ${list.join(', ')}` : 'получатели не добавлены';
  }
  if (d.target === 'all') {
    const modeSel = document.querySelector('#dev-promo-mode');
    const multi = modeSel ? modeSel.value === 'multi' : d.mode === 'multi';
    const uses = Math.max(2, Math.min(100, Math.round(Number(d.uses) || 3)));
    return `все игроки · ${multi ? 'многоразовый, активаций: ' + uses : 'одноразовый'}${d.notify ? ' · показывать в уведомлениях' : ' · без уведомлений'}`;
  }
  const to = String(d.to || '').trim();
  return /^\d{6}$/.test(to) ? `один игрок · ID ${to}` : 'ID игрока не указан';
}

function renderPromoPreview() {
  const el = document.querySelector('#dev-promo-preview');
  if (!el) return;
  const d = promoDraft();
  const r = promoDraftReward();
  const parts = r ? promoRewardSummary(r) : [];
  el.innerHTML = `<div class="dev-promo-prev-line"><span>Кому:</span> <b>${adminEsc(promoDraftTargetText(d))}</b></div>`
    + `<div class="dev-promo-prev-line"><span>Награды:</span> ${parts.length
      ? parts.map(x => `<b>${adminEsc(x)}</b>`).join('<i>·</i>')
      : '<em>добавь хотя бы одну награду: деньги, Gold Pass, предмет, кейсы, ключи, контейнеры, агентов, музыку или наклейки</em>'}</div>`;
}

/* чипы получателей для режима «Нескольким» */
function renderPromoRecips() {
  const host = document.querySelector('#dev-promo-recips');
  if (!host) return;
  const d = promoDraft();
  const players = Array.isArray(devUI.players) ? devUI.players : [];
  const nickOf = id => {
    const p = players.find(x => x && String(x.id) === String(id));
    return p && p.name ? String(p.name).slice(0, 24) : '';
  };
  const list = Array.isArray(d.toList) ? d.toList : [];
  if (!list.length) {
    host.innerHTML = `<span class="dev-promo-recips-empty">Получатели не добавлены — введи ID или выбери игрока в списке «Все ▾».</span>`;
    return;
  }
  host.innerHTML = list.map(id => {
    const nick = nickOf(id);
    return `<span class="dev-promo-chip"><b>${adminEsc(id)}</b>${nick ? ` <em>${adminEsc(nick)}</em>` : ''}<button type="button" data-promo-rm="${adminEsc(id)}" title="Убрать получателя" aria-label="Убрать получателя ${adminEsc(id)}">✕</button></span>`;
  }).join('') + `<span class="dev-promo-recips-n">${list.length} из 100</span>`;
  host.querySelectorAll('[data-promo-rm]').forEach(b => b.onclick = () => {
    d.toList = list.filter(x => x !== b.dataset.promoRm);
    renderPromoRecips();
    renderPromoPreview();
  });
}

function renderPromoGiveList(q) {
  const host = document.querySelector('#dev-promo-give-list');
  if (!host) return;
  const d = promoDraft();
  const ql = String(q == null ? d.q : q).toLowerCase().trim();
  let list = G.itemList.filter(it => !isWinterExclusive(it) && (!ql || nameHay(it).includes(ql)));
  list = list.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, 16);
  host.innerHTML = list.map(it => {
    const rr = rarityOf(it.r);
    const on = d.itemId === it.id;
    return `<button class="dev-give-item${on ? ' on' : ''}" style="--c:${rr.color}" data-promo-item="${adminEsc(it.id)}" title="${adminEsc(it.n + ' · ' + fmtMoney(it.p) + (on ? ' · нажми, чтобы убрать' : ' · нажми, чтобы выбрать'))}">
      <img src="${itemImg(it)}" alt="" loading="lazy" decoding="async">
      <span>${adminEsc(it.w)}<em>${adminEsc(it.s)}</em></span>
    </button>`;
  }).join('') || `<div class="muted dev-empty">Ничего не найдено</div>`;
  host.querySelectorAll('[data-promo-item]').forEach(b => b.onclick = () => {
    d.itemId = d.itemId === b.dataset.promoItem ? '' : b.dataset.promoItem;
    host.querySelectorAll('[data-promo-item]').forEach(x => x.classList.toggle('on', x.dataset.promoItem === d.itemId));
    renderPromoItemSel();
    renderPromoPreview();
  });
}

function renderDevPromoList() {
  const list = document.querySelector('#dev-promos-list');
  if (!list) return;
  const promos = (devUI.promos || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const redeems = devUI.promoRedeems || [];
  const now = Date.now();
  const activeN = promos.filter(p => p && !p.revoked && (!p.expiresAt || p.expiresAt > now)).length;
  const players = Array.isArray(devUI.players) ? devUI.players : [];
  const nickOf = id => {
    const pl = players.find(x => x && String(x.id) === String(id));
    return pl && pl.name ? String(pl.name).slice(0, 24) : '';
  };
  const head = `<div class="dev-codes-meta">${devUI.promosOnline ? 'Данные из сети' : 'Нет сети — показан последний кэш'} · всего: <b>${promos.length}</b> · активных: <b>${activeN}</b></div>`;
  if (!promos.length) {
    list.innerHTML = head + `<div class="muted dev-empty">Промокодов пока нет — создай первый выше.</div>`;
    return;
  }
  list.innerHTML = head + promos.slice(0, 60).map(p => {
    if (!p) return '';
    const usedRows = redeems.filter(r => r && r.code === p.code).sort((a, b) => (a.at || 0) - (b.at || 0));
    const used = usedRows.length;
    const recipients = (Array.isArray(p.toList) && p.toList.length) ? p.toList.slice() : (p.to ? [p.to] : []);
    const isAll = !recipients.length;
    const total = isAll ? Math.max(1, Number(p.maxUses) || 1) : recipients.length;
    const multiAll = isAll && total > 1;
    const expired = !!(p.expiresAt && p.expiresAt <= now);
    const dead = !!p.revoked || expired;
    const parts = promoRewardSummary(p.reward);
    const usedById = new Map(usedRows.map(r => [String(r.by || ''), r]));
    const tagKind = isAll
      ? `<span class="dev-st kind">${multiAll ? 'общий · многоразовый' : 'общий · одноразовый'}</span>`
      : (recipients.length === 1
        ? `<span class="dev-st personal">личный</span>`
        : `<span class="dev-st group">групповой · ${recipients.length}</span>`);
    const tagStatus = p.revoked
      ? `<span class="dev-st revoked">отозван</span>`
      : expired
        ? `<span class="dev-st used">истёк</span>`
        : used >= total
          ? `<span class="dev-st used">${isAll ? 'использован' : (recipients.length > 1 ? 'все активировали' : 'активирован')}</span>`
          : `<span class="dev-st free">${isAll ? 'активен' : (used ? `активировали ${used} из ${total}` : 'ожидает активации')}</span>`;
    let whoLine = '';
    if (isAll) {
      whoLine = `Общий код для всех игроков${p.notify ? ' · показывается в уведомлениях' : ' · активируется вводом кода'}`;
    } else if (recipients.length === 1) {
      const rid = recipients[0];
      const rr = usedById.get(String(rid));
      whoLine = `Персональный код для ID <b>${adminEsc(rid)}</b>${nickOf(rid) ? ' · ' + adminEsc(nickOf(rid)) : ''}${rr && rr.at ? ' · активировал ' + devFmtTime(rr.at) : ''}`;
    } else {
      whoLine = 'Получатели: ' + recipients.map(rid => {
        const rr = usedById.get(String(rid));
        const nick = nickOf(rid);
        return `<b>${adminEsc(rid)}</b>${nick ? ' (' + adminEsc(nick) + ')' : ''}${rr ? ' ✓' : ' — ждёт'}`;
      }).join(' · ');
    }
    const extraRedeems = isAll ? usedRows : usedRows.filter(r => !recipients.includes(String(r.by || '')));
    const redeemsHtml = extraRedeems.length
      ? `<div class="dev-promo-redeems">${extraRedeems.map(r => {
          const nick = nickOf(r.by);
          return `<span class="dev-promo-redeem"><b>ID ${adminEsc(r.by || '—')}</b>${nick ? ' · ' + adminEsc(nick) : ''}${r.at ? ' · ' + devFmtTime(r.at) : ''}</span>`;
        }).join('')}</div>`
      : '';
    const meta = [
      p.at ? 'создан ' + devFmtTime(p.at) : '',
      p.expiresAt ? 'до ' + devFmtTime(p.expiresAt) : '',
      p.note ? '«' + adminEsc(p.note) + '»' : '',
    ].filter(Boolean).join(' · ');
    return `<div class="dev-promo-item${dead ? ' is-used' : ''}">
      <div class="dev-promo-item-main">
        <b class="dev-code-val">${adminEsc(p.code)}</b>
        ${tagKind}
        ${tagStatus}
        <span class="dev-code-sub">${parts.map(x => adminEsc(x)).join(' · ') || '—'}</span>
        <span class="dev-promo-uses-line">Использовано: <b>${used}</b> из <b>${total}</b></span>
        <span class="dev-promo-uses-line dev-promo-who">${whoLine}</span>
        ${redeemsHtml}
        <span class="dev-promo-meta">${meta}</span>
      </div>
      <div class="dev-promo-item-act">
        <button class="btn ghost small" data-promo-copy="${adminEsc(p.code)}">Копировать</button>
        ${p.revoked ? '' : `<button class="btn red small" data-promo-revoke="${adminEsc(p.code)}">Отозвать</button>`}
      </div>
    </div>`;
  }).join('') + (promos.length > 60 ? `<div class="muted dev-empty">Показаны последние 60 из ${promos.length}.</div>` : '');
  list.querySelectorAll('[data-promo-copy]').forEach(b => b.onclick = () => copyToClipboard(b.dataset.promoCopy, 'Код скопирован'));
  list.querySelectorAll('[data-promo-revoke]').forEach(b => b.onclick = async () => {
    if (b.disabled) return;
    const code = b.dataset.promoRevoke;
    const p = (devUI.promos || []).find(x => x && x.code === code);
    if (!p) return;
    if (!confirm('Отозвать промокод ' + code + '? Новые активации станут невозможны; уже полученные награды останутся у игроков.')) return;
    const O = window.GameOnline;
    if (!O || !O.publishPromo) { toast('Промокоды недоступны', 'Нет модуля Nostr', 'bad'); return; }
    if (!adminIsDev() && !adminDevReady()) { try { ensureDevDelegation(true); } catch (e) {} toast('Dev-функции ещё не подтверждены', 'Открой панель разработчика', 'bad'); return; }
    b.disabled = true;
    const old = b.textContent;
    b.textContent = 'Отзываю…';
    let res;
    try { res = await O.publishPromo(Object.assign({}, p, { revoked: true })); } catch (e) { res = { ok: false, error: String(e && e.message || e) }; }
    if (!res || !res.ok) {
      if (b.isConnected) { b.disabled = false; b.textContent = old; }
      toast('Не удалось отозвать', (res && res.error) || 'Проверь интернет', 'bad');
      return;
    }
    const np = res.promo || Object.assign({}, p, { revoked: true, at: res.at || Date.now() });
    devUI.promos = (devUI.promos || []).map(x => (x && x.code === code) ? np : x);
    renderDevPromoList();
    try { toast('Промокод отозван', code, 'info'); } catch (e) {}
    loadDevPromos(true);
  });
}

async function loadDevPromos(force) {
  const list = document.querySelector('#dev-promos-list');
  if (!list) return;
  const O = window.GameOnline;
  if (!O || !O.fetchPromos) { list.innerHTML = `<div class="muted dev-empty">Модуль промокодов недоступен</div>`; return; }
  if (devUI.promosBusy) return;
  devUI.promosBusy = true;
  if (!devUI.promos) list.innerHTML = `<div class="muted dev-empty">Загружаю список…</div>`;
  let res;
  try { res = await O.fetchPromos(); } catch (e) { res = { online: false, promos: devUI.promos || [], redeems: devUI.promoRedeems || [], error: String(e && e.message || e) }; }
  devUI.promosBusy = false;
  if (!document.querySelector('#dev-promos-list')) return;
  devUI.promos = res.promos || devUI.promos || [];
  devUI.promoRedeems = res.redeems || devUI.promoRedeems || [];
  devUI.promosOnline = !!res.online;
  devUI.promosAt = Date.now();
  renderDevPromoList();
  devRefreshIdPicks();
}

function bindPromoCard() {
  if (!document.querySelector('#dev-promo-card')) return;
  const O = window.GameOnline;
  const d = promoDraft();
  const $id = id => document.querySelector(id);
  const codeIn = $id('#dev-promo-code');
  const toIn = $id('#dev-promo-to');
  const manyIn = $id('#dev-promo-many');
  const manyAdd = $id('#dev-promo-many-add');
  const noteIn = $id('#dev-promo-note');
  const usesIn = $id('#dev-promo-uses');
  const modeSel = $id('#dev-promo-mode');
  const ttlSel = $id('#dev-promo-ttl');
  const notifyChk = $id('#dev-promo-notify');
  const moneyIn = $id('#dev-promo-money');
  const bpChk = $id('#dev-promo-bp');
  const stickIn = $id('#dev-promo-stickers');
  const itemQ = $id('#dev-promo-item-q');
  const itemWear = $id('#dev-promo-item-wear');
  const itemSt = $id('#dev-promo-item-st');
  const itemQty = $id('#dev-promo-item-qty');
  const caseSel = $id('#dev-promo-case');
  const caseQty = $id('#dev-promo-case-qty');
  const keySel = $id('#dev-promo-key');
  const keyQty = $id('#dev-promo-key-qty');
  const contSel = $id('#dev-promo-container');
  const contQty = $id('#dev-promo-container-qty');
  const agentSel = $id('#dev-promo-agent');
  const agentQty = $id('#dev-promo-agent-qty');
  const musicSel = $id('#dev-promo-music');
  const musicQty = $id('#dev-promo-music-qty');
  const errBox = $id('#dev-promo-err');
  const resBox = $id('#dev-promo-result');
  const createBtn = $id('#dev-promo-create');

  const numOf = (el, def, min, max) => {
    const raw = String(el && el.value != null ? el.value : '').trim();
    const v = Math.round(Number(raw));
    if (raw === '' || !isFinite(v)) return def;
    return Math.max(min, Math.min(max, v));
  };
  const sync = () => {
    if (codeIn) {
      const v = String(codeIn.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      codeIn.value = v;
      d.code = codeIn.value;
    }
    if (toIn) { toIn.value = String(toIn.value || '').replace(/\D/g, '').slice(0, 6); d.to = toIn.value; }
    if (noteIn) d.note = String(noteIn.value || '').slice(0, 120);
    d.mode = (modeSel && modeSel.value === 'multi') ? 'multi' : 'single';
    d.uses = numOf(usesIn, 3, 2, 100);
    d.ttl = ttlSel ? String(ttlSel.value || '') : '';
    d.notify = notifyChk ? !!notifyChk.checked : true;
    d.money = numOf(moneyIn, 0, 0, 1000000000000);
    d.bp = !!(bpChk && bpChk.checked);
    d.stickers = numOf(stickIn, 0, 0, 999);
    d.q = itemQ ? String(itemQ.value || '') : d.q;
    if (itemWear) d.itemWear = String(itemWear.value || 'FT');
    d.itemSt = !!(itemSt && itemSt.checked);
    d.itemQty = numOf(itemQty, 1, 1, 999);
    if (caseSel) d.caseId = String(caseSel.value || '');
    d.caseQty = numOf(caseQty, 1, 1, 999);
    if (keySel) d.keyId = String(keySel.value || '');
    d.keyQty = numOf(keyQty, 1, 1, 999);
    if (contSel) d.containerId = String(contSel.value || '');
    d.containerQty = numOf(contQty, 1, 1, 999);
    if (agentSel) d.agentId = String(agentSel.value || '');
    d.agentQty = numOf(agentQty, 1, 1, 999);
    if (musicSel) d.musicId = String(musicSel.value || '');
    d.musicQty = numOf(musicQty, 1, 1, 999);
    if (errBox) errBox.textContent = '';
  };
  const onInput = () => { sync(); devSyncPromoModeUI(); renderPromoPreview(); };
  const onItemInput = () => { sync(); renderPromoItemSel(); renderPromoPreview(); };
  const all = [codeIn, toIn, noteIn, modeSel, usesIn, ttlSel, notifyChk, moneyIn, bpChk, stickIn, itemWear, itemSt, itemQty,
    caseSel, caseQty, keySel, keyQty, contSel, contQty, agentSel, agentQty, musicSel, musicQty];
  all.forEach(el => {
    if (!el) return;
    el.oninput = onInput;
    el.onchange = onInput;
  });
  /* переключение «кому»: одному / нескольким / всем */
  document.querySelectorAll('#dev-promo-card [data-promo-target]').forEach(b => b.onclick = () => {
    d.target = b.dataset.promoTarget;
    if (errBox) errBox.textContent = '';
    if (d.target === 'few' && toIn && /^\d{6}$/.test(toIn.value) && !d.toList.includes(toIn.value)) d.toList.push(toIn.value);
    if (d.target === 'one' && toIn && !toIn.value && d.toList.length) toIn.value = d.toList[0];
    if (d.target === 'one') d.to = toIn ? toIn.value : d.to;
    devSyncPromoModeUI();
    if (resBox) resBox.innerHTML = '';
    renderPromoPreview();
    try { Audio2.click(); } catch (e) {}
  });
  const addRecipients = raw => {
    const ids = String(raw == null ? '' : raw).split(/[^0-9]+/).filter(x => /^\d{6}$/.test(x));
    let added = 0;
    ids.forEach(id => {
      if (d.toList.includes(id)) return;
      if (d.toList.length >= 100) return;
      d.toList.push(id);
      added++;
    });
    return added;
  };
  if (manyIn) {
    manyIn.oninput = () => {
      manyIn.value = String(manyIn.value || '').replace(/\D/g, '').slice(0, 6);
      if (errBox) errBox.textContent = '';
    };
    manyIn.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (manyAdd) manyAdd.click(); } };
    manyIn.onchange = () => {
      const v = String(manyIn.value || '').replace(/\D/g, '');
      if (v.length !== 6) return;
      addRecipients(v);
      manyIn.value = '';
      renderPromoRecips();
      renderPromoPreview();
    };
  }
  if (manyAdd) manyAdd.onclick = () => {
    if (!manyIn) return;
    const v = String(manyIn.value || '').replace(/\D/g, '').slice(0, 6);
    if (!/^\d{6}$/.test(v)) { if (errBox) errBox.textContent = 'ID игрока — 6 цифр (например, 000001)'; try { manyIn.focus(); } catch (e) {} return; }
    addRecipients(v);
    manyIn.value = '';
    if (errBox) errBox.textContent = '';
    renderPromoRecips();
    renderPromoPreview();
  };
  if (itemQ) itemQ.oninput = () => { sync(); renderPromoGiveList(itemQ.value); };
  [itemWear, itemSt, itemQty].forEach(el => { if (el) { el.oninput = onItemInput; el.onchange = onItemInput; } });
  const clearItemBtn = $id('#dev-promo-item-clear');
  if (clearItemBtn) clearItemBtn.onclick = () => {
    d.itemId = '';
    renderPromoGiveList(itemQ ? itemQ.value : '');
    renderPromoItemSel();
    renderPromoPreview();
  };

  if (codeIn && !codeIn.value && O && O.genCode) { d.code = O.genCode(); codeIn.value = d.code; }
  const newBtn = $id('#dev-promo-new');
  if (newBtn) newBtn.onclick = () => {
    if (!O || !O.genCode) return;
    d.code = O.genCode();
    if (codeIn) codeIn.value = d.code;
    if (errBox) errBox.textContent = '';
    if (resBox) resBox.innerHTML = '';
  };
  const copyBtn = $id('#dev-promo-copy');
  if (copyBtn) copyBtn.onclick = () => {
    const v = (codeIn && codeIn.value) || d.code;
    if (v) copyToClipboard(v, 'Код скопирован');
  };
  const meBtn = $id('#dev-promo-me');
  if (meBtn) meBtn.onclick = () => {
    d.to = String(G.state.playerId || '');
    if (toIn) toIn.value = d.to;
    sync();
    devSyncPromoModeUI();
    renderPromoPreview();
  };

  if (createBtn) createBtn.onclick = async () => {
    if (createBtn.disabled) return;
    if (errBox) errBox.textContent = '';
    if (!O || !O.publishPromo) { if (errBox) errBox.textContent = 'Модуль промокодов недоступен'; return; }
    if (!adminIsDev() && !adminDevReady()) {
      try { ensureDevDelegation(true); } catch (e) {}
      if (errBox) errBox.textContent = 'Dev-функции ещё не подтверждены разработчиком';
      return;
    }
    sync();
    const target = d.target === 'few' || d.target === 'all' ? d.target : 'one';
    let code = O.normCode ? O.normCode(d.code) : '';
    if (!code) code = O.genCode ? O.genCode() : '';
    if (!code) { if (errBox) errBox.textContent = 'Код должен быть из 12 символов (A–Z, 0–9)'; return; }
    d.code = code;
    if (codeIn) codeIn.value = code;
    let to = '';
    let toList = [];
    let uses = 1;
    if (target === 'one') {
      to = String(toIn ? toIn.value : d.to || '').replace(/\D/g, '');
      if (!/^\d{6}$/.test(to)) {
        if (errBox) errBox.textContent = 'Укажи ID игрока — 6 цифр (например, 000001)';
        if (toIn) { try { toIn.focus(); } catch (e) {} }
        return;
      }
      toList = [to];
      uses = 1;
    } else if (target === 'few') {
      toList = (d.toList || []).filter(x => /^\d{6}$/.test(x));
      if (!toList.length) {
        if (errBox) errBox.textContent = 'Добавь хотя бы одного получателя — введи ID и нажми «＋ Добавить»';
        if (manyIn) { try { manyIn.focus(); } catch (e) {} }
        return;
      }
      uses = toList.length;
    } else {
      const multi = !!(modeSel && modeSel.value === 'multi');
      uses = multi ? Math.max(2, Math.min(100, Math.round(Number(d.uses) || 3))) : 1;
    }
    const reward = promoDraftReward();
    if (!reward) { if (errBox) errBox.textContent = 'Добавь хотя бы одну награду в промокод'; return; }
    const exist = (devUI.promos || []).find(p => p && p.code === code && !p.revoked);
    if (exist && !confirm('Промокод ' + code + ' уже создан. Перезаписать его новыми условиями?')) return;
    const ttl = Number(d.ttl) || 0;
    const expiresAt = ttl > 0 ? Date.now() + ttl * 86400000 : null;
    const notify = target === 'all' ? !!d.notify : true;
    const payload = { code, to, toList, maxUses: uses, expiresAt, notify, note: String(d.note || '').trim(), reward };
    createBtn.disabled = true;
    const old = createBtn.textContent;
    createBtn.textContent = 'Публикую…';
    let res;
    try { res = await O.publishPromo(payload); } catch (e) { res = { ok: false, error: String(e && e.message || e) }; }
    createBtn.disabled = false;
    createBtn.textContent = old;
    if (!res || !res.ok) {
      if (errBox) errBox.textContent = (res && res.error) || 'Не удалось создать промокод';
      return;
    }
    const promo = res.promo || Object.assign({ v: 1, t: 'promo', at: res.at || Date.now(), revoked: false }, payload);
    devUI.promos = [promo].concat((devUI.promos || []).filter(p => p && p.code !== promo.code));
    devUI.promosOnline = true;
    devUI.promosAt = Date.now();
    if (resBox) {
      let kindTxt;
      if (target === 'one') {
        kindTxt = ` для ID <b>${adminEsc(to)}</b> — придёт ему в уведомления`;
      } else if (target === 'few') {
        kindTxt = ` для <b>${toList.length}</b> ${plural(toList.length, 'игрока', 'игроков', 'игроков')} (${adminEsc(toList.join(', '))}) — каждый активирует один раз`;
      } else {
        kindTxt = (uses > 1 ? ` — общий, многоразовый (активаций: <b>${uses}</b>)` : ' — общий, одноразовый')
          + (notify ? ', придёт в уведомления всем игрокам' : ', активируется вводом кода');
      }
      resBox.innerHTML = `<div class="dev-code-ok"><span>Промокод опубликован${kindTxt}:</span><b>${adminEsc(promo.code)}</b><button class="btn ghost small" data-copy-code="${adminEsc(promo.code)}">Скопировать код</button></div>`;
      const cp = resBox.querySelector('[data-copy-code]');
      if (cp) cp.onclick = () => copyToClipboard(promo.code, 'Код скопирован');
    }
    const notified = notifyPromo(promo, true);
    try {
      Audio2.chime();
      const where = target === 'one' ? ' для ID ' + to : (target === 'few' ? ' для ' + toList.length + ' игроков' : ' (общий)');
      toast('Промокод создан', promo.code + where + (notified ? ' · уже в твоих уведомлениях' : ''), 'gold');
    } catch (e) {}
    d.to = ''; d.toList = []; d.target = 'one'; d.note = ''; d.mode = 'single'; d.uses = 3; d.ttl = ''; d.notify = true;
    d.code = O.genCode ? O.genCode() : '';
    if (toIn) toIn.value = '';
    if (manyIn) manyIn.value = '';
    if (noteIn) noteIn.value = '';
    if (modeSel) modeSel.value = 'single';
    if (usesIn) usesIn.value = '3';
    if (ttlSel) ttlSel.value = '';
    if (notifyChk) notifyChk.checked = true;
    if (codeIn) codeIn.value = d.code;
    devSyncPromoModeUI();
    renderPromoPreview();
    renderDevPromoList();
    loadDevPromos(true);
  };

  const resetBtn = $id('#dev-promo-reset');
  if (resetBtn) resetBtn.onclick = () => {
    Object.assign(d, {
      money: 0, bp: false, stickers: 0,
      itemId: '', itemQty: 1, itemWear: 'FT', itemSt: false, q: '',
      caseId: '', caseQty: 1, keyId: '', keyQty: 1,
      containerId: '', containerQty: 1, agentId: '', agentQty: 1, musicId: '', musicQty: 1,
    });
    if (moneyIn) moneyIn.value = '';
    if (bpChk) bpChk.checked = false;
    if (stickIn) stickIn.value = '';
    if (itemQ) itemQ.value = '';
    if (itemWear) itemWear.value = 'FT';
    if (itemSt) itemSt.checked = false;
    if (itemQty) itemQty.value = '1';
    if (caseSel) caseSel.value = '';
    if (caseQty) caseQty.value = '1';
    if (keySel) keySel.value = '';
    if (keyQty) keyQty.value = '1';
    if (contSel) contSel.value = '';
    if (contQty) contQty.value = '1';
    if (agentSel) agentSel.value = '';
    if (agentQty) agentQty.value = '1';
    if (musicSel) musicSel.value = '';
    if (musicQty) musicQty.value = '1';
    if (errBox) errBox.textContent = '';
    if (resBox) resBox.innerHTML = '';
    renderPromoGiveList('');
    renderPromoItemSel();
    renderPromoPreview();
  };

  const refBtn = $id('#dev-promos-refresh');
  if (refBtn) refBtn.onclick = () => loadDevPromos(true);

  renderPromoGiveList(d.q || '');
  renderPromoItemSel();
  renderPromoPreview();
  devSyncPromoModeUI();
}

/* режим «кому»: одному / нескольким / всем */
function devSyncPromoModeUI() {
  const d = promoDraft();
  const target = d.target;
  document.querySelectorAll('#dev-promo-card [data-promo-target]').forEach(b => {
    const on = b.dataset.promoTarget === target;
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.querySelectorAll('#dev-promo-card [data-promo-pane]').forEach(p => {
    p.style.display = p.dataset.promoPane === target ? '' : 'none';
  });
  const modeSel = document.querySelector('#dev-promo-mode');
  const usesWrap = document.querySelector('#dev-promo-uses-wrap');
  if (usesWrap) usesWrap.style.display = (modeSel && modeSel.value === 'multi') ? '' : 'none';
  renderPromoRecips();
}

function devPromoToPlayer(id) {
  const d = promoDraft();
  const pid = String(id || '').replace(/\D/g, '').slice(0, 6);
  if (!Array.isArray(d.toList)) d.toList = [];
  d.target = 'one';
  d.to = pid;
  if (pid && !d.toList.includes(pid)) d.toList.push(pid);
  const toIn = document.querySelector('#dev-promo-to');
  if (toIn) toIn.value = pid;
  devSyncPromoModeUI();
  renderPromoPreview();
  const card = document.querySelector('#dev-promo-card');
  if (card && card.scrollIntoView) { try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }
  const noteIn = document.querySelector('#dev-promo-note');
  if (noteIn) { try { noteIn.focus(); } catch (e) {} }
  toast('ID подставлен в промокод', 'Выбери награды и нажми «Создать промокод». Чтобы выдать нескольким — переключи «Нескольким»', 'info');
}

/* ---------- выбор ID игрока: все доступные ID и ники ---------- */
function devIdChoices() {
  const players = Array.isArray(devUI.players) ? devUI.players : [];
  const nameById = {};
  players.forEach(p => {
    const id = String(p && p.id || '');
    if (!/^\d{6}$/.test(id)) return;
    const nm = String((p && p.name) || '').trim();
    if (nm) nameById[id] = nm;
  });
  const out = [], seen = {};
  const add = (id, name, note) => {
    id = String(id == null ? '' : id).trim();
    if (!/^\d{6}$/.test(id) || seen[id]) return;
    seen[id] = true;
    const nm = String(name == null ? '' : name).trim() || nameById[id] || 'Игрок без ника';
    out.push({ id, name: nm, note: note || '' });
  };
  const myId = String(G.state.playerId || '');
  const myName = (G.state.profile && G.state.profile.name) || 'Ты';
  add(myId, nameById[myId] || myName, 'это ты');
  players.forEach(p => { if (p && p.id) add(p.id, p.name, ''); });
  (devUI.grants || []).forEach(g => { if (g && g.to) add(g.to, '', 'из кодов доступа'); });
  (devUI.promos || []).forEach(p => {
    if (!p) return;
    if (p.to) add(p.to, '', 'из промокодов');
    if (Array.isArray(p.toList)) p.toList.forEach(id => add(id, '', 'из промокодов'));
  });
  (devUI.cmds || []).forEach(c => { if (c && c.to) add(c.to, '', 'из команд'); });
  return out;
}

function devIdPickEmptyLabel(input) {
  if (!input) return '';
  if (input.id === 'dev-promo-to') return 'Очистить — ID не выбран';
  if (input.id === 'dev-promo-many') return 'Очистить поле';
  return 'Любой игрок — код без привязки к ID';
}

function devRenderIdList(input, showAll) {
  if (!input || !input.isConnected) return;
  const list = document.getElementById(input.id + '-list');
  if (!list) return;
  const q = String(input.value || '').replace(/\D/g, '');
  const filterOn = !showAll && q.length > 0;
  const choices = devIdChoices();
  const shown = filterOn ? choices.filter(c => c.id.indexOf(q) === 0) : choices;
  let html = '';
  if (!q) {
    html += `<button type="button" class="dev-idpick-opt dev-idpick-any${input.value ? '' : ' on'}" data-idpick-val=""><b>—</b><span>${adminEsc(devIdPickEmptyLabel(input))}</span></button>`;
  }
  html += shown.map(c => `<button type="button" class="dev-idpick-opt${input.value === c.id ? ' on' : ''}" data-idpick-val="${c.id}">
      <b>${adminEsc(c.id)}</b>
      <span>${adminEsc(c.name)}${c.note ? ` <em>· ${adminEsc(c.note)}</em>` : ''}</span>
    </button>`).join('');
  if (!shown.length) {
    html += `<div class="muted dev-idpick-empty">Игрок с ID «${adminEsc(q)}» не найден. Можно ввести ID вручную.</div>`;
  } else if (filterOn && choices.length > shown.length) {
    html += `<div class="muted dev-idpick-empty">Найдено: ${shown.length} из ${choices.length}. <button type="button" class="dev-idpick-all" data-idpick-all="1">Показать всех</button></div>`;
  }
  list.innerHTML = html;
  list.querySelectorAll('[data-idpick-val]').forEach(b => b.onclick = () => {
    input.value = b.dataset.idpickVal || '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    try { input.focus(); } catch (e) {}
    const wrap = input.closest('.dev-idpick');
    if (wrap) { wrap.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); }
  });
  const allBtn = list.querySelector('[data-idpick-all]');
  if (allBtn) allBtn.onclick = e => {
    if (e) e.stopPropagation();
    const wrap = input.closest('.dev-idpick');
    if (wrap) wrap._showAll = true;
    devRenderIdList(input, true);
  };
}

let devIdPickDocBound = false;
function devBindIdPicker(input) {
  if (!input) return;
  const wrap = input.closest('.dev-idpick');
  if (!wrap) return;
  const btn = wrap.querySelector('[data-idpick-toggle]');
  const close = () => { wrap.classList.remove('open'); input.setAttribute('aria-expanded', 'false'); };
  const open = showAll => {
    wrap._showAll = !!showAll;
    devRenderIdList(input, !!showAll);
    wrap.classList.add('open');
    input.setAttribute('aria-expanded', 'true');
  };
  input.addEventListener('focus', () => open(true));
  input.addEventListener('input', () => open(false));
  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown' && !wrap.classList.contains('open')) { e.preventDefault(); open(true); }
  });
  if (btn) {
    btn.addEventListener('mousedown', e => { e.preventDefault(); });
    btn.addEventListener('click', e => {
      e.preventDefault();
      if (wrap.classList.contains('open')) close(); else open(true);
    });
  }
  if (!devIdPickDocBound) {
    devIdPickDocBound = true;
    document.addEventListener('click', e => {
      document.querySelectorAll('#p-admin .dev-idpick.open').forEach(w => {
        if (w.contains(e.target)) return;
        w.classList.remove('open');
        const inp = w.querySelector('input');
        if (inp) inp.setAttribute('aria-expanded', 'false');
      });
    });
  }
}

function devRefreshIdPicks() {
  document.querySelectorAll('#p-admin .dev-idpick.open').forEach(wrap => {
    const inp = wrap.querySelector('input');
    if (inp) devRenderIdList(inp, !!wrap._showAll);
  });
}

function renderDevGrantsList() {
  const list = document.querySelector('#dev-codes-list');
  if (!list) return;
  const grants = (devUI.grants || []).slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const rmap = new Map((devUI.redeems || []).map(r => [r.code, r]));
  const used = grants.filter(g => rmap.has(g.code)).length;
  const head = `<div class="dev-codes-meta">${devUI.grantsOnline ? 'Данные из сети' : 'Нет сети — показан последний кэш'} · всего: <b>${grants.length}</b> · использовано: <b>${used}</b> · свободно: <b>${grants.length - used}</b></div>`;
  if (!grants.length) {
    list.innerHTML = head + `<div class="muted dev-empty">Кодов пока нет — создай первый выше.</div>`;
    return;
  }
  list.innerHTML = head + grants.slice(0, 60).map(g => {
    const r = rmap.get(g.code);
    const st = r
      ? `<span class="dev-st used">использован · ID ${adminEsc(r.by || '—')}${r.at ? ' · ' + devFmtTime(r.at) : ''}</span>`
      : `<span class="dev-st free">не использован</span>`;
    const target = g.to ? `для ID ${adminEsc(g.to)}` : 'любой игрок';
    const gm = ACCESS_MODE_LABELS[g.mode || 'admin'] || ACCESS_MODE_LABELS.admin;
    return `<div class="dev-code-item${r ? ' is-used' : ''}">
      <b class="dev-code-val">${adminEsc(g.code)}</b>
      <span class="dev-code-sub">${target} · ${adminEsc(gm)}${g.at ? ' · ' + devFmtTime(g.at) : ''}</span>
      ${st}
      ${r ? '' : `<button class="btn ghost small" data-copy-code="${adminEsc(g.code)}">Копировать</button>`}
    </div>`;
  }).join('') + (grants.length > 60 ? `<div class="muted dev-empty">Показаны последние 60 из ${grants.length}.</div>` : '');
  list.querySelectorAll('[data-copy-code]').forEach(b => b.onclick = () => copyToClipboard(b.dataset.copyCode, 'Код скопирован'));
}

async function loadDevGrants(force) {
  const list = document.querySelector('#dev-codes-list');
  if (!list) return;
  const O = window.GameOnline;
  if (!O || !O.fetchGrants) { list.innerHTML = `<div class="muted dev-empty">Модуль доступа недоступен</div>`; return; }
  if (devUI.grantsBusy) return;
  devUI.grantsBusy = true;
  if (!devUI.grants) list.innerHTML = `<div class="muted dev-empty">Загружаю список…</div>`;
  let res;
  try { res = await O.fetchGrants(); } catch (e) { res = { online: false, grants: [], redeems: [], error: String(e && e.message || e) }; }
  devUI.grantsBusy = false;
  if (!document.querySelector('#dev-codes-list')) return; // ушли со страницы
  devUI.grants = res.grants || [];
  devUI.redeems = res.redeems || [];
  devUI.grantsOnline = !!res.online;
  devUI.grantsAt = Date.now();
  renderDevGrantsList();
  devRefreshIdPicks();
}

function devInvHtml(p) {
  const rows = Array.isArray(p.inv) ? p.inv : [];
  const extraRows = Array.isArray(p.xinv) ? p.xinv : [];
  if (!rows.length && !extraRows.length) {
    return `<div class="muted dev-empty">Инвентарь пуст или игрок ещё не публиковал его (нужна версия 3.7+).</div>`;
  }
  const totalN = Math.max(rows.length, Math.round(Number(p.invN) || rows.length));
  const limit = Math.max(20, devUI.invLimit || 60);
  const shown = rows.slice(0, limit);
  const parts = shown.map((row, idx) => {
    const id = String(row[0] || '');
    const it = G.items.get(id);
    if (!it) return '';
    const wear = String(row[1] || '').toUpperCase();
    const st = !!row[2];
    const phase = row[3] == null ? null : (String(row[3]) || null);
    const pat = row[4] == null ? null : Number(row[4]);
    const flt = row[5] == null ? null : Number(row[5]);
    const n = Math.max(1, Math.round(Number(row[6]) || 1));
    let price = 0;
    if (!it.nm) { try { price = priceOf(it, wear || null, st, phase, pat, flt) * n; } catch (e) { price = (it.p || 0) * n; } }
    const rr = rarityOf(it.r);
    const badge = (pat != null || flt != null || phase) ? patBadge(it, wear || null, flt, pat, phase) : '';
    return `<div class="dev-inv-row" style="--rc:${rr.color}">
      <span class="dev-inv-img"><img src="${itemImg(it)}" alt="" loading="lazy" decoding="async"></span>
      <span class="dev-inv-info">
        <b>${adminEsc(it.n)}${it.s ? ` <em>| ${adminEsc(it.s)}</em>` : ''}</b>
        <span class="dev-inv-meta">${adminEsc(rr.ru)} · ${adminEsc(wear || '—')}${st ? ' · StatTrak™' : ''}${n > 1 ? ` · ×${n}` : ''}${phase ? ' · ' + adminEsc(phase) : ''}</span>
        ${badge ? `<span class="pat-line">${badge}</span>` : ''}
      </span>
      <span class="dev-inv-price"${it.nm ? ' title="Цена пока не определена"' : ''}>${it.nm ? '—' : fmtMoney(price)}</span>
      <span class="dev-inv-act">
        <button class="dev-take-btn" data-take-idx="${idx}" title="Забрать 1 шт. у игрока">−1</button>
        <button class="dev-take-btn" data-take-all="${idx}" title="Забрать все ${n} шт.">−всё</button>
      </span>
    </div>`;
  }).join('');
  let extraN = 0, extraV = 0;
  const extraParts = extraRows.map(row => {
    if (!Array.isArray(row) || row.length < 3) return '';
    const kind = String(row[0] || '');
    const id = String(row[1] || '');
    const n = Math.max(1, Math.round(Number(row[2]) || 1));
    const info = devExtraInfo(kind, id);
    if (!info) return '';
    extraN += n; extraV += (info.price || 0) * n;
    return `<div class="dev-inv-row" style="--rc:#5ea1ff">
      <span class="dev-inv-img"><img src="assets/img/${adminEsc(info.img)}" alt="" loading="lazy" decoding="async"></span>
      <span class="dev-inv-info">
        <b>${adminEsc(info.name)}</b>
        <span class="dev-inv-meta">${adminEsc(DEV_EXTRA_LABELS[kind] || kind)}${n > 1 ? ` · ×${n}` : ''}</span>
      </span>
      <span class="dev-inv-price">${info.price ? fmtMoney(info.price * n) : '—'}</span>
      <span class="dev-inv-act">
        <button class="dev-take-btn" data-x-take="1" data-x-kind="${adminEsc(kind)}" data-x-id="${adminEsc(id)}" title="Забрать 1 шт. у игрока">−1</button>
        <button class="dev-take-btn" data-x-take="all" data-x-kind="${adminEsc(kind)}" data-x-id="${adminEsc(id)}" title="Забрать все ${n} шт.">−всё</button>
      </span>
    </div>`;
  }).join('');
  const more = rows.length > shown.length
    ? `<button class="btn ghost small dev-inv-more" id="dev-inv-more">Показать ещё (${Math.min(rows.length, shown.length + 60)} из ${rows.length})</button>`
    : '';
  const totalAll = totalN + extraN;
  const valAll = Math.max(0, Math.round(Number(p.invV) || 0)) + extraV;
  return `<div class="dev-inv-head">Инвентарь · ${fmt(totalAll)} предм. · ${fmtMoney(valAll)}${totalN > rows.length ? ` · в снапшоте ${rows.length}` : ''} <span class="dev-inv-hint">«−1» / «−всё» — забрать предмет командой</span></div>
    <div class="dev-inv-list">${parts || (extraParts ? '' : '<div class="muted dev-empty">Не удалось распознать предметы.</div>')}${extraParts ? `<div class="dev-inv-sub">Кейсы, ключи, контейнеры, агенты, музыка, наклейки, коллекционное${extraN ? ` · ${fmt(extraN)} шт.` : ''}</div>${extraParts}` : ''}</div>${more}`;
}

const DEV_EXTRA_LABELS = { case: 'Кейс', key: 'Ключ', cont: 'Контейнер', agent: 'Агент', music: 'Музыка', sticker: 'Наклейка', misc: 'Коллекционное' };

/* ---------- панель управления игроком (только dev) ---------- */
function devCtlHtml(p) {
  const id = adminEsc(p.id);
  const st = devUI.givePick[p.id] || (devUI.givePick[p.id] = { itemId: '', q: '', wear: 'FT', st: false, qty: 1 });
  const ch = ADMIN_RARITIES.map(([r, name]) => {
    const rr = rarityOf(r);
    const base = adminFmtW(adminChanceVal(r));
    return `<label class="dev-ch" style="--c:${rr.color}"><span><i style="background:${rr.color}"></i>${adminEsc(name)}</span>
      <input class="admin-input" type="number" min="0" max="100" step="0.1" placeholder="${base}" data-ctl-ch="${r}"></label>`;
  }).join('');
  const picked = st.itemId && G.items.get(st.itemId);
  const curTier = primeTierOfPf(p.pf || {});
  const primeNow = curTier === 2 ? 'PRIME ELITE' : curTier === 1 ? 'PRIME' : 'нет статуса';
  return `<div class="dev-ctl" id="dev-ctl-${id}">
    <div class="dev-ctl-grid">
      <div class="dev-ctl-box dev-ctl-prime">
        <div class="dev-ctl-t">Prime / Prime Elite <span>сейчас: ${primeNow}</span></div>
        <div class="dev-ctl-btns">
          <button class="btn green small" data-cmd-prime="1" ${curTier >= 1 ? 'disabled' : ''}>Выдать Prime</button>
          <button class="btn green small" data-cmd-prime="2" ${curTier >= 2 ? 'disabled' : ''}>Выдать Prime Elite</button>
          <button class="btn red small" data-cmd-prime="0" ${curTier === 0 ? 'disabled' : ''}>Забрать статус</button>
        </div>
        <div class="dev-ctl-note">Статус выдаётся бесплатно, как покупка: открывает бонусы, Prime-задания, косметику и медали. «Забрать статус» снимает его вместе с Prime-косметикой и заданиями.</div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Деньги <span>сейчас ${fmtMoney(p.wealth || 0)}</span></div>
        <div class="admin-row">
          <input class="admin-input" type="number" min="0" step="1" placeholder="Сумма, ₽" data-ctl-money>
        </div>
        <div class="dev-ctl-btns">
          <button class="btn green small" data-cmd-money="add">Выдать</button>
          <button class="btn red small" data-cmd-money="take">Забрать</button>
          <button class="btn ghost small" data-cmd-money="set">Установить</button>
        </div>
        <div class="dev-ctl-note">«Забрать» списывает сумму (не больше баланса), «Установить» ставит точный баланс.</div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">ID игрока <span>сейчас ${id}</span></div>
        <div class="admin-row">
          <input class="admin-input" type="text" inputmode="numeric" maxlength="6" placeholder="Новый ID — 6 цифр" data-ctl-newid autocomplete="off" spellcheck="false">
          <button class="btn primary small" data-cmd-id>Сменить ID</button>
        </div>
        <div class="dev-ctl-note">Новый ID из 6 цифр. Применится, когда игра игрока выйдет на связь (если это ты — сразу). Старый ID в рейтинге заменится новым.</div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Шансы и удача <span>вес 0–100, пусто = не менять</span></div>
        <div class="dev-ch-grid">${ch}
          <label class="dev-ch luck"><span><i style="background:#4ade80"></i>Удача, %</span>
            <input class="admin-input" type="number" min="0" max="100" step="1" placeholder="0" data-ctl-luck></label>
        </div>
        <div class="dev-ctl-btns">
          <button class="btn primary small" data-cmd-chances="send">Отправить шансы</button>
          <button class="btn ghost small" data-ctl-fill="mine">Как у меня</button>
          <button class="btn ghost small" data-ctl-fill="even">Поровну</button>
          <button class="btn ghost small" data-ctl-fill="rare">100% редкий</button>
          <button class="btn ghost small" data-cmd-chances="reset">Сброс</button>
        </div>
        <div class="dev-ctl-note">«Как у меня» подставляет твои текущие шансы и удачу; «100% редкий» — вес особо редкого 100, остальные 0.</div>
      </div>
      <div class="dev-ctl-box dev-ctl-wide">
        <div class="dev-ctl-t">Предмет <span>клик по предмету — выбрать; качество (износ) — в списке ниже; для «Забрать» «Любой износ» = без фильтра</span></div>
        <div class="admin-row">
          <input class="admin-input" type="text" placeholder="Поиск: AK-47, Karambit, Printstream…" value="${adminEsc(st.q || '')}" data-ctl-item-q>
        </div>
        <div class="dev-give-list" id="dev-give-list-${id}"></div>
        <div class="dev-give-foot">
          <span class="dev-give-lab">Качество (износ)</span>
          <select class="select" data-ctl-wear title="Качество (износ) предмета">
            <option value="" ${st.wear ? '' : 'selected'}>Любой износ (для изъятия)</option>
            ${G.data.wear.map(w => `<option value="${w.code}" ${st.wear === w.code ? 'selected' : ''}>${w.short} · ${w.ru}</option>`).join('')}
          </select>
          <label class="adm-chk"><input type="checkbox" data-ctl-st ${st.st ? 'checked' : ''}> StatTrak™</label>
          <input class="admin-input dev-ctl-qty" type="number" min="1" max="99" step="1" value="${Math.max(1, Math.min(99, Number(st.qty) || 1))}" data-ctl-qty title="Количество">
          <button class="btn green small" data-cmd-item="give">Выдать</button>
          <button class="btn red small" data-cmd-item="take">Забрать</button>
        </div>
        <div class="dev-ctl-note dev-give-sel">${picked ? `Выбрано: <b>${adminEsc(picked.w)} | ${adminEsc(picked.s)}</b>` : 'Предмет не выбран'}</div>
      </div>
      <div class="dev-ctl-box dev-ctl-wide">
        <div class="dev-ctl-t">Кейсы, ключи, контейнеры, агенты, музыка, наклейки <span>выдать или забрать</span></div>
        <div class="admin-row">
          <select class="select" data-ctl-other-kind style="width:150px">${devOtherKindsHtml()}</select>
          <select class="select" data-ctl-other-id style="flex:1;min-width:180px">${devOtherListHtml('case')}</select>
          <input class="admin-input dev-ctl-qty" type="number" min="1" max="999" step="1" value="1" data-ctl-other-qty title="Количество">
          <button class="btn green small" data-cmd-other="give">Выдать</button>
          <button class="btn red small" data-cmd-other="take">Забрать</button>
        </div>
        <div class="dev-ctl-note">Команда применяется у игрока при синхронизации; забрать можно не больше, чем у него есть.</div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Профиль <span>пустые поля не меняются</span></div>
        <div class="admin-row">
          <input class="admin-input" data-ctl-prof-name placeholder="Имя (до 18)" maxlength="18">
          <input class="admin-input" data-ctl-prof-title placeholder="Звание (до 30)" maxlength="30">
        </div>
        <div class="admin-row">
          <input class="admin-input" data-ctl-prof-av placeholder="Аватар (id)">
          <input class="admin-input" data-ctl-prof-frame placeholder="Рамка (id)">
          <input class="admin-input" data-ctl-prof-wall placeholder="Обои (id)">
        </div>
        <div class="admin-row">
          <input class="admin-input" data-ctl-prof-medals placeholder="Медали: id через запятую, «-» — очистить">
          <button class="btn primary small" data-cmd-profile>Применить профиль</button>
        </div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Уровень и XP <span>сейчас ур. ${Math.max(1, Math.round(Number(p.level) || 1))}</span></div>
        <div class="admin-row">
          <input class="admin-input" type="number" min="1" max="999" step="1" placeholder="Уровень 1–999" data-ctl-level>
          <input class="admin-input" type="number" min="0" step="1" placeholder="XP" data-ctl-xp>
          <button class="btn primary small" data-cmd-level>Применить</button>
        </div>
        <div class="dev-ctl-note">Уровень от 1 до 999, XP — любое неотрицательное число.</div>
      </div>
      <div class="dev-ctl-box dev-ctl-wide">
        <div class="dev-ctl-t">Статы <span>пусто = не менять</span></div>
        <div class="dev-ch-grid">
          ${[['opened', 'Открыто кейсов'], ['earned', 'Заработано'], ['spent', 'Потрачено'], ['upgrades', 'Апгрейды'], ['upWins', 'Апгрейд побед'], ['upLosses', 'Апгрейд поражений'], ['contracts', 'Контракты'], ['bought', 'Куплено'], ['sold', 'Продано'], ['casesBought', 'Кейсов куплено'], ['keysBought', 'Ключей куплено'], ['capsulesOpened', 'Капсул открыто'], ['stickersApplied', 'Наклеек наклеено'], ['miscBought', 'Коллекц. куплено'], ['tasksDone', 'Заданий выполнено'], ['bestDropValue', 'Лучший дроп, ₽']].map(([k, lab]) => `<label class="dev-ch"><span>${lab}</span><input class="admin-input" type="number" min="0" step="1" placeholder="—" data-ctl-stat="${k}"></label>`).join('')}
        </div>
        <div class="dev-ctl-btns"><button class="btn primary small" data-cmd-stats>Применить статы</button></div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Косметика <span>достижения, медали, обои, рамки</span></div>
        <div class="dev-ctl-btns">
          <button class="btn green small" data-cmd-cos="all:0">Открыть всё</button>
          <button class="btn red small" data-cmd-cos="all:1">Снять всё</button>
          <button class="btn ghost small" data-cmd-cos="achievements:0">Достижения</button>
          <button class="btn ghost small" data-cmd-cos="medals:0">Медали</button>
          <button class="btn ghost small" data-cmd-cos="walls:0">Обои</button>
          <button class="btn ghost small" data-cmd-cos="frames:0">Рамки</button>
          <button class="btn red small" data-cmd-cos="achievements:1">−Достижения</button>
          <button class="btn red small" data-cmd-cos="medals:1">−Медали</button>
          <button class="btn red small" data-cmd-cos="walls:1">−Обои</button>
          <button class="btn red small" data-cmd-cos="frames:1">−Рамки</button>
        </div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Ограничения админа <span>защита от передачи в трейдах</span></div>
        <div class="dev-ctl-btns">
          <button class="btn green small" data-cmd-bound="clear">Снять ограничения</button>
          <button class="btn ghost small" data-cmd-bound="money">Все деньги — админские</button>
          <button class="btn red small" data-cmd-bound="all">Всё имущество — админское</button>
        </div>
        <div class="dev-ctl-note">Ограниченные предметы и деньги нельзя передавать в трейдах и дарить; «Снять» делает всё свободным.</div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Трейды <span>запрет и история</span></div>
        <div class="admin-row">
          <input class="admin-input" data-ctl-trade-reason placeholder="Причина запрета (необязательно)" maxlength="120">
        </div>
        <div class="dev-ctl-btns">
          <button class="btn red small" data-cmd-trade="ban">Запретить трейды</button>
          <button class="btn green small" data-cmd-trade="allow">Разрешить трейды</button>
          <button class="btn ghost small" data-cmd-trade="clear">Очистить историю</button>
        </div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Уведомление игроку</div>
        <div class="admin-row">
          <input class="admin-input" data-ctl-notify-title placeholder="Заголовок" maxlength="100">
          <input class="admin-input" data-ctl-notify-sub placeholder="Текст (необязательно)" maxlength="200">
          <button class="btn primary small" data-cmd-notify>Отправить</button>
        </div>
      </div>
      <div class="dev-ctl-box">
        <div class="dev-ctl-t">Сброс и настройки</div>
        <div class="admin-row">
          <select class="select" data-ctl-reset style="flex:1;min-width:150px">
            <option value="inventory">Инвентарь (скины, наклейки, коллекц.)</option>
            <option value="stocks">Кейсы, ключи, контейнеры, агенты, музыка</option>
            <option value="orders">Заявки на рынке</option>
            <option value="market">Цены рынка</option>
            <option value="cosmetics">Косметика</option>
            <option value="all">ВСЁ (включая деньги и трейды)</option>
          </select>
          <button class="btn red small" data-cmd-reset>Сбросить</button>
        </div>
        <div class="dev-ctl-btns">
          <button class="btn ghost small" data-cmd-set="instantOpen:1">Мгновенное открытие вкл</button>
          <button class="btn ghost small" data-cmd-set="instantOpen:0">выкл</button>
          <button class="btn ghost small" data-cmd-set="animations:1">Анимации вкл</button>
          <button class="btn ghost small" data-cmd-set="animations:0">выкл</button>
          <button class="btn ghost small" data-cmd-set="sound:1">Звук вкл</button>
          <button class="btn ghost small" data-cmd-set="sound:0">выкл</button>
          <button class="btn ghost small" data-cmd-set="compact:1">Компактно вкл</button>
          <button class="btn ghost small" data-cmd-set="compact:0">выкл</button>
        </div>
      </div>
    </div>
  </div>`;
}

const DEV_OTHER_KINDS = [
  ['case', 'Кейсы'], ['key', 'Ключи'], ['cont', 'Контейнеры'], ['agent', 'Агенты'],
  ['music', 'Музыка'], ['sticker', 'Наклейки'], ['misc', 'Коллекционное'],
];
function devOtherKindsHtml() {
  return DEV_OTHER_KINDS.map(([k, label]) => `<option value="${k}">${adminEsc(label)}</option>`).join('');
}
function devOtherListHtml(kind) {
  const opt = (id, name) => `<option value="${adminEsc(id)}">${adminEsc(name)}</option>`;
  if (kind === 'case') return (G.caseList || []).map(c => opt(c.id, c.nru || c.id)).join('');
  if (kind === 'key') return (G.caseList || []).map(c => opt(c.id, 'Ключ · ' + String(c.nru || c.id).replace(/^Кейс /, ''))).join('');
  if (kind === 'cont') return (G.containers || []).map(c => opt(c.id, c.n || c.id)).join('');
  if (kind === 'agent') return (G.agents || []).map(a => opt(a.id, a.n || a.id)).join('');
  if (kind === 'music') return (G.music || []).map(m => opt(m.id, m.n || m.id)).join('');
  if (kind === 'sticker') return (G.stickers || []).map(st => opt(st.id, st.n || st.id)).join('');
  if (kind === 'misc') return (G.miscMap ? [...G.miscMap.values()] : []).map(it => opt(it.id, it.n || it.id)).join('');
  return '';
}

function renderDevGiveList(pid, q) {
  const host = document.querySelector(`#dev-give-list-${pid}`);
  if (!host) return;
  const st = devUI.givePick[pid] || (devUI.givePick[pid] = { itemId: '', q: '', wear: '', st: false, qty: 1 });
  const ql = String(q == null ? st.q : q).toLowerCase().trim();
  let list = G.itemList.filter(it => !isWinterExclusive(it) && (!ql || nameHay(it).includes(ql)));
  list = list.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).slice(0, 16);
  host.innerHTML = list.map(it => {
    const rr = rarityOf(it.r);
    const on = st.itemId === it.id;
    return `<button class="dev-give-item${on ? ' on' : ''}" style="--c:${rr.color}" data-give-id="${adminEsc(it.id)}" title="${adminEsc(it.w + ' | ' + it.s + ' · ' + fmtMoney(it.p))}">
      <img src="${itemImg(it)}" alt="" loading="lazy" decoding="async">
      <span>${adminEsc(it.w)}<em>${adminEsc(it.s)}</em></span>
    </button>`;
  }).join('') || `<div class="muted dev-empty">Ничего не найдено</div>`;
  host.querySelectorAll('[data-give-id]').forEach(b => b.onclick = () => {
    st.itemId = b.dataset.giveId;
    const it = G.items.get(st.itemId);
    const sel = host.parentElement && host.parentElement.querySelector('.dev-give-sel');
    if (sel) sel.innerHTML = it ? `Выбрано: <b>${adminEsc(it.w)} | ${adminEsc(it.s)}</b>` : 'Предмет не выбран';
    host.querySelectorAll('[data-give-id]').forEach(x => x.classList.toggle('on', x.dataset.giveId === st.itemId));
  });
}

/* последнее состояние блокировки по каждому ID из журнала команд */
function devBlockedMap() {
  const map = {};
  (devUI.cmds || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(c => {
    if (!c || !c.to) return;
    const op = c.op || (c.data && c.data.op);
    if (op !== 'block') return;
    const d = c.data || {};
    if (typeof d.blocked === 'boolean') map[c.to] = d.blocked;
  });
  const my = String(G.state.playerId || '');
  if (map[my] == null) map[my] = isBlocked();
  return map;
}

/* последний выданный доступ по каждому ID из журнала команд (и локальный для себя) */
function devAccessMap() {
  const map = {};
  (devUI.cmds || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach(c => {
    if (!c || !c.to) return;
    const d = c.data || {};
    const op = c.op || d.op;
    if (op !== 'access') return;
    if (d.revoke) delete map[c.to];
    else map[c.to] = { mode: ACCESS_MODE_LABELS[String(d.mode || 'admin')] ? String(d.mode) : 'admin', at: c.at || 0 };
  });
  if (!adminIsDev()) {
    const g = adminGrant();
    if (g) map[G.state.playerId] = { mode: adminGrantMode(g), at: g.at || 0 };
  }
  return map;
}

function renderDevPlayersList() {
  const list = document.querySelector('#dev-players-list');
  if (!list) return;
  const allPlayers = devUI.players || [];
  const q = String(devUI.playersQ || '').trim().toLowerCase();
  const players = q
    ? allPlayers.filter(p => String(p.id || '').toLowerCase().includes(q) || String(p.name || '').toLowerCase().includes(q))
    : allPlayers;
  if (!players.length) {
    const hid = devUI.playersHidden ? ` (скрыто служебных/пустых: ${devUI.playersHidden})` : '';
    list.innerHTML = `<div class="muted dev-empty">${q ? 'Никого не найдено по запросу.' : `Реальных игроков пока нет: рейтинг пуст или нет сети${hid}.`}</div>`;
    return;
  }
  const blockedMap = devBlockedMap();
  const accMap = devAccessMap();
  list.innerHTML = players.map((p, i) => {
    const rank = allPlayers.indexOf(p) + 1 || i + 1;
    const inv = Array.isArray(p.inv) ? p.inv : [];
    const open = devUI.openInv === p.id;
    const ctl = devUI.openCtl === p.id;
    const canCmd = /^\d{6}$/.test(String(p.id || ''));
    const blocked = !!blockedMap[p.id];
    const acc = accMap[p.id];
    const invN = Math.max(0, Math.round(Number(p.invN) || inv.reduce((a, r) => a + (Number(r[6]) || 0), 0)));
    const invV = Math.max(0, Math.round(Number(p.invV) || 0));
    const mine = p.id === G.state.playerId;
    return `<div class="dev-player${open || ctl ? ' open' : ''}${blocked ? ' is-blocked' : ''}" data-pl-id="${adminEsc(p.id)}">
      <div class="dev-player-head">
        <div class="dev-player-rank">${rank}</div>
        ${pfRowAvaHtml({ id: p.id, pf: p.pf || {} }, p.name || 'Игрок', mine, 'dev-player-ava has-prof')}
        <div class="dev-player-main has-prof" data-prof-id="${adminEsc(p.id)}" title="Открыть профиль">
          <b>${adminEsc(p.name || 'Игрок')}${primeBadgeHtml(primeTierOfPf(p.pf || {}))}${mine ? ' <em>это ты</em>' : ''}${blocked ? ' <span class="dev-st revoked">заблокирован</span>' : ''}${acc ? ` <span class="dev-st acc">${adminEsc(ACCESS_MODE_LABELS[acc.mode] || 'Доступ')}</span>` : ''}</b>
          <span class="dev-player-id">ID ${adminEsc(p.id)} · ур. ${Math.max(1, Math.round(Number(p.level) || 1))} · открыто ${fmt(Math.max(0, Math.round(Number(p.opened) || 0)))}</span>
          <span class="dev-player-money">${fmtMoney(p.wealth || 0)} <em>· ${fmt(invN)} предм. · ${fmtMoney(invV)}</em></span>
        </div>
        <div class="dev-player-act">
          ${canCmd ? `<button class="btn ${ctl ? 'on' : 'primary'} small" data-dev-ctl="${adminEsc(p.id)}">${ctl ? 'Скрыть управление' : 'Управление'}</button>` : ''}
          <button class="btn ghost small" data-dev-inv="${adminEsc(p.id)}">${open ? 'Скрыть инвентарь' : 'Инвентарь'}</button>
          <button class="btn ghost small" data-dev-grant="${adminEsc(p.id)}" title="Выдать доступ выбранного типа (${adminEsc(ACCESS_MODE_LABELS[devUI.accMode] || 'Простая админка')})">Выдать доступ</button>
          ${acc ? `<button class="btn red small" data-dev-revoke="${adminEsc(p.id)}">Забрать доступ</button>` : ''}
          <button class="btn ghost small" data-dev-promo="${adminEsc(p.id)}">Промокод</button>
          ${canCmd && !mine ? `<button class="btn ${blocked ? 'green' : 'red'} small" data-dev-block="${adminEsc(p.id)}">${blocked ? 'Разблокировать' : 'Заблокировать'}</button>` : ''}
        </div>
      </div>
      ${ctl ? devCtlHtml(p) : ''}
      ${open ? `<div class="dev-inv">${devInvHtml(p)}</div>` : ''}
    </div>`;
  }).join('');

  const plById = id => (devUI.players || []).find(x => x.id === id);

  list.querySelectorAll('.dev-player-ava[data-prof-id], .dev-player-main[data-prof-id]').forEach(el => el.onclick = ev => {
    if (ev.target.closest('button')) return;
    const id = el.dataset.profId;
    openPlayerProfile(id, plById(id));
  });

  list.querySelectorAll('[data-dev-inv]').forEach(b => b.onclick = () => {
    const id = b.dataset.devInv;
    devUI.openInv = devUI.openInv === id ? '' : id;
    devUI.invLimit = 60;
    renderDevPlayersList();
    if (devUI.openInv) {
      const el = list.querySelector(`.dev-player[data-pl-id="${devUI.openInv}"]`);
      if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    }
  });
  list.querySelectorAll('[data-dev-ctl]').forEach(b => b.onclick = () => {
    const id = b.dataset.devCtl;
    devUI.openCtl = devUI.openCtl === id ? '' : id;
    if (!devUI.givePick[id]) devUI.givePick[id] = { itemId: '', q: '', wear: '', st: false, qty: 1 };
    renderDevPlayersList();
    if (devUI.openCtl) {
      const el = list.querySelector(`.dev-player[data-pl-id="${devUI.openCtl}"]`);
      if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    }
  });
  list.querySelectorAll('[data-dev-grant]').forEach(b => b.onclick = () => devGrantAccess(b.dataset.devGrant));
  list.querySelectorAll('[data-dev-revoke]').forEach(b => b.onclick = () => devRevokeAccess(b.dataset.devRevoke));
  list.querySelectorAll('[data-dev-promo]').forEach(b => b.onclick = () => devPromoToPlayer(b.dataset.devPromo));
  list.querySelectorAll('[data-dev-block]').forEach(b => b.onclick = async () => {
    if (b.disabled) return;
    const id = b.dataset.devBlock;
    if (id === G.state.playerId) { toast('Себя заблокировать нельзя', 'Выбери другого игрока', 'bad'); return; }
    const map = devBlockedMap();
    const next = !map[id];
    if (next && !confirm('Заблокировать игрока ID ' + id + '? Он не сможет пользоваться игрой, пока ты его не разблокируешь.')) return;
    b.disabled = true;
    try { await devSendCommand(id, 'block', { blocked: next }, next ? 'Блокировка игрока' : 'Разблокировка игрока'); }
    catch (e) {} finally { if (b.isConnected) b.disabled = false; }
  });
  const moreBtn = list.querySelector('#dev-inv-more');
  if (moreBtn) moreBtn.onclick = () => { devUI.invLimit = (devUI.invLimit || 60) + 60; renderDevPlayersList(); };

  /* забрать предмет прямо из строки инвентаря */
  const takeFromRow = async (pid, idx, all) => {
    const p = plById(pid);
    const rows = p && Array.isArray(p.inv) ? p.inv : [];
    const row = rows[idx];
    if (!row) return;
    const it = G.items.get(String(row[0] || ''));
    if (!it) { toast('Предмет не распознан', '', 'bad'); return; }
    const n = Math.max(1, Math.round(Number(row[6]) || 1));
    const payload = {
      act: 'take', itemId: it.id, qty: all ? Math.min(999, n) : 1,
      wear: String(row[1] || '').toUpperCase() || null, st: !!row[2],
      phase: row[3] == null ? null : (String(row[3]) || null),
      pat: row[4] == null ? null : Number(row[4]),
      flt: row[5] == null ? null : Number(row[5]),
    };
    await devSendCommand(pid, 'item', payload, (all ? 'Забрать всё: ' : 'Забрать: ') + it.w + ' | ' + it.s);
  };
  list.querySelectorAll('[data-take-idx]').forEach(b => b.onclick = async () => {
    const wrap = b.closest('.dev-player');
    if (!wrap || b.disabled) return;
    b.disabled = true;
    try { await takeFromRow(wrap.dataset.plId, +b.dataset.takeIdx, false); } catch (e) {} finally { b.disabled = false; }
  });
  list.querySelectorAll('[data-take-all]').forEach(b => b.onclick = async () => {
    const wrap = b.closest('.dev-player');
    if (!wrap || b.disabled) return;
    b.disabled = true;
    try { await takeFromRow(wrap.dataset.plId, +b.dataset.takeAll, true); } catch (e) {} finally { b.disabled = false; }
  });

  /* забрать кейс/ключ/контейнер/агента/музыку/наклейку/коллекционное */
  list.querySelectorAll('[data-x-take]').forEach(b => b.onclick = async () => {
    const wrap = b.closest('.dev-player');
    if (!wrap || b.disabled) return;
    const kind = b.dataset.xKind, id = b.dataset.xId;
    const info = devExtraInfo(kind, id);
    if (!info) { toast('Предмет не распознан', '', 'bad'); return; }
    const all = b.dataset.xTake === 'all';
    b.disabled = true;
    try {
      await devSendCommand(wrap.dataset.plId, 'item', { act: 'take', kind, itemId: id, qty: all ? 999 : 1 },
        (all ? 'Забрать всё: ' : 'Забрать: ') + info.name);
    } catch (e) {} finally { if (b.isConnected) b.disabled = false; }
  });

  /* панель управления: деньги, шансы, предметы */
  list.querySelectorAll('.dev-ctl').forEach(panel => {
    const wrap = panel.closest('.dev-player');
    const pid = wrap ? wrap.dataset.plId : '';
    const p = plById(pid);
    if (!p) return;
    const gs = devUI.givePick[pid] || (devUI.givePick[pid] = { itemId: '', q: '', wear: 'FT', st: false, qty: 1 });
    const moneyIn = panel.querySelector('[data-ctl-money]');
    const qIn = panel.querySelector('[data-ctl-item-q]');
    const wearSel = panel.querySelector('[data-ctl-wear]');
    const stChk = panel.querySelector('[data-ctl-st]');
    const qtyIn = panel.querySelector('[data-ctl-qty]');
    const luckIn = panel.querySelector('[data-ctl-luck]');
    const chInputs = [...panel.querySelectorAll('[data-ctl-ch]')];
    const run = async (btn, op, payload, label) => {
      if (btn && btn.disabled) return;
      if (btn) btn.disabled = true;
      try { await devSendCommand(pid, op, payload, label); } finally { if (btn) btn.disabled = false; }
    };
    const readNum = el => {
      const raw = String(el && el.value != null ? el.value : '').trim().replace(',', '.');
      if (raw === '') return null;
      const v = Number(raw);
      return isFinite(v) ? v : NaN;
    };

    panel.querySelectorAll('[data-cmd-prime]').forEach(b => b.onclick = () => {
      const tier = Math.max(0, Math.min(2, Number(b.dataset.cmdPrime) || 0));
      const label = tier === 0 ? 'Снять статус Prime' : 'Выдать статус ' + (tier === 2 ? 'PRIME ELITE' : 'PRIME');
      if (tier === 0 && !confirm('Снять статус Prime / Prime Elite у игрока ID ' + pid + '?\n\nВместе со статусом пропадут Prime-задания, бонусы, косметика и медали Prime.')) return;
      run(b, 'prime', { tier }, label);
    });
    panel.querySelectorAll('[data-cmd-money]').forEach(b => b.onclick = () => {
      const mode = b.dataset.cmdMoney;
      const v = readNum(moneyIn);
      if (v == null) { toast('Укажи сумму', 'Сколько денег выдать или забрать?', 'bad'); if (moneyIn) moneyIn.focus(); return; }
      if (!isFinite(v) || v < 0) { toast('Неверная сумма', '', 'bad'); return; }
      const amount = Math.round(v);
      if (mode === 'add') {
        if (!amount) { toast('Укажи сумму', '', 'bad'); return; }
        run(b, 'money', { mode: 'add', amount }, 'Выдать ' + fmtMoney(amount));
      } else if (mode === 'take') {
        if (!amount) { toast('Укажи сумму', '', 'bad'); return; }
        run(b, 'money', { mode: 'add', amount: -amount }, 'Забрать ' + fmtMoney(amount));
      } else {
        run(b, 'money', { mode: 'set', amount }, 'Установить баланс ' + fmtMoney(amount));
      }
    });

    const idIn = panel.querySelector('[data-ctl-newid]');
    const idBtn = panel.querySelector('[data-cmd-id]');
    if (idBtn) idBtn.onclick = () => {
      const v = String(idIn && idIn.value || '').replace(/\D/g, '').slice(0, 6);
      if (idIn) idIn.value = v;
      if (!/^\d{6}$/.test(v)) { toast('Неверный ID', 'Нужен номер из 6 цифр, например 000001', 'bad'); if (idIn) idIn.focus(); return; }
      if (v === pid) { toast('ID не изменился', 'У игрока уже ' + v, 'info'); return; }
      const busy = (devUI.players || []).some(x => x && x.id === v && x.id !== pid);
      if (busy && !confirm('ID ' + v + ' уже есть у другого игрока в списке. Всё равно сменить ID ' + pid + ' → ' + v + '?')) return;
      if (!confirm('Сменить ID игроку ' + pid + ' на ' + v + '?\n\nКоманда применится, когда его игра выйдет на связь (если это ты — сразу).')) return;
      run(idBtn, 'id', { newId: v }, 'Сменить ID: ' + pid + ' → ' + v);
    };

    const readChances = () => {
      const chances = {};
      chInputs.forEach(inp => {
        const v = readNum(inp);
        if (v == null || !isFinite(v)) return;
        chances[inp.dataset.ctlCh] = Math.max(0, Math.min(100, Math.round(v * 10) / 10));
      });
      const payload = {};
      if (Object.keys(chances).length) payload.chances = chances;
      const lv = readNum(luckIn);
      if (lv != null && isFinite(lv)) payload.luck = Math.max(0, Math.min(100, Math.round(lv)));
      return payload;
    };
    panel.querySelectorAll('[data-ctl-fill]').forEach(b => b.onclick = () => {
      const kind = b.dataset.ctlFill;
      if (kind === 'mine') {
        const ad = G.state.admin || {};
        const base = adminBasePct();
        chInputs.forEach(inp => {
          const r = inp.dataset.ctlCh;
          const v = ad.chances && ad.chances[r] != null && isFinite(Number(ad.chances[r])) ? Number(ad.chances[r]) : (base[r] != null ? base[r] : 0);
          inp.value = adminFmtW(v);
        });
        if (luckIn) luckIn.value = String(ad.luck != null ? ad.luck : 0);
        toast('Подставлены твои шансы', 'Нажми «Отправить шансы», чтобы применить их к игроку', 'gold');
      } else if (kind === 'even') {
        chInputs.forEach(inp => { inp.value = '20'; });
        if (luckIn) luckIn.value = '0';
      } else if (kind === 'rare') {
        chInputs.forEach(inp => { inp.value = inp.dataset.ctlCh === 'extraordinary' ? '100' : '0'; });
        if (luckIn) luckIn.value = '0';
      }
    });
    const chSend = panel.querySelector('[data-cmd-chances="send"]');
    if (chSend) chSend.onclick = () => {
      const payload = readChances();
      if (!payload.chances && payload.luck == null) { toast('Укажи шансы', 'Заполни хотя бы одно поле', 'bad'); return; }
      run(chSend, 'chances', payload, 'Шансы и удача игрока');
    };
    const chReset = panel.querySelector('[data-cmd-chances="reset"]');
    if (chReset) chReset.onclick = () => run(chReset, 'chances', { reset: true }, 'Сброс шансов к базовым');

    if (qIn) qIn.oninput = () => { gs.q = qIn.value; renderDevGiveList(pid, qIn.value); };
    if (wearSel) wearSel.onchange = () => { gs.wear = wearSel.value; };
    if (stChk) stChk.onchange = () => { gs.st = !!stChk.checked; };
    if (qtyIn) qtyIn.oninput = () => { gs.qty = Math.max(1, Math.min(99, Math.round(Number(qtyIn.value) || 1))); };
    panel.querySelectorAll('[data-cmd-item]').forEach(b => b.onclick = () => {
      const act = b.dataset.cmdItem;
      const it = gs.itemId && G.items.get(gs.itemId);
      if (!it) { toast('Выбери предмет', 'Нажми на предмет в списке выше', 'bad'); return; }
      if (isWinterExclusive(it)) { toast('Недоступно', 'Зимние скины из «Новогоднего рейда» не выдаются', 'bad'); return; }
      const qty = Math.max(1, Math.min(99, Math.round(Number(qtyIn && qtyIn.value) || 1)));
      gs.qty = qty;
      const wear = wearSel ? wearSel.value : '';
      if (act === 'give' && !wear) { toast('Выбери качество (износ)', 'Например, FN · Прямо с завода', 'bad'); if (wearSel) wearSel.focus(); return; }
      const payload = { act, itemId: it.id, qty, wear: wear || null, st: !!(stChk && stChk.checked) };
      run(b, 'item', payload, (act === 'give' ? 'Выдать: ' : 'Забрать: ') + it.w + ' | ' + it.s);
    });
    const otherKind = panel.querySelector('[data-ctl-other-kind]');
    const otherSel = panel.querySelector('[data-ctl-other-id]');
    const otherQty = panel.querySelector('[data-ctl-other-qty]');
    if (otherKind && otherSel) otherKind.onchange = () => { otherSel.innerHTML = devOtherListHtml(otherKind.value); };
    panel.querySelectorAll('[data-cmd-other]').forEach(b => b.onclick = () => {
      const kind = otherKind ? otherKind.value : '';
      const id = otherSel ? otherSel.value : '';
      if (!kind || !id) { toast('Выбери предмет', '', 'bad'); return; }
      const qty = Math.max(1, Math.min(999, Math.round(Number(otherQty && otherQty.value) || 1)));
      const info = devExtraInfo(kind, id);
      const act = b.dataset.cmdOther;
      run(b, 'item', { act, kind, itemId: id, qty }, (act === 'give' ? 'Выдать: ' : 'Забрать: ') + (info ? info.name : id));
    });
    /* профиль, уровень, статы, косметика, ограничения, трейды, сброс, уведомления, настройки */
    const val = sel => String((panel.querySelector(sel) || {}).value || '').trim();
    const profBtn = panel.querySelector('[data-cmd-profile]');
    if (profBtn) profBtn.onclick = () => {
      const payload = {};
      const name = val('[data-ctl-prof-name]');
      const title = val('[data-ctl-prof-title]');
      const av = val('[data-ctl-prof-av]');
      const frame = val('[data-ctl-prof-frame]');
      const wall = val('[data-ctl-prof-wall]');
      const medalsRaw = val('[data-ctl-prof-medals]');
      if (name) payload.name = name;
      if (title) payload.title = title;
      if (av) payload.av = av;
      if (frame) payload.frame = frame;
      if (wall) payload.wall = wall;
      if (medalsRaw === '-') payload.medals = [];
      else if (medalsRaw) payload.medals = medalsRaw.split(',').map(x => x.trim()).filter(Boolean).slice(0, 5);
      if (!Object.keys(payload).length) { toast('Пусто', 'Заполни хотя бы одно поле профиля', 'bad'); return; }
      run(profBtn, 'profile', payload, 'Профиль игрока');
    };
    const lvlBtn = panel.querySelector('[data-cmd-level]');
    if (lvlBtn) lvlBtn.onclick = () => {
      const payload = {};
      const lv = readNum(panel.querySelector('[data-ctl-level]'));
      const xp = readNum(panel.querySelector('[data-ctl-xp]'));
      if (lv == null && xp == null) { toast('Пусто', 'Укажи уровень или XP', 'bad'); return; }
      if (lv != null) {
        if (!isFinite(lv) || lv < 1 || lv > 999) { toast('Неверный уровень', 'От 1 до 999', 'bad'); return; }
        payload.level = Math.round(lv);
      }
      if (xp != null) {
        if (!isFinite(xp) || xp < 0) { toast('Неверный XP', '', 'bad'); return; }
        payload.xp = Math.round(xp);
      }
      run(lvlBtn, 'level', payload, 'Уровень/XP игрока');
    };
    const statsBtn = panel.querySelector('[data-cmd-stats]');
    if (statsBtn) statsBtn.onclick = () => {
      const fields = {};
      panel.querySelectorAll('[data-ctl-stat]').forEach(inp => {
        const v = readNum(inp);
        if (v == null) return;
        if (!isFinite(v) || v < 0) return;
        fields[inp.dataset.ctlStat] = Math.round(v);
      });
      if (!Object.keys(fields).length) { toast('Пусто', 'Заполни хотя бы один стат', 'bad'); return; }
      run(statsBtn, 'stats', { fields }, 'Статы игрока');
    };
    panel.querySelectorAll('[data-cmd-cos]').forEach(b => b.onclick = () => {
      const [kind, rev] = String(b.dataset.cmdCos || 'all:0').split(':');
      run(b, 'cosmetics', { kind, revoke: rev === '1' }, (rev === '1' ? 'Снять косметику: ' : 'Открыть косметику: ') + kind);
    });
    panel.querySelectorAll('[data-cmd-bound]').forEach(b => b.onclick = () => {
      const action = b.dataset.cmdBound;
      const labels = { clear: 'Снять ограничения админа', money: 'Все деньги — админские', all: 'Всё имущество — админское' };
      if (action !== 'clear' && !confirm(labels[action] + '?\n\nОграниченные предметы и деньги нельзя передавать в трейдах.')) return;
      run(b, 'bound', { action }, labels[action] || action);
    });
    panel.querySelectorAll('[data-cmd-trade]').forEach(b => b.onclick = () => {
      const act = b.dataset.cmdTrade;
      const reason = val('[data-ctl-trade-reason]');
      if (act === 'ban') run(b, 'trade', { banned: true, reason: reason || 'Запрет администратора' }, 'Запретить трейды' + (reason ? ': ' + reason : ''));
      else if (act === 'allow') run(b, 'trade', { banned: false }, 'Разрешить трейды');
      else if (act === 'clear') { if (!confirm('Очистить историю трейдов игрока? Это не откатит уже переданные предметы, но позволит повторно применить те же сделки.')) return; run(b, 'trade', { clearHistory: true }, 'Очистить историю трейдов'); }
    });
    const notifyBtn = panel.querySelector('[data-cmd-notify]');
    if (notifyBtn) notifyBtn.onclick = () => {
      const title = val('[data-ctl-notify-title]');
      const sub = val('[data-ctl-notify-sub]');
      if (!title) { toast('Укажи заголовок', '', 'bad'); return; }
      run(notifyBtn, 'notify', { title, sub }, 'Уведомление: ' + title);
    };
    const resetBtn = panel.querySelector('[data-cmd-reset]');
    if (resetBtn) resetBtn.onclick = () => {
      const what = val('[data-ctl-reset]') || 'inventory';
      const names = { inventory: 'инвентарь', stocks: 'кейсы/ключи/контейнеры/агенты/музыка', orders: 'заявки', market: 'цены рынка', cosmetics: 'косметику', all: 'ВСЁ: инвентарь, стоки, заявки, рынок, косметику и ДЕНЬГИ' };
      if (!confirm('Сбросить ' + (names[what] || what) + ' у игрока ID ' + pid + '?')) return;
      run(resetBtn, 'reset', { what }, 'Сброс: ' + (names[what] || what));
    };
    panel.querySelectorAll('[data-cmd-set]').forEach(b => b.onclick = () => {
      const [k, v] = String(b.dataset.cmdSet || '').split(':');
      const payload = {};
      payload[k] = v === '1';
      run(b, 'settings', { settings: payload }, 'Настройка: ' + k + ' = ' + (v === '1' ? 'вкл' : 'выкл'));
    });
    renderDevGiveList(pid, gs.q || '');
  });
}

async function loadDevPlayers(force) {
  const list = document.querySelector('#dev-players-list');
  const status = document.querySelector('#dev-pl-status');
  if (!list) return;
  const O = window.GameOnline;
  if (!O || !O.fetchBoard) { list.innerHTML = `<div class="muted dev-empty">Модуль рейтинга недоступен</div>`; return; }
  if (devUI.playersBusy) return;
  devUI.playersBusy = true;
  if (status) status.textContent = 'Загружаю рейтинг…';
  if (!devUI.playersLoaded) list.innerHTML = `<div class="muted dev-empty">Загружаю игроков из релеев…</div>`;
  let res;
  try { res = await O.fetchBoard({ force: true }); } catch (e) { res = { entries: [], online: false, error: String(e && e.message || e) }; }
  devUI.playersBusy = false;
  if (!document.querySelector('#dev-players-list')) return;
  const all = res.entries || [];
  const real = all.filter(isRealPlayerEntry).sort((a, b) => (b.wealth || 0) - (a.wealth || 0));
  devUI.players = real;
  devUI.playersHidden = Math.max(0, all.length - real.length);
  devUI.playersLoaded = true;
  devUI.playersOnline = !!res.online;
  devUI.playersAt = Date.now();
  const hidden = devUI.playersHidden;
  const tail = hidden ? ` · скрыто служебных/пустых: ${hidden}` : '';
  if (status) status.textContent = res.online ? `Игроков: ${real.length}${tail} · онлайн` : `Нет сети · показан кэш (${real.length}${tail})`;
  renderDevPlayersList();
  renderDevPromoList();
  devRefreshIdPicks();
}

function devPlayerPub(id) {
  const p = (devUI.players || []).find(x => x && x.id === id);
  return p && /^[0-9a-f]{64}$/.test(String(p.pub || '')) ? String(p.pub) : '';
}

async function devGrantAccess(toId, mode) {
  const O = window.GameOnline;
  const id = String(toId || '').trim();
  mode = ACCESS_MODE_LABELS[String(mode || '')] ? String(mode) : (ACCESS_MODE_LABELS[devUI.accMode] ? devUI.accMode : 'admin');
  if (!/^\d{6}$/.test(id)) { toast('Неверный ID', 'ID игрока — 6 цифр', 'bad'); return false; }
  if (!adminHasDevFns()) { toast('Только для версии разработчика или Dev-доступа', '', 'bad'); return false; }
  const pub = devPlayerPub(id);
  if (mode !== 'admin' && pub && adminIsDev() && O && O.publishDelegation) {
    try { await O.publishDelegation(id, pub, true, mode); } catch (e) {}
  }
  const label = ACCESS_MODE_LABELS[mode] || 'Простая админка';
  const ok = await devSendCommand(id, 'access', { mode, once: mode === 'dev_once', pub }, 'Доступ: ' + label);
  if (ok) {
    try {
      toast('Доступ выдан', label + ' · ID ' + id + (mode !== 'admin' && !pub ? ' · Dev подтвердится, когда игрок откроет админку' : ''), 'gold');
    } catch (e) {}
  }
  return ok;
}

async function devRevokeAccess(toId) {
  const O = window.GameOnline;
  const id = String(toId || '').trim();
  if (!/^\d{6}$/.test(id)) { toast('Неверный ID', 'ID игрока — 6 цифр', 'bad'); return false; }
  if (!adminHasDevFns()) { toast('Только для версии разработчика или Dev-доступа', '', 'bad'); return false; }
  const pub = devPlayerPub(id);
  if (pub && adminIsDev() && O && O.publishDelegation) {
    try { await O.publishDelegation(id, pub, false, 'admin'); } catch (e) {}
  }
  const ok = await devSendCommand(id, 'access', { revoke: true }, 'Отзыв доступа');
  if (ok) { try { toast('Доступ забран', 'ID ' + id + ' больше не администратор', 'gold'); } catch (e) {} }
  return ok;
}

/* подтверждение делегаций Dev-функций: разработчик открыл панель — запросы
   игроков с выданным Dev-доступом подтверждаются автоматически, а отозванные — снимаются */
async function approveDelegations(force) {
  if (!adminIsDev()) return;
  const O = window.GameOnline;
  if (!O || !O.fetchDelegations || !O.publishDelegation) return;
  if (devUI.delegBusy) return;
  if (!force && Date.now() - devUI.delegAt < 12000) return;
  devUI.delegBusy = true; devUI.delegAt = Date.now();
  let res = null;
  try { res = await O.fetchDelegations(); } catch (e) { res = null; }
  devUI.delegBusy = false;
  if (!res || !res.online) return;
  const acc = devAccessMap();
  const delegs = res.delegs || [];
  const reqs = res.reqs || [];
  const reqByTo = new Map(reqs.map(r => [r.to, r]));
  const curByTo = new Map(delegs.map(d => [d.to, d]));
  const jobs = [];
  /* подтвердить запросы игроков с Dev-доступом */
  for (const r of reqs) {
    const a = acc[r.to];
    if (!a) continue;
    const needDev = a.mode === 'admin_dev' || a.mode === 'dev_once' || a.mode === 'dev_only';
    if (!needDev) continue;
    const cur = curByTo.get(r.to);
    if (cur && cur.active && cur.pub === r.pub && cur.at >= r.at) continue;
    jobs.push(() => O.publishDelegation(r.to, r.pub, true, a.mode));
  }
  /* снять делегацию у тех, кому доступ забран или выдан только admin */
  for (const d of delegs) {
    if (!d.active) continue;
    const a = acc[d.to];
    const needDev = a && (a.mode === 'admin_dev' || a.mode === 'dev_once' || a.mode === 'dev_only');
    if (needDev) continue;
    /* если есть свежий запрос — его обработает ветка выше; иначе отзываем */
    const r = reqByTo.get(d.to);
    if (r && acc[r.to]) continue;
    jobs.push(() => O.publishDelegation(d.to, d.pub, false, 'admin'));
  }
  for (const job of jobs.slice(0, 8)) {
    try { await job(); } catch (e) {}
  }
}

function bindDevCards() {
  const O = window.GameOnline;
  bindPromoCard();
  const codeIn = document.querySelector('#dev-code-val');
  const toIn = document.querySelector('#dev-code-to');
  const sendBtn = document.querySelector('#dev-code-send');
  const errBox = document.querySelector('#dev-code-err');
  const resBox = document.querySelector('#dev-code-result');
  if (codeIn) {
    codeIn.oninput = () => {
      codeIn.value = grantCodeInputFmt(codeIn.value);
      if (errBox) errBox.textContent = '';
    };
  }
  if (toIn) {
    toIn.oninput = () => { toIn.value = String(toIn.value || '').replace(/\D/g, '').slice(0, 6); };
  }
  devBindIdPicker(toIn);
  devBindIdPicker(document.querySelector('#dev-acc-to'));
  devBindIdPicker(document.querySelector('#dev-promo-to'));
  devBindIdPicker(document.querySelector('#dev-promo-many'));

  /* доступ по ID без кода: тип доступа + «Выдать» / «Забрать» */
  const accIn = document.querySelector('#dev-acc-to');
  const accGive = document.querySelector('#dev-acc-give');
  const accRevoke = document.querySelector('#dev-acc-revoke');
  const accSeg = document.querySelector('#dev-acc-mode');
  if (accIn) accIn.oninput = () => { accIn.value = String(accIn.value || '').replace(/\D/g, '').slice(0, 6); };
  const paintAccMode = () => {
    if (!accSeg) return;
    accSeg.querySelectorAll('[data-dev-acc-mode]').forEach(b => {
      const on = b.dataset.devAccMode === devUI.accMode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };
  if (accSeg) {
    paintAccMode();
    accSeg.querySelectorAll('[data-dev-acc-mode]').forEach(b => b.onclick = () => {
      if (!ACCESS_MODE_LABELS[b.dataset.devAccMode]) return;
      devUI.accMode = b.dataset.devAccMode;
      paintAccMode();
      try { if (document.querySelector('#dev-players-list')) renderDevPlayersList(); } catch (e) {}
      try { Audio2.click(); } catch (e) {}
    });
  }
  const accId = () => String(accIn && accIn.value || '').replace(/\D/g, '').slice(0, 6);
  if (accGive) accGive.onclick = async () => {
    const id = accId();
    if (!/^\d{6}$/.test(id)) { toast('Неверный ID', 'ID игрока — 6 цифр (например, 000001)', 'bad'); if (accIn) { try { accIn.focus(); } catch (e) {} } return; }
    if (devUI.accBusy) return;
    devUI.accBusy = true;
    const old = accGive.textContent; accGive.disabled = true; accGive.textContent = 'Отправляю…';
    try { await devGrantAccess(id, devUI.accMode); } catch (e) {}
    devUI.accBusy = false;
    if (accGive.isConnected) { accGive.disabled = false; accGive.textContent = old; }
  };
  if (accRevoke) accRevoke.onclick = async () => {
    const id = accId();
    if (!/^\d{6}$/.test(id)) { toast('Неверный ID', 'ID игрока — 6 цифр (например, 000001)', 'bad'); if (accIn) { try { accIn.focus(); } catch (e) {} } return; }
    if (devUI.accBusy) return;
    devUI.accBusy = true;
    const old = accRevoke.textContent; accRevoke.disabled = true; accRevoke.textContent = 'Отправляю…';
    try { await devRevokeAccess(id); } catch (e) {}
    devUI.accBusy = false;
    if (accRevoke.isConnected) { accRevoke.disabled = false; accRevoke.textContent = old; }
  };
  const codeModeIn = document.querySelector('#dev-code-mode');
  const newBtn = document.querySelector('#dev-code-new');
  if (newBtn) newBtn.onclick = () => {
    if (!O || !O.genGrantCode) return;
    if (codeIn) codeIn.value = O.genGrantCode();
    if (errBox) errBox.textContent = '';
    if (resBox) resBox.innerHTML = '';
  };
  if (sendBtn) sendBtn.onclick = async () => {
    if (!O || !O.publishGrant || !O.genGrantCode) { if (errBox) errBox.textContent = 'Модуль доступа недоступен'; return; }
    if (!adminIsDev() && !adminDevReady()) {
      try { ensureDevDelegation(true); } catch (e) {}
      if (errBox) errBox.textContent = 'Dev-функции ещё не подтверждены разработчиком';
      return;
    }
    const typed = codeIn && codeIn.value.trim();
    let code = typed ? ((O.normGrantCode && O.normGrantCode(typed)) || '') : O.genGrantCode();
    if (!typed && codeIn) codeIn.value = code;
    if (!code) { if (errBox) errBox.textContent = 'Код доступа должен быть в формате xxxx-xxxx (A–Z, 0–9)'; return; }
    const to = String(toIn && toIn.value || '').trim();
    if (to && !/^\d{6}$/.test(to)) { if (errBox) errBox.textContent = 'ID игрока — 6 цифр (например, 000001)'; return; }
    const codeMode = (codeModeIn && ACCESS_MODE_LABELS[codeModeIn.value]) ? codeModeIn.value : 'admin';
    if ((devUI.grants || []).some(g => g.code === code)) {
      if (errBox) errBox.textContent = 'Такой код уже есть в списке — нажми «Новый код»';
      return;
    }
    if (errBox) errBox.textContent = '';
    if (resBox) resBox.innerHTML = '';
    sendBtn.disabled = true; sendBtn.textContent = 'Отправляю…';
    let res;
    try { res = await O.publishGrant(code, to, { mode: codeMode }); } catch (e) { res = { ok: false, error: String(e && e.message || e) }; }
    sendBtn.disabled = false; sendBtn.textContent = 'Создать и выдать';
    if (!res || !res.ok) {
      if (errBox) errBox.textContent = (res && res.error) || 'Не удалось отправить код';
      return;
    }
    const doneCode = res.code || code;
    const doneMode = ACCESS_MODE_LABELS[res.mode || codeMode] || ACCESS_MODE_LABELS.admin;
    Audio2.chime();
    toast('Код выдан', doneCode + (to ? ' для ID ' + to : ' (любой игрок)') + ' · ' + doneMode, 'gold');
    if (codeIn) codeIn.value = O.genGrantCode();
    if (toIn) toIn.value = '';
    if (resBox) {
      resBox.innerHTML = `<div class="dev-code-ok"><span>Код опубликован${to ? ` для ID <b>${adminEsc(to)}</b> — активируется сам при открытии админки` : ' — любой игрок может активировать его один раз'} · <b>${adminEsc(doneMode)}</b>:</span><b>${adminEsc(doneCode)}</b><button class="btn ghost small" data-copy-code="${adminEsc(doneCode)}">Скопировать код</button></div>`;
      const cp = resBox.querySelector('[data-copy-code]');
      if (cp) cp.onclick = () => copyToClipboard(doneCode, 'Код скопирован');
    }
    devUI.grants = [{ code: doneCode, to, at: res.at || Date.now(), mode: res.mode || codeMode }].concat((devUI.grants || []).filter(g => g.code !== doneCode));
    renderDevGrantsList();
    loadDevGrants(true);
  };
  const gRef = document.querySelector('#dev-codes-refresh');
  if (gRef) gRef.onclick = () => loadDevGrants(true);
  const pRef = document.querySelector('#dev-pl-refresh');
  if (pRef) pRef.onclick = () => loadDevPlayers(true);
  const pQ = document.querySelector('#dev-pl-q');
  if (pQ) {
    pQ.value = devUI.playersQ || '';
    pQ.oninput = () => { devUI.playersQ = pQ.value; renderDevPlayersList(); };
  }
  const cRef = document.querySelector('#dev-cmds-refresh');
  if (cRef) cRef.onclick = () => loadDevCommands();

  if (devUI.grants) renderDevGrantsList(); else loadDevGrants();
  if (devUI.playersLoaded) renderDevPlayersList(); else loadDevPlayers();
  if (devUI.cmds) renderDevCmdLog(); else if (!devUI.cmdsBusy) loadDevCommands();
  if (devUI.promos) renderDevPromoList(); else loadDevPromos();
  if (devUI.grants && !devUI.grantsBusy && Date.now() - devUI.grantsAt > 30000) loadDevGrants(true);
  if (devUI.playersLoaded && !devUI.playersBusy && Date.now() - devUI.playersAt > 45000) loadDevPlayers(true);
  if (devUI.cmds && !devUI.cmdsBusy && Date.now() - devUI.cmdsAt > 30000) loadDevCommands();
  if (devUI.promos && !devUI.promosBusy && Date.now() - devUI.promosAt > 30000) loadDevPromos(true);
  try { approveDelegations(false); } catch (e) {}
}

/* ---------- админка: быстрый переход и обучение ---------- */
function adminNavHtml(devFns, simple) {
  const chips = [];
  if (devFns) {
    chips.push(['dev-codes-card', 'Коды']);
    chips.push(['dev-promo-card', 'Промокоды']);
    chips.push(['dev-players-card', 'Игроки']);
  }
  if (simple !== false) [
    ['adm-chances', 'Шансы'], ['adm-give', 'Выдача'], ['adm-money', 'Деньги'], ['adm-level', 'Уровень'],
    ['adm-cases', 'Кейсы'], ['adm-cont', 'Контейнеры'], ['adm-agents', 'Агенты'], ['adm-music', 'Музыка'],
    ['adm-stk', 'Стикеры'], ['adm-profile', 'Профиль'], ['adm-import', 'Импорт'], ['adm-service', 'Сервис'],
  ].forEach(x => chips.push(x));
  return `<div class="adm-nav" id="adm-nav">
    <div class="adm-nav-chips">
      <span class="adm-nav-lbl">Перейти:</span>
      ${chips.map(([id, label]) => `<button type="button" class="adm-nav-chip${id === 'dev-promo-card' ? ' hot' : ''}" data-adm-jump="${id}">${label}</button>`).join('')}
    </div>
    <button type="button" class="adm-nav-tour" id="adm-tour-start" title="Показать обучение по админке ещё раз">
      <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm1.8-6.2l-.9.9c-.7.7-1.1 1.3-1.1 2.3h-2v-.5c0-1 .4-1.9 1.1-2.6l1.2-1.2c.4-.4.6-.9.6-1.4a2 2 0 0 0-4 0H7a4 4 0 1 1 8 0c0 .9-.4 1.7-.9 2.5z"/></svg>
      Обучение
    </button>
  </div>`;
}

function bindAdminNav() {
  const nav = document.querySelector('#p-admin #adm-nav');
  if (!nav) return;
  nav.querySelectorAll('[data-adm-jump]').forEach(b => {
    b.onclick = () => {
      if (adminTour.on) return;
      const el = document.getElementById(b.dataset.admJump);
      if (!el) return;
      try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
      el.classList.remove('adm-flash');
      void el.offsetWidth;
      el.classList.add('adm-flash');
      clearTimeout(el._admFlashT);
      el._admFlashT = setTimeout(() => el.classList.remove('adm-flash'), 1700);
      try { Audio2.click(); } catch (e) {}
    };
  });
  const tourBtn = nav.querySelector('#adm-tour-start');
  if (tourBtn) tourBtn.onclick = () => startAdminTour();
}

const ADMIN_TOUR_KEY = 'cs2_adm_tour_v1';
let adminTour = { on: false, i: 0, steps: [], el: null };
let adminTourKeyBound = false;

function adminTourSeen() {
  try { return localStorage.getItem(ADMIN_TOUR_KEY) === '1'; } catch (e) { return true; }
}
function adminTourSetSeen() {
  try { localStorage.setItem(ADMIN_TOUR_KEY, '1'); } catch (e) {}
}

function adminTourSteps() {
  const dev = adminHasDevFns();
  const simple = adminHasAdminPanel();
  const steps = [
    { sel: '.adm-nav', top: true, title: 'Быстрый переход', text: 'Панель сверху всегда под рукой: нажми на чип, чтобы сразу перейти к нужному разделу и подсветить его. Кнопка «Обучение» запускает этот тур заново.' },
  ];
  if (dev) steps.push(
    { sel: '#dev-codes-card', title: 'Доступы и коды', text: 'Выбери ID игрока и нажми <b>«Выдать»</b> — доступ придёт сразу, без кода: простая админка, админка + Dev, Dev на один раз или только Dev-функции. <b>«Забрать»</b> отзывает доступ. Код <b>xxxx-xxxx</b> тоже работает и открывает доступ выбранного типа.' },
    { sel: '#dev-promo-card', title: 'Промокоды', text: 'Создавай промокоды с наградами (деньги, Gold Pass, предмет, кейсы и другое). Выбери, кому выдать: <b>одному</b> игроку, <b>нескольким</b> сразу или <b>всем</b>. Для общего кода выбери «одноразовый» или «многоразовый» и число активаций. Внизу — список кодов и кто их активировал.' },
    { sel: '#dev-players-card', title: 'Игроки и команды', text: 'Все игроки из рейтинга: открой «Управление», чтобы выдать или забрать деньги и предметы, выдать статус Prime / Prime Elite, настроить шансы, или нажми «Заблокировать» / «Разблокировать». Здесь же — журнал команд.' },
  );
  if (simple) steps.push(
    { sel: '#adm-chances', title: 'Шансы, выдача и наклейки', text: 'Меняй вес редкости и удачу — эффективные проценты пересчитываются сразу. Ниже — выдача любого скина с износом и StatTrak™, ещё ниже — наклейки.' },
    { sel: (window.matchMedia && window.matchMedia('(max-width:1300px)').matches) ? '#adm-money' : '.admin-mini-grid', title: 'Деньги, предметы и профиль', text: 'Восемь компактных карточек: баланс и уровень, имя и ID, импорт сохранения, выдача кейсов, контейнеров, агентов и музыки. Всё применяется сразу.' },
    { sel: '#adm-service', title: 'Сервис и разблокировки', text: 'Массовые разблокировки, сброс рынка, экспорт сейва и полный сброс. Обучение можно запустить снова кнопкой «Обучение» вверху.' },
  );
  return steps;
}

function adminTourEnsureDom() {
  let box = document.querySelector('#adm-tour-box');
  if (box) return box;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="adm-tour-catch" id="adm-tour-catch"></div>
    <div class="adm-tour" id="adm-tour-box" role="dialog" aria-modal="true" aria-labelledby="adm-tour-title">
      <div class="adm-tour-top"><span class="adm-tour-step" id="adm-tour-step"></span><span class="adm-tour-dots" id="adm-tour-dots"></span></div>
      <b class="adm-tour-title" id="adm-tour-title"></b>
      <p class="adm-tour-text" id="adm-tour-text"></p>
      <div class="adm-tour-btns">
        <button type="button" class="btn ghost small" id="adm-tour-skip">Пропустить</button>
        <span class="adm-tour-sp"></span>
        <button type="button" class="btn ghost small" id="adm-tour-prev">Назад</button>
        <button type="button" class="btn primary small" id="adm-tour-next">Далее</button>
      </div>
    </div>`;
  while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  box = document.querySelector('#adm-tour-box');
  box.querySelector('#adm-tour-skip').onclick = () => adminTourClose(true);
  box.querySelector('#adm-tour-prev').onclick = () => {
    if (adminTour.i > 0) { adminTour.i--; renderAdminTourStep(); }
  };
  box.querySelector('#adm-tour-next').onclick = () => {
    if (adminTour.i >= adminTour.steps.length - 1) adminTourClose(true);
    else { adminTour.i++; renderAdminTourStep(); }
  };
  if (!adminTourKeyBound) {
    adminTourKeyBound = true;
    document.addEventListener('keydown', e => {
      if (!adminTour.on) return;
      if (e.key === 'Escape') { e.preventDefault(); adminTourClose(true); }
      else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (adminTour.i < adminTour.steps.length - 1) { adminTour.i++; renderAdminTourStep(); }
        else adminTourClose(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (adminTour.i > 0) { adminTour.i--; renderAdminTourStep(); }
      }
    });
  }
  return box;
}

function startAdminTour() {
  if (currentPage !== 'admin' || !adminHasAccess()) return;
  if (gameTour.on) gameTourClose(false);
  const steps = adminTourSteps();
  if (!steps.length) return;
  adminTour.on = true;
  adminTour.i = 0;
  adminTour.steps = steps;
  adminTour.el = null;
  adminTourEnsureDom();
  document.body.classList.add('adm-tour-on');
  renderAdminTourStep();
}

function renderAdminTourStep() {
  if (!adminTour.on) return;
  const steps = adminTour.steps || [];
  if (!steps.length) { adminTourClose(true); return; }
  if (adminTour.i < 0) adminTour.i = 0;
  if (adminTour.i >= steps.length) { adminTourClose(true); return; }
  const step = steps[adminTour.i];
  let el = document.querySelector(step.sel);
  if (!el) {
    /* цели нет в этой сборке — переходим к следующему шагу */
    if (adminTour.i < steps.length - 1) { adminTour.i++; renderAdminTourStep(); }
    else adminTourClose(true);
    return;
  }
  if (adminTour.el && adminTour.el !== el) adminTour.el.classList.remove('adm-tour-target');
  adminTour.el = el;
  el.classList.remove('adm-flash');
  el.classList.add('adm-tour-target');
  const content = document.querySelector('#content');
  if (step.top && content) {
    try { content.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { content.scrollTop = 0; }
  } else {
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }
  const box = document.querySelector('#adm-tour-box');
  if (!box) return;
  box.classList.add('on');
  const catchEl = document.querySelector('#adm-tour-catch');
  if (catchEl) catchEl.classList.add('on');
  const stepEl = box.querySelector('#adm-tour-step');
  const dotsEl = box.querySelector('#adm-tour-dots');
  const titleEl = box.querySelector('#adm-tour-title');
  const textEl = box.querySelector('#adm-tour-text');
  const prevBtn = box.querySelector('#adm-tour-prev');
  const nextBtn = box.querySelector('#adm-tour-next');
  if (stepEl) stepEl.textContent = `Шаг ${adminTour.i + 1} из ${steps.length}`;
  if (dotsEl) dotsEl.innerHTML = steps.map((_, k) => `<i class="${k === adminTour.i ? 'on' : (k < adminTour.i ? 'done' : '')}"></i>`).join('');
  if (titleEl) titleEl.textContent = step.title;
  if (textEl) textEl.innerHTML = step.text;
  if (prevBtn) prevBtn.disabled = adminTour.i === 0;
  if (nextBtn) nextBtn.textContent = adminTour.i === steps.length - 1 ? 'Готово' : 'Далее';
}

function adminTourClose(save) {
  if (adminTour.el) {
    try { adminTour.el.classList.remove('adm-tour-target'); } catch (e) {}
  }
  adminTour.el = null;
  adminTour.on = false;
  adminTour.i = 0;
  adminTour.steps = [];
  document.body.classList.remove('adm-tour-on');
  const box = document.querySelector('#adm-tour-box');
  if (box) box.classList.remove('on');
  const catchEl = document.querySelector('#adm-tour-catch');
  if (catchEl) catchEl.classList.remove('on');
  if (save) adminTourSetSeen();
}

/* ---------- обучение по самой игре (тур по разделам) ----------
   Показывает, где что находится: кейсы, рынок, инвентарь, апгрейд,
   батл-пасс, промокоды, уведомления, рейтинг, профиль и настройки.
   Админка в тур не входит — у неё своё обучение и только при доступе. */
const GAME_TOUR_KEY = 'cs2_game_tour_v1';
let gameTour = { on: false, i: 0, steps: [], el: null, timer: 0 };
let gameTourKeyBound = false;

function gameTourSeen() {
  try { return localStorage.getItem(GAME_TOUR_KEY) === '1'; } catch (e) { return true; }
}
function gameTourSetSeen() {
  try { localStorage.setItem(GAME_TOUR_KEY, '1'); } catch (e) {}
}

function gameTourSteps() {
  return [
    { page: 'home', sel: '#p-home .hero', top: true, title: 'Главная', text: 'Здесь твой баланс, ежедневный кейс за вход и быстрые кнопки. Кнопка «Обучение» вверху шапки запускает этот тур в любой момент.' },
    { page: 'cases', sel: '#p-cases .toolbar', top: true, title: 'Кейсы', text: 'Все кейсы CS2 с реальными ценами и честными шансами. Фильтруй и сортируй, покупай кейсы и ключи, а открывать можно по одному или сразу пачкой.' },
    { page: 'market', sel: '#p-market .toolbar', top: true, title: 'Рынок', text: 'Покупай и продавай скины по рыночным ценам, выставляй свои лоты и заявки. Здесь же видно, сколько стоит твой инвентарь.' },
    { page: 'inventory', sel: '#p-inventory .inv-head', top: true, title: 'Инвентарь', text: 'Всё, что ты выбил и купил: скины, кейсы, ключи, контейнеры, агенты, музыка и наклейки. Отсюда предметы можно продать или отправить в апгрейд.' },
    { page: 'upgrade', sel: '#p-upgrade .uga', top: true, title: 'Апгрейд, контракты и фортуна', text: 'В разделе «Игра»: апгрейд предмета на более дорогой, контракты обмена, бесплатная фортуна раз в день и задания за награды.' },
    { page: 'battlepass', sel: '#p-battlepass .bp-h', top: true, title: 'Батл-пасс и задания', text: '140 уровней батл-пасса: бесплатная дорожка и Gold Pass с премиум-наградами. Опыт капает за открытие кейсов и задания.' },
    { page: 'promos', sel: '#p-promos .promo-tab-card', top: true, title: 'Промокоды', text: 'Введи промокод из 12 символов и нажми «Активировать». Ниже — история ввода и получения: личные коды из уведомлений можно активировать одной кнопкой.' },
    { page: 'notif', sel: '#p-notif .notif-grid', top: true, title: 'Уведомления', text: 'Сюда приходят личные и общие промокоды от администратора, подарки и новости. Промокод можно активировать прямо из уведомления.' },
    { page: 'rating', sel: '#p-rating .rating-hero, #p-rating .rating-card', top: true, title: 'Рейтинг и топы', text: 'Общий рейтинг игроков по богатству и открытиям. Добавь друзей по ID из 6 цифр, чтобы видеть их в таблице, и загляни в «Топы».' },
    { page: 'profile', sel: '#p-profile .pf-hero', top: true, title: 'Профиль', text: 'Твой профиль: имя, ID, аватар, обои, рамки, медали и звания. Здесь же меняются достижения и внешний вид.' },
    { page: 'settings', sel: '#p-settings .settings-grid', top: true, title: 'Настройки', text: 'Звук, музыка, масштаб интерфейса и сброс прогресса. Кнопка «Запустить» в строке «Обучение по игре» покажет этот тур ещё раз.' },
  ];
}

function gameTourEnsureDom() {
  let box = document.querySelector('#game-tour-box');
  if (box) return box;
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="adm-tour-catch" id="game-tour-catch"></div>
    <div class="adm-tour game-tour" id="game-tour-box" role="dialog" aria-modal="true" aria-labelledby="game-tour-title">
      <div class="adm-tour-top"><span class="adm-tour-step" id="game-tour-step"></span><span class="adm-tour-dots" id="game-tour-dots"></span></div>
      <b class="adm-tour-title" id="game-tour-title"></b>
      <p class="adm-tour-text" id="game-tour-text"></p>
      <div class="adm-tour-btns">
        <button type="button" class="btn ghost small" id="game-tour-skip">Пропустить</button>
        <span class="adm-tour-sp"></span>
        <button type="button" class="btn ghost small" id="game-tour-prev">Назад</button>
        <button type="button" class="btn primary small" id="game-tour-next">Далее</button>
      </div>
    </div>`;
  while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
  box = document.querySelector('#game-tour-box');
  box.querySelector('#game-tour-skip').onclick = () => gameTourClose(true);
  box.querySelector('#game-tour-prev').onclick = () => {
    if (gameTour.i > 0) { gameTour.i--; renderGameTourStep(); }
  };
  box.querySelector('#game-tour-next').onclick = () => {
    if (gameTour.i >= gameTour.steps.length - 1) gameTourClose(true);
    else { gameTour.i++; renderGameTourStep(); }
  };
  if (!gameTourKeyBound) {
    gameTourKeyBound = true;
    document.addEventListener('keydown', e => {
      if (!gameTour.on) return;
      if (e.key === 'Escape') { e.preventDefault(); gameTourClose(true); }
      else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (gameTour.i < gameTour.steps.length - 1) { gameTour.i++; renderGameTourStep(); }
        else gameTourClose(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (gameTour.i > 0) { gameTour.i--; renderGameTourStep(); }
      }
    });
  }
  return box;
}

function gameTourTick() {
  if (!gameTour.on) return;
  const step = gameTour.steps && gameTour.steps[gameTour.i];
  if (!step) return;
  const el = document.querySelector(step.sel);
  if (!el) return;
  if (gameTour.el && gameTour.el !== el) {
    try { gameTour.el.classList.remove('game-tour-target'); } catch (e) {}
  }
  gameTour.el = el;
  if (!el.classList.contains('game-tour-target')) el.classList.add('game-tour-target');
}

function startGameTour() {
  if (isBlocked()) return;
  if (adminTour.on) adminTourClose(false);
  const steps = gameTourSteps();
  if (!steps.length) return;
  gameTour.on = true;
  gameTour.i = 0;
  gameTour.steps = steps;
  gameTour.el = null;
  gameTourEnsureDom();
  document.body.classList.add('game-tour-on');
  if (gameTour.timer) clearInterval(gameTour.timer);
  gameTour.timer = setInterval(gameTourTick, 250);
  renderGameTourStep();
  try { Audio2.click(); } catch (e) {}
}

function renderGameTourStep() {
  if (!gameTour.on) return;
  const steps = gameTour.steps || [];
  if (!steps.length) { gameTourClose(true); return; }
  if (gameTour.i < 0) gameTour.i = 0;
  if (gameTour.i >= steps.length) { gameTourClose(true); return; }
  const step = steps[gameTour.i];
  if (step.page && currentPage !== step.page) {
    try { go(step.page); } catch (e) {}
  }
  let el = document.querySelector(step.sel);
  if (!el) {
    /* цели нет в этой сборке — переходим к следующему шагу */
    if (gameTour.i < steps.length - 1) { gameTour.i++; renderGameTourStep(); }
    else gameTourClose(true);
    return;
  }
  if (gameTour.el && gameTour.el !== el) {
    try { gameTour.el.classList.remove('game-tour-target'); } catch (e) {}
  }
  gameTour.el = el;
  el.classList.remove('adm-flash');
  el.classList.add('game-tour-target');
  const content = document.querySelector('#content');
  if (step.top && content) {
    try { content.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { content.scrollTop = 0; }
  } else {
    try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
  }
  const box = document.querySelector('#game-tour-box');
  if (!box) return;
  box.classList.add('on');
  const catchEl = document.querySelector('#game-tour-catch');
  if (catchEl) catchEl.classList.add('on');
  const stepEl = box.querySelector('#game-tour-step');
  const dotsEl = box.querySelector('#game-tour-dots');
  const titleEl = box.querySelector('#game-tour-title');
  const textEl = box.querySelector('#game-tour-text');
  const prevBtn = box.querySelector('#game-tour-prev');
  const nextBtn = box.querySelector('#game-tour-next');
  if (stepEl) stepEl.textContent = `Шаг ${gameTour.i + 1} из ${steps.length}`;
  if (dotsEl) dotsEl.innerHTML = steps.map((_, k) => `<i class="${k === gameTour.i ? 'on' : (k < gameTour.i ? 'done' : '')}"></i>`).join('');
  if (titleEl) titleEl.textContent = step.title;
  if (textEl) textEl.innerHTML = step.text;
  if (prevBtn) prevBtn.disabled = gameTour.i === 0;
  if (nextBtn) nextBtn.textContent = gameTour.i === steps.length - 1 ? 'Готово' : 'Далее';
}

function gameTourClose(save) {
  if (gameTour.el) {
    try { gameTour.el.classList.remove('game-tour-target'); } catch (e) {}
  }
  if (gameTour.timer) { clearInterval(gameTour.timer); gameTour.timer = 0; }
  gameTour.el = null;
  gameTour.on = false;
  gameTour.i = 0;
  gameTour.steps = [];
  document.body.classList.remove('game-tour-on');
  const box = document.querySelector('#game-tour-box');
  if (box) box.classList.remove('on');
  const catchEl = document.querySelector('#game-tour-catch');
  if (catchEl) catchEl.classList.remove('on');
  if (save) gameTourSetSeen();
}

/* автостарт обучения при первом запуске: ждём, пока закроются стартовые окна */
let gameTourAutoTries = 0;
function maybeStartGameTour() {
  if (gameTourSeen() || gameTour.on) return;
  if (isBlocked()) return;
  if (currentPage !== 'home') return;
  if (document.querySelector('.overlay:not(.hidden)')) {
    if (++gameTourAutoTries <= 40) setTimeout(maybeStartGameTour, 1500);
    return;
  }
  startGameTour();
}

function renderAdmin() {
  const box = document.querySelector('#p-admin');
  if (!box) return;

  const dev = adminIsDev();
  const devFns = adminHasDevFns();
  const simple = adminHasAdminPanel();
  /* гейт: у разработчика — пароль, у игрока — одноразовый код от разработчика */
  if (!adminHasAccess()) {
    if (adminTour.on) adminTourClose(false);
    if (dev) {
      box.innerHTML = adminLockHtml();
      bindAdminLock();
    } else {
      box.innerHTML = adminCodeLockHtml();
      bindAdminCodeLock();
    }
    return;
  }

  const st = G.state;
  const ad = st.admin || (st.admin = {});
  const grant = !dev ? adminGrant() : null;
  const grantMode = grant ? adminGrantMode(grant) : '';
  const grantLabel = ACCESS_MODE_LABELS[grantMode] || ACCESS_MODE_LABELS.admin;
  if (grant && grantMode === 'dev_once' && !grant.seen) { grant.seen = true; saveGame(); }
  const banner = dev
    ? `<div class="admin-banner admin-banner-dev">
      <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm0 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 11c-2.2 0-4.2-1.1-5.4-2.7.1-1.8 3.6-2.7 5.4-2.7s5.3.9 5.4 2.7A6.5 6.5 0 0 1 12 17z"/></svg>
      <div>
        <b>Версия разработчика</b>
        <span>Полная панель открыта сразу и навсегда: доступы и коды, промокоды, игроки и все разделы. ID: <b>${st.playerId}</b>.</span>
      </div>
    </div>`
    : `<div class="admin-banner admin-banner-grant">
      <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm0 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm0 11c-2.2 0-4.2-1.1-5.4-2.7.1-1.8 3.6-2.7 5.4-2.7s5.3.9 5.4 2.7A6.5 6.5 0 0 1 12 17z"/></svg>
      <div>
        <b>${adminEsc(grantLabel)}${grantMode === 'dev_once' ? ' · одна сессия' : ''}</b>
        <span>${grant ? (grant.code ? `Доступ открыт по коду <b>${adminEsc(grant.code)}</b>` : 'Доступ выдан разработчиком по ID') : 'Доступ открыт'}. Изменения сохраняются сразу. ID игрока: <b>${st.playerId}</b>.</span>
        ${devFns && !dev ? `<span class="adm-deleg-note" id="adm-deleg-note"></span>` : ''}
      </div>
      <span class="adm-grant-tag">${grant && grant.code ? 'код активирован' : 'доступ по ID'}</span>
    </div>`;
  const eff = adminEffectiveOdds();
  let chSum = 0;
  ADMIN_RARITIES.forEach(([r]) => { chSum += adminChanceVal(r); });

  const caseOpts = G.caseList.map(c => `<option value="${c.id}">${adminEsc(c.nru)}</option>`).join('');
  const contOpts = G.containers.map(c => `<option value="${c.id}">${adminEsc(c.n || c.id)}</option>`).join('');
  const agentOpts = G.agents.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).map(a => `<option value="${a.id}">${adminEsc(a.n)} · ${fmtMoney(a.p)}</option>`).join('');
  const musicOpts = G.music.slice().sort((a, b) => (b.p || 0) - (a.p || 0)).map(m => `<option value="${m.id}">${adminEsc(m.n)} · ${fmtMoney(m.p)}</option>`).join('');

  box.innerHTML = `
    ${banner}
    ${adminNavHtml(devFns, simple)}

    <div class="admin-cols">
      <div class="admin-lcol">
        ${devFns ? adminDevCodesCardHtml() : ''}
        ${devFns ? adminDevPlayersCardHtml() : ''}
        <div class="adm-simple-wrap${simple ? '' : ' hidden'}">
        <!-- ШАНСЫ -->
              <div class="set-card adm-c-chances" id="adm-chances">
                <h3><svg viewBox="0 0 24 24"><path d="M3 3h18v18H3z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 15l3-4 3 2 4-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Шансы выпадения</h3>
                <p class="muted adm-ch-desc">Вес редкости в процентах (0–100). Веса нормализуются по пулу кейса: эффективный шанс = вес / сумма весов. Если у редкости вес <b>100</b> — остальные обнуляются, и она падает гарантированно (100%).</p>
                ${ADMIN_RARITIES.map(([r, name]) => {
                  const rr = rarityOf(r);
                  const val = adminChanceVal(r);
                  const fill = clamp(val, 0, 100);
                  return `<div class="admin-chance" style="--c:${rr.color}">
                    <div class="ch-name"><i style="background:${rr.color}"></i>${name}</div>
                    <div class="ch-base">вес <input class="admin-input adm-ch-num" type="number" min="0" max="100" step="0.1" value="${adminFmtW(val)}" data-chance="${r}"> %</div>
                    <input class="admin-range" type="range" min="0" max="100" step="0.1" value="${fill}" data-chance-range="${r}" style="--fill:${fill}%">
                    <div class="ch-val" id="chv-${r}">${adminFmtPct(eff[r] || 0)}%</div>
                  </div>`;
                }).join('')}
                <div class="adm-ch-sumline">
                  <span>Сумма весов: <b id="adm-ch-sum">${chSum.toFixed(1)}%</b></span>
                  <span class="muted" id="adm-ch-note">${Math.abs(chSum - 100) < 0.05 ? 'Сумма 100% — шансы как указаны' : (chSum > 0 ? 'Веса нормализуются: эффективный % = вес / сумма' : 'Все веса 0 — вернутся честные шансы Valve')}</span>
                </div>
                <div class="admin-row" style="margin-top:12px">
                  <div class="admin-luck">
                    <label>Удача (шанс на самый редкий дроп)</label>
                    <input class="admin-range" type="range" min="0" max="100" step="1" value="${ad.luck || 0}" id="adm-luck" style="--fill:${ad.luck || 0}%">
                    <b id="adm-luck-v">${ad.luck || 0}%</b>
                  </div>
                </div>
                <div class="admin-quick" style="margin-top:10px">
                  <button class="btn ghost" id="adm-chance-reset">Сброс (Valve)</button>
                  <button class="btn ghost" id="adm-chance-even">Поровну (по 20%)</button>
                  <button class="btn ghost" id="adm-chance-guarantee">100% особо редкий</button>
                </div>
              </div>
        <!-- ВЫДАЧА СКИНА -->
              <div class="set-card adm-c-give" id="adm-give">
                <h3><svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>Выдать скин</h3>
                <p class="muted" style="font-size:11.5px;margin-bottom:10px">Любой скин, нож или перчатка — сразу в инвентарь. Можно задать износ, StatTrak™, шаблон и float; пустые поля заполнятся случайно.</p>
                <div class="adm-give-opts">
                  <label>Износ
                    <select class="select" id="adm-give-wear">
                      ${G.data.wear.map(w => `<option value="${w.code}" ${w.code === 'FT' ? 'selected' : ''}>${w.short} · ${w.ru}</option>`).join('')}
                    </select>
                  </label>
                  <label class="adm-chk"><input type="checkbox" id="adm-give-st"> StatTrak™</label>
                  <label>Шаблон 0–999
                    <input class="admin-input" id="adm-give-pat" type="number" min="0" max="999" step="1" placeholder="авто">
                  </label>
                  <label>Float 0–1
                    <input class="admin-input" id="adm-give-flt" type="number" min="0" max="1" step="0.000001" placeholder="авто">
                  </label>
                </div>
                <div class="search" style="height:36px">
                  <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
                  <input id="adm-give-q" placeholder="AK-47, Karambit, Gloves...">
                </div>
                <div class="admin-give-list" id="adm-give-list"></div>
              </div>
        <!-- НАКЛЕЙКИ -->
              <div class="set-card adm-c-stk" id="adm-stk">
                <h3><svg viewBox="0 0 24 24"><path d="M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-3 8.5a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 5 0zM6 18l3.5-4.5 2.5 3 1.5-1.8L17 18z"/></svg>Наклейки</h3>
                <div class="admin-quick">
                  <button class="btn ghost" data-stk-give="1">5 случайных</button>
                  <button class="btn ghost" data-stk-give="4">20 случайных</button>
                  <button class="btn ghost" id="adm-stk-rich">Топ-10 самых дорогих</button>
                </div>
                <div class="search" style="height:36px;margin-top:10px">
                  <svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z"/></svg>
                  <input id="adm-stk-q" placeholder="Название наклейки">
                </div>
                <div class="admin-give-list" id="adm-stk-list"></div>
              </div>
        </div>
      </div>
      <div class="admin-rcol">
        ${devFns ? promoCardHtml() : ''}
        <div class="adm-simple-wrap${simple ? '' : ' hidden'}">
        <div class="admin-mini-grid">
          <!-- ДЕНЬГИ -->
                <div class="set-card adm-c-money" id="adm-money">
                  <h3><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M9.6 8.4h4.8M9.6 11.2h4.8M12 8.4v7.2" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>Деньги</h3>
                  <div class="admin-balance">${fmtMoney(st.money)}</div>
                  <div class="admin-row">
                    <input class="admin-input" id="adm-money-in" type="number" placeholder="Сумма" value="100000">
                    <button class="btn primary" id="adm-money-add">+ Добавить</button>
                  </div>
                  <div class="admin-quick">
                    ${[10000, 100000, 1000000, 10000000].map(v => `<button class="btn ghost" data-money="${v}">+${fmtShort(v)}</button>`).join('')}
                  </div>
                  <div class="admin-row" style="margin-top:8px">
                    <button class="btn ghost full" data-money="set">Установить баланс</button>
                    <button class="btn ghost full" id="adm-money-zero" style="color:var(--red)">Обнулить</button>
                  </div>
                </div>
          <!-- УРОВЕНЬ -->
                <div class="set-card adm-c-level" id="adm-level">
                  <h3><svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5L18.5 21 12 16.5 5.5 21l2-7.5L2 9h7z"/></svg>Уровень и опыт</h3>
                  <div class="admin-balance" style="font-size:20px">Уровень ${st.level} <span class="muted" style="font-size:12px">· ${fmt(st.xp)} / ${fmt(xpNeed(st.level))} XP</span></div>
                  <div class="admin-row">
                    <input class="admin-input" id="adm-level-in" type="number" placeholder="Уровень" value="${st.level + 10}">
                    <button class="btn primary" id="adm-level-set">Задать</button>
                  </div>
                  <div class="admin-quick">
                    ${[10, 25, 50, 100].map(l => `<button class="btn ghost" data-levelup="${l}">+${l} ур.</button>`).join('')}
                  </div>
                </div>
          <!-- ПРОФИЛЬ -->
                <div class="set-card adm-c-profile" id="adm-profile">
                  <h3><svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/></svg>Профиль и ID</h3>
                  <div class="admin-row">
                    <input class="admin-input" id="adm-name-in" maxlength="18" placeholder="Имя" value="${adminEsc(st.profile.name)}">
                    <button class="btn primary" id="adm-name-set">Имя</button>
                  </div>
                  <div class="adm-id-box">
                    <span class="muted">Номер игрока</span>
                    <b id="adm-id-val">${st.playerId}</b>
                  </div>
                  <div class="admin-quick">
                    <button class="btn ghost" id="adm-id-copy">Скопировать ID</button>
                  </div>
                  ${dev ? `<div class="admin-row" style="margin-top:8px">
                    <input class="admin-input" id="adm-id-new" maxlength="6" inputmode="numeric" placeholder="Новый ID — 6 цифр" autocomplete="off" spellcheck="false">
                    <button class="btn primary" id="adm-id-set">Установить ID</button>
                  </div>
                  <p class="muted" style="font-size:11.5px;margin-top:8px">Только версия разработчика: номер можно изменить вручную (например, <b>000001</b>). Прогресс сохранится, рейтинг перепубликуется с новым ID.</p>`
                  : `<p class="muted" style="font-size:11.5px;margin-top:8px">Номер выдаётся один раз и не меняется. Новый номер — только у нового аккаунта (полный сброс).</p>`}
                </div>
          <!-- ИМПОРТ -->
                <div class="set-card adm-c-import" id="adm-import">
                  <h3><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 16v2.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Импорт сохранения</h3>
                  <p class="muted" style="font-size:11.5px;margin-bottom:10px">Вставь JSON сейва (например, из экспорта) или выбери файл. Текущий прогресс будет заменён.</p>
                  <textarea class="admin-input adm-import" id="adm-import-text" placeholder='{"version":5, ...}'></textarea>
                  <div class="admin-row" style="margin-top:10px">
                    <button class="btn primary" id="adm-import-go">Импортировать</button>
                    <label class="btn ghost adm-file-btn">Выбрать файл<input type="file" id="adm-import-file" accept=".json,application/json" hidden></label>
                  </div>
                </div>
          <!-- КЕЙСЫ И КЛЮЧИ -->
                <div class="set-card adm-c-cases" id="adm-cases">
                  <h3><svg viewBox="0 0 24 24"><path d="M20 7h-3V6a3 3 0 0 0-3-3h-4a3 3 0 0 0-3 3v1H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM9 6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v1H9V6z"/></svg>Кейсы и ключи</h3>
                  <div class="admin-col">
                    <select class="select" id="adm-case-sel">${caseOpts}</select>
                    <div class="admin-row">
                      <input class="admin-input" id="adm-case-qty" type="number" min="1" max="999" value="10">
                      <button class="btn primary" id="adm-case-give">Выдать кейсы</button>
                      <button class="btn ghost" id="adm-key-give">Выдать ключи</button>
                    </div>
                  </div>
                  <p class="muted adm-mini">Склад кейсов: <b id="adm-case-have">${st.caseStock ? Object.values(st.caseStock).reduce((a, b) => a + b, 0) : 0}</b> шт. · ключей: <b>${st.keyStock ? Object.values(st.keyStock).reduce((a, b) => a + b, 0) : 0}</b> шт.</p>
                </div>
          <!-- КОНТЕЙНЕРЫ -->
                <div class="set-card adm-c-cont" id="adm-cont">
                  <h3><svg viewBox="0 0 24 24"><path d="M7.5 2A5.5 5.5 0 0 0 2 7.5v9A5.5 5.5 0 0 0 7.5 22h9a5.5 5.5 0 0 0 5.5-5.5v-9A5.5 5.5 0 0 0 16.5 2h-9zm0 2h9A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-9A3.5 3.5 0 0 1 7.5 4z"/></svg>Контейнеры</h3>
                  <div class="admin-col">
                    <select class="select" id="adm-cont-sel">${contOpts}</select>
                    <div class="admin-row">
                      <input class="admin-input" id="adm-cont-qty" type="number" min="1" max="999" value="5">
                      <button class="btn primary" id="adm-cont-give">Выдать</button>
                    </div>
                  </div>
                  <p class="muted adm-mini">В запасе: <b>${st.capsuleStock ? Object.values(st.capsuleStock).reduce((a, b) => a + b, 0) : 0}</b> шт.</p>
                </div>
          <!-- АГЕНТЫ -->
                <div class="set-card adm-c-agents" id="adm-agents">
                  <h3><svg viewBox="0 0 24 24"><path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.2 0-8 2.1-8 4.7V21h16v-2.3c0-2.6-3.8-4.7-8-4.7z"/></svg>Агенты</h3>
                  <div class="admin-col">
                    <select class="select" id="adm-agent-sel">${agentOpts}</select>
                    <div class="admin-row">
                      <input class="admin-input" id="adm-agent-qty" type="number" min="1" max="99" value="1">
                      <button class="btn primary" id="adm-agent-give">Выдать</button>
                    </div>
                  </div>
                </div>
          <!-- МУЗЫКА -->
                <div class="set-card adm-c-music" id="adm-music">
                  <h3><svg viewBox="0 0 24 24"><path d="M12 3v10.6a3.4 3.4 0 1 0 2 3.1V7h5V3h-7z"/></svg>Музыка</h3>
                  <div class="admin-col">
                    <select class="select" id="adm-music-sel">${musicOpts}</select>
                    <div class="admin-row">
                      <input class="admin-input" id="adm-music-qty" type="number" min="1" max="99" value="1">
                      <button class="btn primary" id="adm-music-give">Выдать</button>
                    </div>
                  </div>
                </div>
        </div>
        <!-- СЕРВИС -->
              <div class="set-card adm-c-service" id="adm-service">
                <h3><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>Сервис и разблокировки</h3>
                <div class="admin-quick">
                  <button class="btn ghost" id="adm-cases-all">Все кейсы по 10 шт.</button>
                  <button class="btn ghost" id="adm-tasks-done">Выполнить все задания</button>
                  <button class="btn ghost" id="adm-wheel-reset">Сбросить Фортуну</button>
                  <button class="btn ghost" id="adm-unlock-ach">Все достижения</button>
                  <button class="btn ghost" id="adm-unlock-medals">Все медали</button>
                  <button class="btn ghost" id="adm-unlock-cos">Все обои и рамки</button>
                  <button class="btn ghost" id="adm-market-reset">Сбросить рынок</button>
                  <button class="btn ghost" id="adm-orders-clear">Отменить заявки</button>
                  <button class="btn ghost" id="adm-export">Экспорт сейва</button>
                  <button class="btn ghost" id="adm-reset" style="color:var(--red)">Полный сброс</button>
                </div>
                <div class="admin-stat-row">
                  <div><span>Открыто кейсов</span><b>${fmt(st.stats.opened)}</b></div>
                  <div><span>Скинов</span><b>${fmt(invCount())}</b></div>
                  <div><span>Наклеек</span><b>${fmt(stickerInvCount())}</b></div>
                  <div><span>Стоимость</span><b class="gold">${fmtMoney(invValue() + stickerInvValue())}</b></div>
                </div>
              </div>
        </div>
      </div>
    </div>`;

  bindAdmin();
  try { ensureDevDelegation(false); } catch (e) {}
  if (devFns) { try { bindDevCards(); } catch (e) {} }
  renderAdminGiveList('');
  renderAdminStickerList('');
  bindAdminNav();
  if (adminTour.on) {
    renderAdminTourStep();
  } else if (!adminTourSeen()) {
    setTimeout(() => {
      if (currentPage === 'admin' && adminHasAccess() && !adminTour.on && !adminTourSeen() && document.querySelector('#p-admin .admin-cols')) startAdminTour();
    }, 450);
  }
}

function adminUpdateChancesUI() {
  const ad = G.state.admin || {};
  const eff = adminEffectiveOdds();
  let sum = 0;
  ADMIN_RARITIES.forEach(([r]) => {
    const v = adminChanceVal(r);
    sum += v;
    const num = document.querySelector(`[data-chance="${r}"]`);
    const rng = document.querySelector(`[data-chance-range="${r}"]`);
    const fill = clamp(v, 0, 100);
    if (num && document.activeElement !== num) num.value = adminFmtW(v);
    if (rng) {
      rng.value = fill;
      rng.style.setProperty('--fill', fill + '%');
    }
    const lbl = document.querySelector(`#chv-${r}`);
    if (lbl) lbl.textContent = adminFmtPct(eff[r] || 0) + '%';
  });
  const sumEl = document.querySelector('#adm-ch-sum');
  if (sumEl) sumEl.textContent = sum.toFixed(1) + '%';
  const note = document.querySelector('#adm-ch-note');
  if (note) note.textContent = Math.abs(sum - 100) < 0.05
    ? 'Сумма 100% — шансы как указаны'
    : (sum > 0 ? 'Веса нормализуются: эффективный % = вес / сумма' : 'Все веса 0 — вернутся честные шансы Valve');
}

function adminSetChance(r, raw) {
  const ad = G.state.admin || (G.state.admin = {});
  ad.chancesV = 2;
  if (!ad.chances) ad.chances = {};
  const bp = adminBasePct();
  ADMIN_RARITIES.forEach(([k]) => {
    if (ad.chances[k] == null || !isFinite(Number(ad.chances[k]))) ad.chances[k] = bp[k] != null ? bp[k] : 0;
  });
  let v = Number(raw);
  if (!isFinite(v)) v = 0;
  v = clamp(Math.round(v * 10) / 10, 0, 100);
  ad.chances[r] = v;
  /* 100% у редкости = остальные обнуляются, дроп гарантированный */
  if (v >= 100) ADMIN_RARITIES.forEach(([k]) => { if (k !== r) ad.chances[k] = 0; });
  saveGame();
  adminUpdateChancesUI();
}

function bindAdmin() {
  const box = document.querySelector('#p-admin');
  const ad = G.state.admin;
  if (!adminHasAdminPanel()) return;

  const admLockBtn = document.querySelector('#adm-lock');
  if (admLockBtn) admLockBtn.onclick = () => {
    if (consumeDevOnce()) { renderAdmin(); return; }
    adminUnlocked = false;
    renderAdmin();
    toast('Панель заблокирована', 'Пароль спросим снова', 'info');
  };

  // деньги
  document.querySelector('#adm-money-add').onclick = () => {
    const v = Math.abs(+document.querySelector('#adm-money-in').value || 0);
    if (!v) return;
    addMoney(v, true);   // выданные админом деньги — ограниченные
    saveGame(); Audio2.chime();
    toast('Баланс пополнен', '+' + fmtMoney(v), 'gold');
    renderAdmin(); updateHeaderStats();
  };
  box.querySelectorAll('[data-money]').forEach(b => b.onclick = () => {
    const raw = b.dataset.money;
    let v;
    if (raw === 'set') v = Math.abs(+document.querySelector('#adm-money-in').value || 0);
    else v = +raw;
    if (raw === 'set') {
      setMoney(v); setBoundMoney(v);
      toast('Баланс задан', fmtMoney(v), 'gold');
    } else {
      addMoney(v, true);
      toast('Баланс пополнен', '+' + fmtMoney(v), 'gold');
    }
    saveGame(); Audio2.chime();
    renderAdmin(); updateHeaderStats();
  });
  document.querySelector('#adm-money-zero').onclick = () => {
    setMoney(0); saveGame(); renderAdmin(); updateHeaderStats();
    toast('Баланс обнулён', '', 'bad');
  };

  // уровень
  document.querySelector('#adm-level-set').onclick = () => {
    const v = clamp(+document.querySelector('#adm-level-in').value || 1, 1, 999);
    G.state.level = v; G.state.xp = 0;
    saveGame(); renderAdmin(); renderProfile(); updateHeaderStats();
    toast('Уровень задан', String(v), 'gold');
  };
  box.querySelectorAll('[data-levelup]').forEach(b => b.onclick = () => {
    G.state.level = clamp(G.state.level + (+b.dataset.levelup), 1, 999);
    G.state.xp = 0;
    saveGame(); renderAdmin(); renderProfile();
    toast('Уровень повышен', String(G.state.level), 'gold');
  });

  // шансы (проценты/веса)
  box.querySelectorAll('[data-chance]').forEach(inp => {
    inp.oninput = () => {
      const r = inp.dataset.chance;
      const v = clamp(+inp.value || 0, 0, 100);
      adminSetChance(r, v);
    };
    inp.onchange = () => {
      const r = inp.dataset.chance;
      const v = clamp(+inp.value || 0, 0, 100);
      inp.value = adminFmtW(v);
      adminSetChance(r, v);
    };
  });
  box.querySelectorAll('[data-chance-range]').forEach(rng => {
    rng.oninput = () => {
      const r = rng.dataset.chanceRange;
      rng.style.setProperty('--fill', rng.value + '%');
      adminSetChance(r, +rng.value);
    };
  });
  document.querySelector('#adm-chance-reset').onclick = () => {
    ad.chances = {}; ad.chancesV = 2; ad.luck = 0;
    saveGame(); renderAdmin();
    toast('Честные шансы', 'Возвращены значения Valve', 'good');
  };
  document.querySelector('#adm-chance-even').onclick = () => {
    ad.chancesV = 2;
    ad.chances = {};
    ADMIN_RARITIES.forEach(([r]) => { ad.chances[r] = 20; });
    saveGame(); renderAdmin();
    toast('Шансы выровнены', 'По 20% на каждую редкость', 'gold');
  };
  document.querySelector('#adm-chance-guarantee').onclick = () => {
    ad.chancesV = 2;
    ad.chances = {};
    ADMIN_RARITIES.forEach(([r]) => { ad.chances[r] = r === 'extraordinary' ? 100 : 0; });
    saveGame(); renderAdmin();
    toast('Гарантированный дроп', 'Особо редкий — 100%', 'gold');
  };
  const luckInp = document.querySelector('#adm-luck');
  luckInp.oninput = () => {
    ad.luck = +luckInp.value;
    luckInp.style.setProperty('--fill', ad.luck + '%');
    document.querySelector('#adm-luck-v').textContent = ad.luck + '%';
    saveGame();
  };

  // выдача предметов
  const gq = document.querySelector('#adm-give-q');
  gq.oninput = () => renderAdminGiveList(gq.value);
  const gwear = document.querySelector('#adm-give-wear');
  if (gwear) gwear.onchange = () => renderAdminGiveList(gq.value);
  // наклейки
  const sq = document.querySelector('#adm-stk-q');
  sq.oninput = () => renderAdminStickerList(sq.value);
  box.querySelectorAll('[data-stk-give]').forEach(b => b.onclick = () => {
    const n = +(b.dataset.stkGive) * 5;
    for (let i = 0; i < n; i++) addSticker(pick(G.stickers).id, 1, true);
    saveGame(); renderAdmin(); updateNavBadges();
    toast('Наклейки выданы', `${n} шт.`, 'good');
  });
  document.querySelector('#adm-stk-rich').onclick = () => {
    G.stickers.slice(0, 10).forEach(s => addSticker(s.id, 1, true));
    saveGame(); renderAdmin(); updateNavBadges();
    toast('Топ-10 наклеек выданы', '', 'gold');
  };

  // кейсы и ключи
  document.querySelector('#adm-case-give').onclick = () => {
    const id = document.querySelector('#adm-case-sel').value;
    const n = clamp(Math.round(+document.querySelector('#adm-case-qty').value || 1), 1, 999);
    const c = G.cases.get(id);
    if (!c) return;
    addStock('cases', id, n, true);
    saveGame(); renderAdmin(); updateHeaderStats(); updateNavBadges();
    toast('Кейсы выданы', `${c.nru} × ${n}`, 'gold');
  };
  document.querySelector('#adm-key-give').onclick = () => {
    const id = document.querySelector('#adm-case-sel').value;
    const n = clamp(Math.round(+document.querySelector('#adm-case-qty').value || 1), 1, 999);
    const c = G.cases.get(id);
    if (!c) return;
    addStock('keys', id, n, true);
    saveGame(); renderAdmin(); updateHeaderStats(); updateNavBadges();
    toast('Ключи выданы', `${c.nru} × ${n}`, 'gold');
  };

  // контейнеры
  document.querySelector('#adm-cont-give').onclick = () => {
    const id = document.querySelector('#adm-cont-sel').value;
    const n = clamp(Math.round(+document.querySelector('#adm-cont-qty').value || 1), 1, 999);
    const c = containerById(id);
    if (!c) return;
    addStock('capsules', id, n, true);
    saveGame(); renderAdmin(); updateHeaderStats(); updateNavBadges();
    toast('Контейнеры выданы', `${c.n} × ${n}`, 'gold');
  };

  // агенты
  document.querySelector('#adm-agent-give').onclick = () => {
    const id = document.querySelector('#adm-agent-sel').value;
    const n = clamp(Math.round(+document.querySelector('#adm-agent-qty').value || 1), 1, 99);
    const a = G.agentMap.get(id);
    if (!a) return;
    addStock('agents', id, n, true);
    saveGame(); renderAdmin(); updateNavBadges();
    toast('Агент выдан', `${a.n} × ${n}`, 'gold');
  };

  // музыка
  document.querySelector('#adm-music-give').onclick = () => {
    const id = document.querySelector('#adm-music-sel').value;
    const n = clamp(Math.round(+document.querySelector('#adm-music-qty').value || 1), 1, 99);
    const m = G.musicMap.get(id);
    if (!m) return;
    addStock('music', id, n, true);
    saveGame(); renderAdmin(); updateNavBadges();
    toast('Музыка выдана', `${m.n} × ${n}`, 'gold');
  };

  // профиль и ID
  document.querySelector('#adm-name-set').onclick = () => {
    const v = document.querySelector('#adm-name-in').value;
    if (window.GameAch && window.GameAch.setName) window.GameAch.setName(v);
    else G.state.profile.name = String(v || '').slice(0, 18) || 'Игрок';
    saveGame(); onOwnNameChanged(); renderAdmin(); renderProfile(); renderProfilePage();
    toast('Имя изменено', G.state.profile.name, 'good');
  };
  document.querySelector('#adm-id-copy').onclick = () => copyPlayerId();
  // смена ID — только в версии разработчика (в простой сборке элемента нет)
  const idSetBtn = document.querySelector('#adm-id-set');
  if (idSetBtn) idSetBtn.onclick = () => {
    if (!adminHasDevFns()) return;
    const inp = document.querySelector('#adm-id-new');
    const v = String(inp && inp.value || '').replace(/\D/g, '').slice(0, 6);
    if (inp) inp.value = v;
    if (!/^\d{6}$/.test(v)) { toast('Неверный ID', 'Нужен номер из 6 цифр, например 000001', 'bad'); return; }
    const old = G.state.playerId;
    if (v === old) { toast('ID не изменился', 'У тебя уже ' + v, 'info'); return; }
    G.state.playerId = v;
    saveGame();
    const O = window.GameOnline;
    if (O) {
      try {
        const c = O.readCache();
        O.writeCache((c.entries || []).filter(e => e && e.id !== old), c.at || Date.now());
      } catch (e) {}
    }
    Audio2.chime();
    renderAdmin(); renderProfile(); renderProfilePage(); updateHeaderStats(); updateNavBadges();
    if (currentPage === 'rating') renderRating();
    if (O && O.publishSnapshot) { try { O.publishSnapshot(true); } catch (e) {} }
    toast('ID изменён', old + ' → ' + v, 'gold');
  };

  // пароль (только версия разработчика)
  const passSave = document.querySelector('#adm-pass-save');
  if (passSave) passSave.onclick = () => {
    const p1 = adminNormPass(document.querySelector('#adm-pass-new').value);
    const p2 = adminNormPass(document.querySelector('#adm-pass-new2').value);
    if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(p1)) {
      toast('Неверный формат', 'Нужно xxxx-xxxx: 4 символа, дефис, 4 символа (A–Z, 0–9)', 'bad');
      return;
    }
    if (p1 !== p2) { toast('Пароли не совпадают', 'Повтори новый пароль', 'bad'); return; }
    G.state.admin.passHash = adminHash(p1);
    saveGame();
    document.querySelector('#adm-pass-new').value = '';
    document.querySelector('#adm-pass-new2').value = '';
    toast('Пароль изменён', 'Запомни его — в игре он больше не показывается', 'good');
  };

  // импорт
  document.querySelector('#adm-import-go').onclick = () => {
    const ta = document.querySelector('#adm-import-text');
    let parsed;
    try { parsed = JSON.parse((ta && ta.value || '').trim()); }
    catch (e) { toast('Некорректный JSON', String(e && e.message || e), 'bad'); return; }
    if (!parsed || (parsed.version !== 5 && parsed.version !== 4 && parsed.version !== 3)) {
      toast('Это не сохранение игры', 'Нужен JSON из экспорта CS2 Case Tycoon', 'bad');
      return;
    }
    const merged = GameCore.mergeSave(parsed, GameCore.newState());
    for (const k of Object.keys(G.state)) delete G.state[k];
    Object.assign(G.state, merged);
    G._marketReady = false;
    saveGame();
    Audio2.chime();
    renderAdmin(); updateHeaderStats(); updateNavBadges(); renderProfile();
    toast('Сохранение импортировано', 'Прогресс заменён', 'gold');
  };
  const impFile = document.querySelector('#adm-import-file');
  if (impFile) impFile.onchange = () => {
    const f = impFile.files && impFile.files[0];
    if (!f) return;
    const fr = new FileReader();
    fr.onload = () => {
      const ta = document.querySelector('#adm-import-text');
      if (ta) ta.value = String(fr.result || '');
      toast('Файл загружен', 'Нажми «Импортировать»', 'info');
    };
    fr.onerror = () => toast('Не удалось прочитать файл', '', 'bad');
    fr.readAsText(f);
    impFile.value = '';
  };

  // сервис
  document.querySelector('#adm-cases-all').onclick = () => {
    G.caseList.forEach(c => {
      addStock('cases', c.id, 10, true);
      if (caseNeedsKey(c)) addStock('keys', c.id, 10, true);
    });
    saveGame(); renderAdmin(); updateHeaderStats();
    toast('Кейсы выданы', 'Все по 10 шт. + ключи', 'good');
  };
  document.querySelector('#adm-tasks-done').onclick = () => {
    G.state.tasks.forEach(t => { t.prog = t.target; });
    saveGame(); renderAdmin(); updateNavBadges();
    toast('Задания выполнены', 'Забирай награды', 'good');
  };
  document.querySelector('#adm-wheel-reset').onclick = () => {
    G.state.lastWheel = 0; saveGame();
    toast('Фортуна доступна', 'Крути бесплатно', 'good');
  };
  document.querySelector('#adm-unlock-ach').onclick = () => {
    const defs = (window.GameAch && window.GameAch.defs) || [];
    defs.forEach(a => { if (!G.state.achievements[a.id]) G.state.achievements[a.id] = Date.now(); });
    saveGame(); renderAdmin(); renderProfile(); updateNavBadges();
    toast('Достижения открыты', `${defs.length} шт.`, 'gold');
  };
  document.querySelector('#adm-unlock-medals').onclick = () => {
    const A = ACH();
    let n = 0;
    if (A) A.medalList().forEach(m => { if (!(G.state.medals[m.id] > 0)) n++; G.state.medals[m.id] = 1; });
    saveGame(); renderAdmin(); renderProfile();
    toast('Медали открыты', `${n} новых`, 'gold');
  };
  document.querySelector('#adm-unlock-cos').onclick = () => {
    const A = ACH();
    if (A) {
      (A.walls || []).forEach(w => { if (!G.state.profile.wallsOwned.includes(w.id)) G.state.profile.wallsOwned.push(w.id); });
      (A.frames || []).forEach(f => { if (!G.state.profile.framesOwned.includes(f.id)) G.state.profile.framesOwned.push(f.id); });
    }
    saveGame(); renderAdmin(); renderProfile();
    toast('Обои и рамки открыты', '', 'gold');
  };
  document.querySelector('#adm-market-reset').onclick = () => {
    G.state.market = {}; G._marketReady = false;
    saveGame(); renderAdmin();
    toast('Рынок сброшен', 'Цены вернулись к базовым', 'good');
  };
  document.querySelector('#adm-orders-clear').onclick = () => {
    G.state.orders = [];
    saveGame(); renderAdmin(); updateHeaderStats();
    toast('Заявки отменены', 'Лоты и заявки очищены', 'good');
  };
  document.querySelector('#adm-export').onclick = () => {
    copyToClipboard(JSON.stringify(G.state), 'Сейв скопирован');
  };
  const admResetBtn = document.querySelector('#adm-reset');
  if (admResetBtn) admResetBtn.onclick = () => confirmHardReset();
}

function renderAdminGiveList(q) {
  const host = document.querySelector('#adm-give-list');
  if (!host) return;
  q = (q || '').toLowerCase();
  let list = G.itemList.filter(it => !isWinterExclusive(it) && (!q || nameHay(it).includes(q)));
  list = list.sort((a, b) => b.p - a.p).slice(0, 24);
  const wearSel = document.querySelector('#adm-give-wear');
  const wear = wearSel ? wearSel.value : 'FT';
  host.innerHTML = list.map(it => {
    const rr = rarityOf(it.r);
    const pv = window.GamePatterns ? GamePatterns.info(it, wear, null, 0, null) : null;
    const lb = pv && pv.label ? ` · ${pv.label}` : '';
    return `<div class="adm-item" style="--c:${rr.color}" data-give="${it.id}">
      <img src="${itemImg(it)}" alt="" decoding="async">
      <div class="n">${it.w}</div>
      <div class="s">${it.s}${lb}</div>
    </div>`;
  }).join('') || `<div class="muted" style="font-size:12px">Ничего не найдено</div>`;
  host.querySelectorAll('[data-give]').forEach(t => t.onclick = () => {
    const it = G.items.get(t.dataset.give);
    if (!it) return;
    if (isWinterExclusive(it)) { toast('Недоступно', 'Зимние скины из «Новогоднего рейда» не выдаются', 'bad'); return; }
    const wearEl = document.querySelector('#adm-give-wear');
    const stEl = document.querySelector('#adm-give-st');
    const patEl = document.querySelector('#adm-give-pat');
    const fltEl = document.querySelector('#adm-give-flt');
    const w = wearEl ? wearEl.value : 'FT';
    const st = !!(stEl && stEl.checked);
    const patRaw = patEl ? patEl.value : '';
    const fltRaw = fltEl ? fltEl.value : '';
    const pat = patRaw !== '' && isFinite(Number(patRaw)) ? clamp(Math.round(Number(patRaw)), 0, 999) : null;
    const flt = fltRaw !== '' && isFinite(Number(fltRaw)) ? clamp(Number(fltRaw), 0, 1) : null;
    const gp = window.GamePatterns;
    const phase = gp ? gp.rollPhase(it) : null;
    const k = addItem(it.id, w, st, phase, pat, flt, true);
    const pk = parseKey(k);
    const pStr = patText(it, w, pk.flt, pk.pat, pk.phase);
    saveGame(); updateNavBadges(); updateHeaderStats();
    Audio2.click();
    toast('Предмет выдан', `${it.w} | ${it.s} (${w}${st ? ' ST' : ''})${pStr ? ' · ' + pStr : ''}`, 'gold');
  });
}

function renderAdminStickerList(q) {
  const host = document.querySelector('#adm-stk-list');
  if (!host) return;
  q = (q || '').toLowerCase();
  let list = G.stickers.filter(s => !q || s.n.toLowerCase().includes(q)).slice(0, 20);
  host.innerHTML = list.map(s => `<div class="adm-stk" data-stk="${s.id}">
    <img src="assets/img/${s.img}" alt="" decoding="async">
    <div class="n">${stkNameRu(s)}</div>
    <div class="p">${fmtShort(s.p)} ₽</div>
  </div>`).join('') || `<div class="muted" style="font-size:12px">Ничего не найдено</div>`;
  host.querySelectorAll('[data-stk]').forEach(t => t.onclick = () => {
    const s = G.stickerMap.get(t.dataset.stk);
    addSticker(s.id, 1, true);
    saveGame(); updateNavBadges();
    Audio2.click();
    toast('Наклейка выдана', s.n, 'gold');
  });
}


/* =========================================================
   ЕЖЕДНЕВНЫЙ КЕЙС ЗА ВХОД
   ========================================================= */
/* Киловатт — почти всегда, Фрактура — реже, Сны и кошмары — совсем редко.
   Ключ для них не нужен: кейс открывается сразу после выдачи. */
const DAILY_CASES = [
  ['crate-4904', 70],  // Киловатт
  ['crate-4698', 22],  // Фрактура
  ['crate-4818', 8],   // Сны и кошмары
];
/* в новогодний сезон в ежедневном подарке появляется «Новогодний рейд» */
const DAILY_CASES_NY = [
  ['crate-ny2027', 10], // Новогодний рейд
  ['crate-4904', 62],   // Киловатт
  ['crate-4698', 20],   // Фрактура
  ['crate-4818', 8],    // Сны и кошмары
];
function dailyCaseList() { return isNY() ? DAILY_CASES_NY : DAILY_CASES; }
/* веса ежедневного кейса: Prime и Prime Elite каждый день гарантированно
   получают «Сны и кошмары» (100%); для игроков без статуса веса прежние. */
function dailyCaseWeights() {
  if (primeTier() >= 1) return [['crate-4818', 1]];
  return dailyCaseList().map(([id, w]) => [id, w]);
}

function dailyCaseRoll() {
  const list = dailyCaseWeights();
  const total = list.reduce((a, x) => a + x[1], 0);
  let r = Math.random() * total;
  for (const [id, w] of list) {
    r -= w;
    if (r < 0) return id;
  }
  return list[0][0];
}

/* выдать ежедневный кейс, если сегодня ещё не выдавали. Возвращает кейс или null */
function claimDailyCase() {
  const s = G.state;
  const today = todayKey();
  if (!today) return null;
  if (s.dailyCase === today) return null;
  const id = dailyCaseRoll();
  const c = G.cases.get(id);
  if (!c) return null;
  s.dailyCase = today;
  s.dailyCaseLast = id;
  grantFreeCase(id, 1);
  s.stats.dailyCases = (s.stats.dailyCases || 0) + 1;
  saveGame();
  return c;
}

const DAILY_ODDS = { 'crate-4904': '70%', 'crate-4698': '22%', 'crate-4818': '8%', 'crate-ny2027': '10%' };
function dailyCaseOdds(id) {
  const list = dailyCaseWeights();
  const total = list.reduce((a, x) => a + x[1], 0) || 1;
  const it = list.find(x => x[0] === id);
  return it ? Math.round(it[1] / total * 100) + '%' : (DAILY_ODDS[id] || '');
}

function showDailyCase(c) {
  const box = document.querySelector('#daily-modal');
  if (!box) return;
  const s = G.state;
  const streak = s.stats.dailyCases || 1;
  const ny = isNY();
  const tier = primeTier();
  const primeDaily = tier >= 1;
  box.classList.toggle('ny', ny);
  box.innerHTML = `
    <div class="daily-glow"></div>
    ${ny ? '<div class="daily-snow" aria-hidden="true">❄ ❅ ❆ ❄ ❅ ❆</div>' : ''}
    <div class="daily-cap">${ISVG('gift') || '🎁'} ${ny ? 'Новогодний подарок за вход' : 'Подарок за вход'}</div>
    <div class="daily-img"><img src="assets/img/${c.img}" alt=""></div>
    <h3 class="daily-name">${c.nru}</h3>
    <p class="daily-sub">${primeDaily
      ? `Ежедневный подарок по статусу ${tier >= 2 ? 'PRIME ELITE' : 'PRIME'} — кейс «Сны и кошмары» выпадает всегда. Ключ не нужен — открывай сразу.`
      : `${ny ? 'Зимний сюрприз под ёлкой: ' : 'Сегодня тебе выпал '}${dailyCaseOdds(c.id)} шанс на этот кейс. Ключ не нужен — открывай сразу.`}</p>
    ${primeDaily ? `<div class="daily-prime-note">${primeBadgeHtml(tier)} Бонус статуса: «Сны и кошмары» каждый день со 100% шансом</div>` : ''}
    <div class="daily-meta">
      <div><span>Дней подряд</span><b>${streak}</b></div>
      <div><span>Кейсов на складе</span><b>${G.state.caseStock[c.id] || 1}</b></div>
      <div><span>Ключ</span><b class="grn">не нужен</b></div>
    </div>
    <div class="daily-btns">
      <button class="btn ghost" data-daily-close="1">Позже</button>
      <button class="btn primary" data-daily-open="${c.id}">${ny ? 'Открыть подарок' : 'Открыть сейчас'}</button>
    </div>
    <div class="daily-next">${primeDaily ? 'Следующий подарок — завтра' : ny ? 'Следующий новогодний подарок — завтра' : 'Следующий подарок — завтра'}</div>
  `;
  box.querySelector('[data-daily-close]').onclick = () => closeOverlay('ov-daily');
  box.querySelector('[data-daily-open]').onclick = () => {
    closeOverlay('ov-daily');
    setTimeout(() => openCaseFlow(c.id), 200);
  };
  openOverlay('ov-daily');
  Audio2.chime();
}

/* проверка при запуске и при возврате в приложение */
function checkDailyCase() {
  let c = null;
  try { c = claimDailyCase(); } catch (e) { c = null; }
  if (!c) return false;
  try { showDailyCase(c); } catch (e) {}
  try { updateHeaderStats(); updateNavBadges(); } catch (e) {}
  return true;
}

/* =========================================================
   НОВЫЙ ГОД: украшения интерфейса, снег, гирлянда, сайдбар
   ========================================================= */
/* снежное оформление профиля (рамка и обои) выдаётся бесплатно в сезон */
function nyGrantCosmetics() {
  if (!isNY()) return false;
  const p = G.state.profile;
  if (!Array.isArray(p.framesOwned)) p.framesOwned = ['f-none'];
  if (!Array.isArray(p.wallsOwned)) p.wallsOwned = ['w-cs2-hero'];
  let changed = false;
  if (!p.framesOwned.includes('f-ny-frost')) { p.framesOwned.push('f-ny-frost'); changed = true; }
  if (!p.wallsOwned.includes('w-ny-frost')) { p.wallsOwned.push('w-ny-frost'); changed = true; }
  if (changed) saveGame();
  return changed;
}
/* новогодняя музыка звучит фоном сама весь сезон (даже если раньше был выбран другой набор);
   если игрок в сезоне сам выбрал другую музыку или выключил её — уважаем выбор до конца сезона */
function nyAutoBg(on) {
  const s = G.state.settings;
  const ownedNy = !!(G.state.musicOwned && G.state.musicOwned[NY_MUSIC_ID] > 0);
  if (on) {
    if (s.nyBgOff) return;
    let changed = false;
    if (s.bg !== NY_MUSIC_ID) {
      if (s.nyBgPrev === undefined || s.nyBgPrev === NY_MUSIC_ID) s.nyBgPrev = s.bg || '';
      s.bg = NY_MUSIC_ID;
      changed = true;
    }
    if (s.nyBgAuto !== true) { s.nyBgAuto = true; changed = true; }
    if (changed) saveGame();
    try { window.GameCore.Ambient.setBg(NY_MUSIC_ID); } catch (e) {}
  } else {
    let changed = false;
    if (s.nyBgOff) { delete s.nyBgOff; changed = true; }
    if (s.bg === NY_MUSIC_ID && !ownedNy) {
      s.bg = s.nyBgPrev || '';
      delete s.nyBgPrev;
      s.nyBgAuto = false;
      changed = true;
      try { window.GameCore.Ambient.setBg(s.bg); } catch (e) {}
    }
    if (changed) saveGame();
  }
}

function nyTick() {
  const on = isNY();
  /* сезон начался или закончился, пока игра открыта: обновляем оформление и страницу */
  if (document.body.classList.contains('ny') !== on) {
    bpPlanCache = null;
    if (!on) {
      const st = G.state.settings;
      const ownedNy = !!(G.state.musicOwned && G.state.musicOwned[NY_MUSIC_ID] > 0);
      if (st.bg === NY_MUSIC_ID && !ownedNy) {
        st.bg = st.nyBgPrev || '';
        delete st.nyBgPrev;
        st.nyBgAuto = false;
        saveGame();
        try { window.GameCore.Ambient.setBg(st.bg); } catch (e) {}
      }
    }
    initNY();
    const cur = document.querySelector('.page.on');
    if (cur) {
      const r = PAGE_RENDERERS[cur.id.replace(/^p-/, '')];
      if (r) { try { r(); } catch (e) {} }
    }
    updateNavBadges();
    return;
  }
  const cd = nyCountdown();
  document.querySelectorAll('[data-ny-count]').forEach(el => { el.textContent = cd.text; });
  const cap = document.querySelector('#ny-side-cap');
  if (cap) cap.textContent = cd.tail.charAt(0).toUpperCase() + cd.tail.slice(1);
  if (typeof updateNavBadges === 'function') { try { updateNavBadges(); } catch (e) {} }
}

function initNY() {
  const on = isNY();
  document.body.classList.toggle('ny', on);
  try { if (window.GameCore && window.GameCore.ensureNYTasks) window.GameCore.ensureNYTasks(true); } catch (e) {}
  nyGrantCosmetics();
  nyAutoBg(on);
  /* снег: слой поверх всего, не мешает кликам; в сезон рисуем снежинки */
  const snow = document.querySelector('#ny-snow');
  if (snow) {
    snow.innerHTML = '';
    snow.style.display = on ? '' : 'none';
    if (on) {
      const chars = ['❄', '❅', '❆', '•', '·', '✻'];
      let html = '';
      for (let i = 0; i < 26; i++) {
        const left = (i * 37 + 11) % 100;
        const size = 8 + ((i * 7) % 12);
        const dur = 11 + ((i * 5) % 14);
        const delay = -((i * 3.3) % 18);
        const drift = (i % 2 ? 1 : -1) * (16 + (i * 5) % 44);
        const op = 0.28 + ((i * 13) % 40) / 100;
        html += `<i style="left:${left}%;font-size:${size}px;animation-duration:${dur}s;animation-delay:${delay.toFixed(1)}s;--drift:${drift}px;opacity:${op.toFixed(2)}">${chars[i % chars.length]}</i>`;
      }
      snow.innerHTML = html;
    }
  }
  /* гирлянда под шапкой */
  const gar = document.querySelector('#ny-garland');
  if (gar) {
    gar.style.display = on ? '' : 'none';
    if (on && !gar.childElementCount) {
      const colors = ['#ff5a5a', '#ffc531', '#4ade80', '#41a7ff', '#c084fc', '#ff8a00'];
      let html = '';
      for (let i = 0; i < 38; i++) {
        html += `<i style="--c:${colors[i % colors.length]};animation-delay:${((i % 6) * 0.35).toFixed(2)}s"></i>`;
      }
      gar.innerHTML = html;
    }
  }
  nyTick();
  /* открытка в сайдбаре ведёт в адвент-календарь */
  const side = document.querySelector('#ny-side');
  if (side) {
    side.onclick = () => { try { Audio2.click(); } catch (e) {} go('advent'); };
  }
  /* тайное: 5 быстрых кликов по снежинке в заголовке открывают секретную галерею */
  const star = document.querySelector('#tb-ny');
  if (star) {
    star.style.cursor = 'pointer';
    star.onclick = () => {
      const now = Date.now();
      if (now - (window.__nyStarAt || 0) > 2500) window.__nyStarN = 0;
      window.__nyStarAt = now;
      window.__nyStarN = (window.__nyStarN || 0) + 1;
      if (window.__nyStarN >= 5) {
        window.__nyStarN = 0;
        try { Audio2.chime(); } catch (e) {}
        go('secret');
        try { toast('Тайное открыто', 'Новогодние работы игроков', 'gold'); } catch (e) {}
      }
    };
  }
  if (!window.__nyTimer) {
    window.__nyTimer = setInterval(nyTick, 20000);
  }
}

/* =========================================================
   ТАЙНОЕ: секретная галерея новогодних работ игроков
   ========================================================= */
function secretArtCard(a, i) {
  if (!a) return '';
  return `<article class="secret-card ${a.mine ? 'mine' : ''}" style="--i:${i}">
    <div class="secret-card-img"><img src="assets/img/${adminEsc(a.img || '')}" alt="${adminEsc(a.title || '')}" loading="lazy" decoding="async"></div>
    <div class="secret-card-body">
      <div class="secret-card-top">
        <span class="secret-kind">${adminEsc(a.kind || 'Работа игрока')}</span>
        ${a.mine ? '<span class="secret-mine">от автора игры</span>' : ''}
      </div>
      <b class="secret-title">${adminEsc(a.title || 'Без названия')}</b>
      <span class="secret-author">Автор: ${adminEsc(a.author || 'неизвестен')}</span>
      <p class="secret-note">${adminEsc(a.note || '')}</p>
      ${a.link ? `<button class="btn ghost small secret-link" data-secret-link="${adminEsc(a.link)}">Скопировать ссылку на работу</button>` : ''}
    </div>
  </article>`;
}

function renderSecret() {
  const box = document.querySelector('#p-secret');
  if (!box) return;
  const list = (typeof NY_SECRET_ART !== 'undefined' && Array.isArray(NY_SECRET_ART)) ? NY_SECRET_ART : [];
  const works = list.filter(a => a && !a.mine);
  const mine = list.filter(a => a && a.mine);
  box.innerHTML = `
    <div class="secret-wrap">
      <div class="secret-hero">
        <div class="secret-hero-glow"></div>
        <div class="secret-snow" aria-hidden="true">❄ ❅ ❆ ❄ ❅ ❆ ❄ ❅</div>
        <div class="secret-cap">Тайное · только для своих</div>
        <h2>Новогодние работы игроков</h2>
        <p>Секретная галерея праздничного творчества сообщества: зимние карты, стикеры и заставки, которые игроки сделали к Новому году. Все работы — из открытых источников, авторы и ссылки указаны на карточках.</p>
        <div class="secret-stats">
          <span><b>${works.length}</b> ${plural(works.length, 'работа', 'работы', 'работ')} сообщества</span>
          <span><b>${mine.length}</b> ${plural(mine.length, 'работа', 'работы', 'работ')} автора игры</span>
        </div>
      </div>
      <div class="secret-grid">
        ${works.map(secretArtCard).join('')}
        ${mine.map((a, i) => secretArtCard(a, i)).join('')}
        <article class="secret-card secret-soon">
          <div class="secret-soon-ic">❄</div>
          <b class="secret-title">Здесь появятся работы автора игры</b>
          <p class="secret-note">Свои новогодние работы присылай — они займут это место в галерее.</p>
        </article>
      </div>
      <div class="secret-foot">Нажми на снежинку в заголовке окна 5 раз в новогодний сезон — и снова попадёшь сюда.</div>
    </div>`;
  box.querySelectorAll('[data-secret-link]').forEach(b => b.onclick = () => {
    try { copyToClipboard(b.dataset.secretLink || '', 'Ссылка на работу скопирована'); } catch (e) {}
  });
}

/* =========================================================
   ТРЕЙДЫ СКИНОВ МЕЖДУ ИГРОКАМИ (Nostr kind 30083)
   ========================================================= */
const tradeUI = {
  tab: 'create', loaded: false, online: false, pack: null, busy: false, err: '',
  sel: {}, counter: {}, toId: '', lastAt: 0,
};

function tradePubOf(id) {
  try {
    const O = window.GameOnline;
    if (!O) return '';
    if (String(id) === String(G.state.playerId)) return O.getPub ? String(O.getPub() || '') : '';
    const pack = tradeUI.pack;
    if (!pack || !pack.ids) return '';
    const r = pack.ids.get(String(id));
    return r ? String(r.pub || '') : '';
  } catch (e) { return ''; }
}
function tradeNowSec() { return Date.now(); }

/* строки предметов: [id, wear, st(0/1), phase, pat, flt, count] */
function tradeRowKey(r) {
  if (!Array.isArray(r) || r.length < 7) return '';
  const id = String(r[0] || '');
  if (!G.items.get(id)) return '';
  const wear = String(r[1] || 'FT').toUpperCase();
  const st = !!r[2];
  const phase = r[3] == null || r[3] === '' || r[3] === '-' ? null : String(r[3]);
  const patN = r[4] == null || r[4] === '' || r[4] === '-' ? null : Number(r[4]);
  const pat = patN != null && isFinite(patN) ? Math.round(patN) : null;
  const fltN = r[5] == null || r[5] === '' || r[5] === '-' ? null : Number(r[5]);
  const flt = fltN != null && isFinite(fltN) ? +Number(fltN).toFixed(6) : null;
  return invKey(id, wear, st, phase, pat, flt);
}
function tradeRowFromKey(k, count) {
  const p = parseKey(k);
  return [p.id, p.wear || 'FT', p.st ? 1 : 0, p.phase || null, p.pat == null ? null : p.pat, p.flt == null ? null : p.flt, Math.max(1, Math.round(count) || 1)];
}
function tradeRowsEqual(a, b) {
  try { return JSON.stringify(a || []) === JSON.stringify(b || []); } catch (e) { return false; }
}
function tradeSnapHas(offer, accept, items) {
  try {
    const pack = tradeUI.pack;
    const s = pack && pack.snaps ? pack.snaps.get(String(offer.toId)) : null;
    if (!s || !Array.isArray(s.inv)) return true;
    if ((Number(s.at) || 0) < (Number(accept.at) || 0)) return true; // снапшот старее принятия — доверяем подписи
    const have = new Map();
    for (const r of s.inv) {
      if (!Array.isArray(r) || r.length < 7) continue;
      const k = tradeRowKey(r);
      if (k) have.set(k, (have.get(k) || 0) + (Number(r[6]) || 0));
    }
    for (const it of items || []) {
      const k = tradeRowKey(it);
      const need = Number(it[6]) || 0;
      if (!k || (have.get(k) || 0) < need) return false;
    }
    return true;
  } catch (e) { return true; }
}

/* вычисляет актуальные офферы, статусы и локальные резервы */
function tradeDerive() {
  const pack = tradeUI.pack || { ids: new Map(), snaps: new Map(), offers: [], accepts: [], confirms: [], cancels: new Map() };
  const O = window.GameOnline;
  const myId = String(G.state.playerId || '');
  const myPub = (O && O.getPub) ? String(O.getPub() || '') : '';
  const pubOf = id => {
    if (String(id) === myId) return myPub;
    const r = pack.ids && pack.ids.get ? pack.ids.get(String(id)) : null;
    return r ? String(r.pub || '') : '';
  };
  const applied = (G.state.trades && G.state.trades.applied) || {};
  const now = Date.now();
  const MAX_AGE = 7 * 24 * 3600 * 1000;
  const accByOffer = new Map(), cfByOffer = new Map();
  for (const a of pack.accepts || []) {
    const prev = accByOffer.get(a.offerId);
    if (!prev || (a.at || 0) >= (prev.at || 0)) accByOffer.set(a.offerId, a);
  }
  for (const c of pack.confirms || []) {
    const prev = cfByOffer.get(c.offerId);
    if (!prev || (c.at || 0) >= (prev.at || 0)) cfByOffer.set(c.offerId, c);
  }
  const out = [];
  const reserved = new Map();
  const addRes = (rows) => {
    for (const r of rows || []) {
      const k = tradeRowKey(r);
      if (k) reserved.set(k, (reserved.get(k) || 0) + (Number(r[6]) || 0));
    }
  };
  for (const o of pack.offers || []) {
    if (!o || !o.offerId || !Array.isArray(o.items) || !o.items.length) continue;
    if (now - (o.at || 0) > MAX_AGE) continue;
    if (String(o.fromPub || '') !== pubOf(o.fromId)) continue;
    const toPub = pubOf(o.toId);
    const acc = accByOffer.get(o.offerId);
    let validAcc = null;
    if (acc && String(acc.fromId) === String(o.toId) && String(acc.toId) === String(o.fromId)) {
      if (toPub && String(acc.fromPub || '') === toPub) validAcc = acc;
      else if (!toPub) validAcc = acc;
    }
    const cancels = pack.cancels && pack.cancels.get ? (pack.cancels.get(o.offerId) || []) : [];
    const cancelled = cancels.some(c =>
      (String(c.fromId) === String(o.fromId) && String(c.fromPub) === String(o.fromPub)) ||
      (String(c.fromId) === String(o.toId) && (!toPub || String(c.fromPub) === toPub)));
    const cf = cfByOffer.get(o.offerId);
    let validCf = null;
    if (cf && String(cf.fromId) === String(o.fromId) && String(cf.fromPub) === String(o.fromPub)) {
      if (!validAcc || tradeRowsEqual(cf.itemsB, validAcc.items)) validCf = cf;
    }
    const isA = String(o.fromId) === myId;
    const isB = String(o.toId) === myId;
    const app = applied[o.offerId];
    let status = 'pending';
    if (app && app.ok !== false) status = 'done';
    else if (cancelled) status = 'cancelled';
    else if (validCf && validAcc) status = isA ? 'done' : (isB ? 'confirm' : 'waiting');
    else if (validAcc) status = isA ? 'ready' : (isB ? 'waiting' : 'pending');
    else if (!isA && !isB) continue;
    const item = {
      offerId: o.offerId, fromId: o.fromId, toId: o.toId, fromPub: o.fromPub,
      items: o.items, counter: validAcc ? validAcc.items : [], acceptAt: validAcc ? validAcc.at : 0,
      confirmAt: validCf ? validCf.at : 0, at: o.at, cancelAt: cancels.reduce((m, c) => Math.max(m, c.at || 0), 0),
      status, isA, isB, role: isA ? 'A' : (isB ? 'B' : ''),
    };
    out.push(item);
    /* резервы: мои предметы в открытых сделках */
    if (status === 'pending' || status === 'ready') {
      if (isA) addRes(item.items);
      if (isB) addRes(item.counter);
    } else if (status === 'waiting') {
      if (isA) addRes(item.items);
      if (isB) addRes(item.counter);
    }
  }
  out.sort((a, b) => (b.at || 0) - (a.at || 0));
  return { list: out, reserved, myId, myPub, applied };
}

/* сколько копий этого варианта занято в открытых трейдах (для рынка/продажи) */
function tradeReservedCount(k) {
  try {
    const d = tradeDerive();
    return d.reserved.get(k) || 0;
  } catch (e) { return 0; }
}
function tradeFreeAvail(k) {
  try {
    const d = tradeDerive();
    return Math.max(0, freeItemCount(k) - (d.reserved.get(k) || 0));
  } catch (e) { return freeItemCount(k); }
}

function tradeItemMeta(row) {
  const it = G.items.get(String(row[0] || ''));
  return {
    it,
    img: it ? itemImg(it) : '',
    name: it ? (it.w + (it.s ? ' | ' + it.s : '')) : String(row[0] || '?'),
    sub: [String(row[1] || ''), row[2] ? 'ST' : '', row[3] || ''].filter(Boolean).join(' · '),
    color: it ? rarityOf(it.r).color : '#8891a5',
    qty: Number(row[6]) || 1,
  };
}
function tradeRowsHtml(rows, emptyText) {
  if (!rows || !rows.length) return `<div class="muted tr-empty">${adminEsc(emptyText || 'Пусто')}</div>`;
  return `<div class="tr-items">${rows.map(r => {
    const m = tradeItemMeta(r);
    const pn = r[4] != null && r[4] !== '-' && r[4] !== '' ? `#${r[4]}` : '';
    return `<div class="tr-item" style="--c:${m.color}">
      <img src="${m.img}" alt="" loading="lazy" decoding="async">
      <div class="tr-item-t"><b>${adminEsc(m.name)}</b><span>${adminEsc(m.sub)}${pn ? ' · ' + adminEsc(pn) : ''}</span></div>
      <em>×${m.qty}</em>
    </div>`;
  }).join('')}</div>`;
}
function tradeFreeEntries() {
  return invEntries().filter(e => tradeFreeAvail(e.k) > 0);
}

function tradeSelRows(map) {
  const rows = [];
  for (const k in map) {
    const n = Math.round(Number(map[k]) || 0);
    if (!(n > 0)) continue;
    if (!G.items.get(parseKey(k).id)) continue;
    rows.push(tradeRowFromKey(k, n));
  }
  return rows;
}
function tradeSelTotal(map) {
  return Object.values(map || {}).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
}
function tradeAddSel(map, k) {
  const avail = tradeFreeAvail(k);
  const cur = Math.max(0, Math.round(Number(map[k]) || 0));
  if (cur >= avail) { toast('Больше нельзя', 'Все свободные копии уже выбраны или в резерве', 'info'); return false; }
  map[k] = cur + 1;
  return true;
}

function tradeCheckRowsFree(rows, skipOfferId) {
  /* проверка свободных копий без учёта резерва этой же сделки */
  const d = tradeDerive();
  const need = new Map();
  for (const r of rows || []) {
    const k = tradeRowKey(r);
    if (!k) return 'Предмет не найден в игре';
    need.set(k, (need.get(k) || 0) + (Number(r[6]) || 0));
  }
  for (const [k, n] of need) {
    const free = freeItemCount(k);
    if (free < n) return 'Не хватает свободных копий (ограниченные админом предметы передавать нельзя)';
  }
  return '';
}

/* применить сделку локально: role 'A' — отправитель подтверждает, 'B' — получатель видит подтверждение */
function tradeApplyLocal(offer, role, counterItems) {
  const s = G.state;
  if (!s.trades || typeof s.trades !== 'object') s.trades = { applied: {}, banned: false, banReason: '' };
  if (!s.trades.applied || typeof s.trades.applied !== 'object') s.trades.applied = {};
  if (s.trades.applied[offer.offerId]) return { ok: false, msg: 'Сделка уже обработана' };
  const give = role === 'A' ? offer.items : (counterItems || []);
  const take = role === 'A' ? (counterItems || []) : offer.items;
  /* мои отдаваемые предметы: только свободные */
  const need = new Map();
  for (const r of give) {
    const k = tradeRowKey(r);
    if (!k) return { ok: false, msg: 'Некорректный предмет в сделке' };
    need.set(k, (need.get(k) || 0) + (Number(r[6]) || 0));
  }
  for (const [k, n] of need) {
    if (freeItemCount(k) < n) return { ok: false, msg: 'Не хватает свободных копий для сделки (ограниченные передавать нельзя)' };
  }
  for (const [k, n] of need) {
    if (!removeFreeItem(k, n)) return { ok: false, msg: 'Не удалось списать предметы' };
  }
  const got = [];
  for (const r of take) {
    const it = G.items.get(String(r[0] || ''));
    if (!it) continue;
    const wear = /^(FN|MW|FT|WW|BS)$/.test(String(r[1] || '')) ? String(r[1]) : 'FT';
    const st = !!r[2];
    const phase = r[3] == null || r[3] === '-' || r[3] === '' ? null : String(r[3]);
    const pat = r[4] == null || r[4] === '-' || r[4] === '' ? null : Number(r[4]);
    const flt = r[5] == null || r[5] === '-' || r[5] === '' ? null : Number(r[5]);
    const cnt = Math.max(1, Math.min(99, Math.round(Number(r[6]) || 1)));
    for (let i = 0; i < cnt; i++) addItem(it.id, wear, st, phase, pat, flt, false);
    got.push((it.w || '') + (it.s ? ' | ' + it.s : '') + (cnt > 1 ? ' ×' + cnt : ''));
  }
  s.trades.applied[offer.offerId] = { role, at: Date.now(), fromId: offer.fromId, toId: offer.toId };
  saveGame();
  try { if (window.GameAch) window.GameAch.sync(); } catch (e) {}
  try { updateHeaderStats(); updateNavBadges(); renderProfile(); } catch (e) {}
  const otherId = role === 'A' ? offer.toId : offer.fromId;
  try {
    addNotification({
      id: 'tr-' + offer.offerId + '-' + role,
      title: role === 'A' ? 'Сделка подтверждена' : 'Сделка завершена',
      sub: `ID ${otherId} · получено: ${got.join(', ') || 'ничего'}`,
      personal: true,
    });
  } catch (e) {}
  return { ok: true, msg: got.length ? 'Получено: ' + got.join(', ') : 'Сделка завершена' };
}

async function tradeLoad(force) {
  const O = window.GameOnline;
  if (tradeUI.busy) return;
  if (!force && tradeUI.loaded && Date.now() - tradeUI.lastAt < 12000) return;
  if (!O || !O.fetchTrades) { tradeUI.online = false; tradeUI.err = 'Модуль трейдов недоступен'; tradeUI.loaded = true; tradeUI.pack = { ids: new Map(), snaps: new Map(), offers: [], accepts: [], confirms: [], cancels: new Map() }; renderTrades(); return; }
  tradeUI.busy = true;
  tradeUI.err = '';
  let res = null;
  try { res = await O.fetchTrades(); } catch (e) { res = { online: false, error: String(e && e.message || e) }; }
  tradeUI.busy = false;
  tradeUI.loaded = true;
  tradeUI.lastAt = Date.now();
  if (res && res.online) {
    tradeUI.online = true;
    tradeUI.pack = res;
  } else {
    tradeUI.online = false;
    tradeUI.err = (res && res.error === 'offline') ? 'Нет интернета — показываю последние данные' : 'Не удалось получить данные с релеев';
    if (!tradeUI.pack) tradeUI.pack = res || { ids: new Map(), snaps: new Map(), offers: [], accepts: [], confirms: [], cancels: new Map() };
  }
  await tradeProcessRemote();
  if (currentPage === 'trades') renderTrades();
}

async function tradeProcessRemote() {
  /* получатель B применяет сделку, когда увидел подтверждение A */
  const d = tradeDerive();
  for (const o of d.list) {
    if (o.status !== 'confirm' || !o.isB) continue;
    if (G.state.trades && G.state.trades.applied && G.state.trades.applied[o.offerId]) continue;
    const r = tradeApplyLocal(o, 'B', o.counter);
    if (r && r.ok) {
      try { toast('Трейд завершён', r.msg, 'gold'); Audio2.chime(); } catch (e) {}
    }
  }
}

function tradeBanned() {
  return !!(G.state.trades && G.state.trades.banned);
}

async function tradePublish(stage, offerId, body) {
  const O = window.GameOnline;
  if (!O || !O.publishTradeEvent) { toast('Трейды недоступны', 'Нет модуля Nostr', 'bad'); return null; }
  if (tradeBanned()) { toast('Трейды запрещены', (G.state.trades && G.state.trades.banReason) || 'Администратор запретил тебе обмен', 'bad'); return null; }
  if (tradeUI.busy) return null;
  tradeUI.busy = true;
  let r = null;
  try { r = await O.publishTradeEvent(stage, offerId, body); } catch (e) { r = { ok: false, error: String(e && e.message || e) }; }
  tradeUI.busy = false;
  if (!r || !r.ok) { toast('Не удалось отправить', (r && r.error) || 'Проверь интернет', 'bad'); return null; }
  return r;
}

async function tradeCreate() {
  const s = G.state;
  const toId = String(tradeUI.toId || '').replace(/\D/g, '').slice(0, 6);
  if (!/^\d{6}$/.test(toId)) { toast('Неверный ID', 'ID получателя — 6 цифр', 'bad'); return; }
  if (toId === s.playerId) { toast('Это твой ID', 'Нельзя отправить предложение самому себе', 'bad'); return; }
  const rows = tradeSelRows(tradeUI.sel);
  if (!rows.length) { toast('Выбери предметы', 'Отметь хотя бы один свободный скин из инвентаря', 'bad'); return; }
  const bad = tradeCheckRowsFree(rows);
  if (bad) { toast('Нельзя отправить', bad, 'bad'); return; }
  const O = window.GameOnline;
  const offerId = O && O.genTradeOfferId ? O.genTradeOfferId() : '';
  if (!offerId) { toast('Ошибка', 'Не удалось создать сделку', 'bad'); return; }
  const body = { fromId: s.playerId, toId, items: rows };
  const r = await tradePublish('offer', offerId, body);
  if (!r) return;
  try {
    if (!tradeUI.pack) tradeUI.pack = { ids: new Map(), snaps: new Map(), offers: [], accepts: [], confirms: [], cancels: new Map() };
    tradeUI.pack.offers.push({ offerId, fromId: s.playerId, fromPub: (O && O.getPub) ? O.getPub() : '', toId, items: rows, at: r.at || Date.now() });
  } catch (e) {}
  tradeUI.sel = {};
  try { Audio2.chime(); toast('Предложение отправлено', 'ID ' + toId + ' · ждём ответа', 'gold'); } catch (e) {}
  renderTrades();
  tradeLoad(true);
}

async function tradeAccept(offerId, counterRows) {
  const d = tradeDerive();
  const o = d.list.find(x => x.offerId === offerId);
  if (!o || !o.isB || o.status !== 'pending') return;
  const bad = tradeCheckRowsFree(counterRows, offerId);
  if (bad) { toast('Нельзя принять', bad, 'bad'); return; }
  const O = window.GameOnline;
  const body = { fromId: G.state.playerId, toId: o.fromId, items: counterRows };
  const r = await tradePublish('accept', offerId, body);
  if (!r) return;
  try {
    tradeUI.pack.accepts.push({ offerId, fromId: G.state.playerId, fromPub: (O && O.getPub) ? O.getPub() : '', toId: o.fromId, items: counterRows, at: r.at || Date.now() });
  } catch (e) {}
  tradeUI.counter[offerId] = {};
  try { Audio2.chime(); toast('Принято', 'Ждём подтверждения от ID ' + o.fromId, 'gold'); } catch (e) {}
  renderTrades();
  tradeLoad(true);
}

async function tradeConfirm(offerId) {
  const d = tradeDerive();
  const o = d.list.find(x => x.offerId === offerId);
  if (!o || !o.isA || o.status !== 'ready') return;
  const bad = tradeCheckRowsFree(o.items, offerId);
  if (bad) { toast('Нельзя подтвердить', bad, 'bad'); return; }
  const acc = (tradeUI.pack.accepts || []).filter(a => a.offerId === offerId).sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  if (!acc || (acc.fromId !== o.toId) || (acc.toId !== o.fromId)) { toast('Нет принятия', 'Получатель ещё не принял предложение', 'bad'); return; }
  if (!tradeSnapHas(o, acc, acc.items)) {
    toast('Получатель не подтвердил предметы', 'В его профиле нет встречных предметов — сделка отклонена', 'bad');
    return;
  }
  const O = window.GameOnline;
  const r = await tradePublish('confirm', offerId, { fromId: G.state.playerId, toId: o.toId, itemsB: acc.items });
  if (!r) return;
  const ap = tradeApplyLocal(o, 'A', acc.items);
  if (!ap.ok) { toast('Сделка не применена', ap.msg, 'bad'); return; }
  try {
    tradeUI.pack.confirms.push({ offerId, fromId: G.state.playerId, fromPub: (O && O.getPub) ? O.getPub() : '', itemsB: acc.items, at: r.at || Date.now() });
  } catch (e) {}
  try { Audio2.chime(); toast('Сделка подтверждена', ap.msg, 'gold'); } catch (e) {}
  renderTrades();
  tradeLoad(true);
}

async function tradeCancel(offerId) {
  const d = tradeDerive();
  const o = d.list.find(x => x.offerId === offerId);
  if (!o || (!o.isA && !o.isB) || o.status === 'done' || o.status === 'cancelled' || o.status === 'confirm') return;
  const O = window.GameOnline;
  const r = await tradePublish('cancel', offerId, { fromId: G.state.playerId, toId: o.isA ? o.toId : o.fromId });
  if (!r) return;
  try {
    if (!tradeUI.pack.cancels) tradeUI.pack.cancels = new Map();
    const arr = tradeUI.pack.cancels.get(offerId) || [];
    arr.push({ offerId, fromId: G.state.playerId, fromPub: (O && O.getPub) ? O.getPub() : '', at: r.at || Date.now() });
    tradeUI.pack.cancels.set(offerId, arr);
  } catch (e) {}
  try { toast(o.isA ? 'Предложение отменено' : 'Сделка отклонена', '', 'info'); } catch (e) {}
  renderTrades();
  tradeLoad(true);
}

function tradeStatusText(o) {
  if (o.status === 'done') return 'Завершена';
  if (o.status === 'cancelled') return 'Отменена';
  if (o.status === 'ready') return 'Ждёт твоего подтверждения';
  if (o.status === 'confirm') return 'Подтверждена — применяется';
  if (o.status === 'waiting') return o.isA ? 'Получатель принял — ждёт твоего подтверждения' : 'Ты принял — ждёт подтверждения';
  return o.isA ? 'Ждёт ответа получателя' : 'Новое входящее предложение';
}

function renderTrades() {
  const box = document.querySelector('#p-trades');
  if (!box) return;
  const s = G.state;
  const d = tradeDerive();
  const list = d.list;
  const incoming = list.filter(o => o.isB && o.status === 'pending');
  const ready = list.filter(o => o.isA && o.status === 'ready');
  const waitingB = list.filter(o => o.isB && o.status === 'waiting');
  const outgoing = list.filter(o => o.isA && (o.status === 'pending' || o.status === 'ready' || o.status === 'waiting'));
  const history = list.filter(o => o.status === 'done' || o.status === 'cancelled');
  if (tradeUI.tab === 'confirm' && !ready.length && waitingB.length) tradeUI.tab = 'outgoing';

  const tabs = [
    ['create', 'Создать', ''],
    ['incoming', 'Входящие', incoming.length || ''],
    ['confirm', 'Подтвердить', ready.length || ''],
    ['outgoing', 'Мои предложения', outgoing.length || ''],
    ['history', 'История', ''],
  ];
  const banned = tradeBanned();
  let inner = '';

  if (banned) {
    inner = `<div class="tr-banned"><b>Трейды запрещены администратором</b><span>${adminEsc((s.trades && s.trades.banReason) || 'Обмен скинами с другими игроками для тебя временно недоступен.')}</span></div>`;
  } else if (tradeUI.tab === 'create') {
    const entries = tradeFreeEntries().slice(0, 120);
    const selCnt = tradeSelTotal(tradeUI.sel);
    inner = `
      <div class="tr-card">
        <h3 class="tr-h">Новое предложение</h3>
        <p class="muted tr-note">Выбери свободные скины из инвентаря и укажи ID игрока, которому хочешь их предложить. Получатель сможет принять сделку и добавить встречные скины, а ты — подтвердить обмен. Скины, полученные от администратора или купленные за выданные им деньги, передавать нельзя — они помечены и не участвуют в трейдах.</p>
        <div class="admin-row tr-to-row">
          <input class="admin-input" id="tr-to" placeholder="ID получателя (6 цифр)" maxlength="6" inputmode="numeric" value="${adminEsc(tradeUI.toId)}" autocomplete="off" spellcheck="false">
          <button class="btn primary" id="tr-send" ${selCnt ? '' : 'disabled'}>Отправить предложение${selCnt ? ` (${selCnt})` : ''}</button>
        </div>
        ${selCnt ? `<div class="tr-sel"><div class="tr-sel-head"><span>В предложении</span><button class="btn ghost small" id="tr-sel-clear">Очистить</button></div>${tradeRowsHtml(tradeSelRows(tradeUI.sel), 'Ничего не выбрано')}</div>` : ''}
        <div class="tr-sub">Твои свободные скины <span class="muted">${entries.length ? 'клик по карточке — добавить копию' : ''}</span></div>
        <div class="tr-grid">
          ${entries.map(e => {
            const rr = rarityOf(e.it.r);
            const avail = tradeFreeAvail(e.k);
            const picked = Math.max(0, Number(tradeUI.sel[e.k]) || 0);
            return `<button type="button" class="tr-card-item${picked ? ' on' : ''}" style="--c:${rr.color}" data-tr-pick="create:${encodeURIComponent(e.k)}" ${avail > picked ? '' : 'disabled'}>
              ${e.st ? '<i class="st-tag">ST</i>' : ''}
              <span class="tr-avail">${picked ? picked + ' / ' : ''}${avail}</span>
              <img src="${itemImg(e.it)}" alt="" loading="lazy" decoding="async">
              <b>${adminEsc(e.it.w)}</b><span>${adminEsc(e.it.s)}${e.phase ? ' · ' + adminEsc(e.phase) : ''}</span>
            </button>`;
          }).join('') || `<div class="empty-state">Нет свободных скинов для трейда. Открой кейс или купи скин на рынке — админские подарки передавать нельзя.</div>`}
        </div>
      </div>`;
  } else if (tradeUI.tab === 'incoming') {
    inner = incoming.length ? incoming.map(o => {
      const cmap = tradeUI.counter[o.offerId] || {};
      const rows = tradeSelRows(cmap);
      const entries = tradeFreeEntries().slice(0, 120);
      return `<div class="tr-card tr-offer">
        <div class="tr-offer-head">
          <div><b>Входящее предложение</b><span class="muted">от ID ${adminEsc(o.fromId)} · ${tradeTimeText(o.at)}</span></div>
          <div class="tr-offer-btns">
            <button class="btn green small" data-tr-accept="${adminEsc(o.offerId)}">Принять${rows.length ? ` (+${tradeSelTotal(cmap)})` : ''}</button>
            <button class="btn red small" data-tr-cancel="${adminEsc(o.offerId)}">Отклонить</button>
          </div>
        </div>
        <div class="tr-col2">
          <div><div class="tr-sub">Тебе предлагают</div>${tradeRowsHtml(o.items)}</div>
          <div><div class="tr-sub">Твои встречные скины <span class="muted">необязательно</span></div>${rows.length ? tradeRowsHtml(rows) : '<div class="muted tr-empty">Без встречных предметов — просто подарок</div>'}</div>
        </div>
        <div class="tr-sub">Добавить свои свободные скины во встречное предложение</div>
        <div class="tr-grid">
          ${entries.map(e => {
            const rr = rarityOf(e.it.r);
            const avail = tradeFreeAvail(e.k);
            const picked = Math.max(0, Number(cmap[e.k]) || 0);
            return `<button type="button" class="tr-card-item${picked ? ' on' : ''}" style="--c:${rr.color}" data-tr-pick="inc:${adminEsc(o.offerId)}:${encodeURIComponent(e.k)}" ${avail > picked ? '' : 'disabled'}>
              ${e.st ? '<i class="st-tag">ST</i>' : ''}
              <span class="tr-avail">${picked ? picked + ' / ' : ''}${avail}</span>
              <img src="${itemImg(e.it)}" alt="" loading="lazy" decoding="async">
              <b>${adminEsc(e.it.w)}</b><span>${adminEsc(e.it.s)}${e.phase ? ' · ' + adminEsc(e.phase) : ''}</span>
            </button>`;
          }).join('') || '<div class="empty-state">Нет свободных скинов для встречного предложения</div>'}
        </div>
      </div>`;
    }).join('') : `<div class="tr-card"><div class="empty-state">Входящих предложений нет. Твой ID: <b>${adminEsc(s.playerId)}</b> — покажи его другу, чтобы он отправил тебе трейд.</div></div>`;
  } else if (tradeUI.tab === 'confirm') {
    inner = ready.length ? ready.map(o => `<div class="tr-card tr-offer">
      <div class="tr-offer-head">
        <div><b>Подтверждение сделки</b><span class="muted">получатель ID ${adminEsc(o.toId)} принял · ${tradeTimeText(o.acceptAt || o.at)}</span></div>
        <div class="tr-offer-btns">
          <button class="btn primary small" data-tr-confirm="${adminEsc(o.offerId)}">Подтвердить сделку</button>
          <button class="btn red small" data-tr-cancel="${adminEsc(o.offerId)}">Отменить</button>
        </div>
      </div>
      <div class="tr-col2">
        <div><div class="tr-sub">Ты отдаёшь</div>${tradeRowsHtml(o.items)}</div>
        <div><div class="tr-sub">Ты получаешь</div>${tradeRowsHtml(o.counter, 'Без встречных предметов')}</div>
      </div>
    </div>`).join('') : `<div class="tr-card"><div class="empty-state">Нет сделок, ожидающих твоего подтверждения</div></div>`;
  } else if (tradeUI.tab === 'outgoing') {
    inner = (outgoing.length || waitingB.length) ? outgoing.concat(waitingB).map(o => `<div class="tr-card tr-offer">
      <div class="tr-offer-head">
        <div><b>${o.isA ? 'Твоё предложение' : 'Ты принял предложение'} · ID ${adminEsc(o.isA ? o.toId : o.fromId)}</b><span class="muted">${tradeStatusText(o)} · ${tradeTimeText(o.at)}</span></div>
        <div class="tr-offer-btns">
          ${o.isA && o.status === 'ready' ? `<button class="btn primary small" data-tr-confirm="${adminEsc(o.offerId)}">Подтвердить</button>` : ''}
          <button class="btn red small" data-tr-cancel="${adminEsc(o.offerId)}">${o.isA ? 'Отменить' : 'Отклонить'}</button>
        </div>
      </div>
      <div class="tr-col2">
        <div><div class="tr-sub">${o.isA ? 'Ты отдаёшь' : 'Ты получаешь'}</div>${tradeRowsHtml(o.items)}</div>
        <div><div class="tr-sub">${o.isA ? 'Ты получаешь' : 'Ты отдаёшь'}${o.counter.length ? '' : ' (встречные не выбраны)'}</div>${tradeRowsHtml(o.counter, 'Пока ничего')}</div>
      </div>
    </div>`).join('') : `<div class="tr-card"><div class="empty-state">Открытых предложений нет</div></div>`;
  } else {
    inner = history.length ? history.map(o => `<div class="tr-card tr-offer">
      <div class="tr-offer-head">
        <div><b>${o.isA ? 'Ты → ID ' + adminEsc(o.toId) : 'ID ' + adminEsc(o.fromId) + ' → Ты'}</b><span class="muted">${tradeStatusText(o)} · ${tradeTimeText(o.at)}</span></div>
      </div>
      <div class="tr-col2">
        <div><div class="tr-sub">От ID ${adminEsc(o.fromId)}</div>${tradeRowsHtml(o.items)}</div>
        <div><div class="tr-sub">От ID ${adminEsc(o.toId)}</div>${tradeRowsHtml(o.counter, 'Ничего')}</div>
      </div>
    </div>`).join('') : `<div class="tr-card"><div class="empty-state">История пуста</div></div>`;
  }

  box.innerHTML = `
    <div class="tr-head">
      <div class="tr-id">Твой ID: <b>${adminEsc(s.playerId)}</b> <button class="btn ghost small" id="tr-copy-id">Копировать</button></div>
      <div class="tr-head-r">
        <span class="tr-online ${tradeUI.online ? 'on' : ''}">${tradeUI.busy ? 'Обмен с релеями…' : tradeUI.online ? 'На связи' : (tradeUI.err || 'Нет сети')}</span>
        <button class="btn ghost small" id="tr-refresh">${tradeUI.loaded ? 'Обновить' : 'Загрузить'}</button>
      </div>
    </div>
    <div class="chips tr-tabs">
      ${tabs.map(([k, label, badge]) => `<button type="button" class="chip ${tradeUI.tab === k ? 'on' : ''}" data-tr-tab="${k}">${label}${badge ? ` <b>${badge}</b>` : ''}</button>`).join('')}
    </div>
    ${inner}
  `;

  box.querySelector('#tr-copy-id').onclick = () => copyPlayerId();
  box.querySelector('#tr-refresh').onclick = () => tradeLoad(true);
  box.querySelectorAll('[data-tr-tab]').forEach(b => b.onclick = () => { tradeUI.tab = b.dataset.trTab; renderTrades(); });
  const toInp = box.querySelector('#tr-to');
  if (toInp) toInp.oninput = () => {
    const v = String(toInp.value || '').replace(/\D/g, '').slice(0, 6);
    if (toInp.value !== v) toInp.value = v;
    tradeUI.toId = v;
  };
  const sendBtn = box.querySelector('#tr-send');
  if (sendBtn) sendBtn.onclick = () => tradeCreate();
  const clearBtn = box.querySelector('#tr-sel-clear');
  if (clearBtn) clearBtn.onclick = () => { tradeUI.sel = {}; renderTrades(); };
  box.querySelectorAll('[data-tr-pick]').forEach(b => b.onclick = () => {
    const parts = String(b.dataset.trPick || '').split(':');
    const mode = parts[0];
    let map = null;
    if (mode === 'create') {
      map = tradeUI.sel;
      const k = decodeURIComponent(parts.slice(1).join(':'));
      if (tradeAddSel(map, k)) renderTrades();
    } else if (mode === 'inc') {
      const oid = parts[1];
      const k = decodeURIComponent(parts.slice(2).join(':'));
      if (!/^[a-z0-9]{8,40}$/.test(oid)) return;
      if (!tradeUI.counter[oid]) tradeUI.counter[oid] = {};
      map = tradeUI.counter[oid];
      if (tradeAddSel(map, k)) renderTrades();
    }
  });
  box.querySelectorAll('[data-tr-accept]').forEach(b => b.onclick = () => {
    const oid = b.dataset.trAccept;
    const rows = tradeSelRows(tradeUI.counter[oid] || {});
    tradeAccept(oid, rows);
  });
  box.querySelectorAll('[data-tr-confirm]').forEach(b => b.onclick = () => tradeConfirm(b.dataset.trConfirm));
  box.querySelectorAll('[data-tr-cancel]').forEach(b => b.onclick = () => tradeCancel(b.dataset.trCancel));
  if (!tradeUI.loaded && !tradeUI.busy) setTimeout(() => { try { tradeLoad(true); } catch (e) {} }, 20);
}

function tradeTimeText(ts) {
  const d = new Date(Number(ts) || 0);
  if (!isFinite(d.getTime()) || !ts) return '';
  const p = n => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/* =========================================================
   ОБЩИЕ ОБРАБОТЧИКИ
   ========================================================= */
function bindCommon(root) {
  root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  root.querySelectorAll('[data-open-prime]').forEach(b => b.onclick = () => { try { Audio2.click(); } catch (e) {} openPrimeShop(); });
  root.querySelectorAll('[data-item]').forEach(c => c.onclick = () => {
    const d = c.dataset;
    showItem(d.item, d.w || 'FT', true, d.st === '1', d.ph || null,
      d.pat != null && d.pat !== '' ? +d.pat : null,
      d.flt != null && d.flt !== '' ? +d.flt : null);
  });
}

function openOverlay(id) {
  const o = document.getElementById(id);
  if (o) o.classList.remove('hidden');
}
function closeOverlay(id) {
  const o = document.getElementById(id);
  if (o) o.classList.add('hidden');
}

const PAGE_RENDERERS = {
  home: renderHome,
  cases: renderCases,
  keys: renderKeys,
  market: renderMarket,
  skins: renderSkins,
  stickers: renderStickers,
  capsules: renderCapsules,
  agents: renderAgents,
  music: renderMusic,
  misc: renderMisc,
  inventory: renderInventory,
  trades: renderTrades,
  upgrade: renderUpgrade,
  contracts: renderContracts,
  wheel: renderWheel,
  tasks: renderTasks,
  battlepass: renderBattlepass,
  advent: renderAdvent,
  secret: renderSecret,
  notif: renderNotifications,
  promos: renderPromos,
  tops: renderTops,
  rating: renderRating,
  ach: renderAch,
  medals: renderMedals,
  profile: renderProfilePage,
  settings: renderSettings,
  admin: renderAdmin,
};

window.GamePages = {
  go, renderHome, renderCases, renderKeys, renderMarket, renderSkins, renderStickers,
  renderCapsules, renderAgents, renderMusic, renderMisc,
  renderInventory, renderTrades, renderUpgrade, renderContracts, renderWheel, renderTasks,
  renderBattlepass, renderAdvent, renderSecret, renderNotifications, renderPromos,
  renderTops, renderRating, renderAch, renderMedals, renderProfilePage,
  renderSettings, renderAdmin,
  initNY, nyTick, nyClaimAdvent, nyClaimAllAdvent, isNY, nyAdventToday, caseDiscount, casePriceNow,
  showItem, showCaseContents, openCaseFlow, openOverlay, closeOverlay,
  renderProfile, updateHeaderStats, updateNavBadges, bindCommon,
  PAGE_RENDERERS, drawItemChart, refreshTradeUI, askQty,
  tradeLoad, tradeReservedCount, tradeDerive, renderTrades,
  musicBarSync, musicBarTick, showMusicDetail, applyUiScale,
  containerById, buyCapsuleFlow, openCapsuleFlow, openContainers, showCapsuleDetail,
  buyKeysFlow, confirmHardReset,
  claimDailyCase, checkDailyCase, showDailyCase, openFavPicker, openBgPicker,
  closeOpenScreen,
  syncAdminCommands, autoRefreshBoards, refreshRating, loadTopsOnline,
  syncPromos, activatePromoCode, notifyPromo, addNotification, updateNotifBadge,
  startGameTour, maybeStartGameTour, syncBlockScreen, isBlocked,
  consumeDevOnce, ensureDevDelegation, adminHasAccess, adminHasDevFns, adminHasAdminPanel,
  openPlayerProfile,
  openPrimeShop, showPrimeOffer, maybeStartPrimeOffer, primeOfferMoneyTick, renderPrimeModal, paintPrimeEntryPoints,
};
