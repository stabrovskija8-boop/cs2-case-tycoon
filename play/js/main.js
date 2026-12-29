/* =========================================================
   CS2 CASE TYCOON — запуск приложения
   ========================================================= */
'use strict';

(async function boot() {
  const { initCore, G, $, $$, toast, saveGame, Audio2, Ambient, MusicPlayer } = window.GameCore;

  await initCore();

  const P = window.GamePages;

  // версия разработчика: заметная метка в шапке
  try {
    if (window.GameOnline && window.GameOnline.isDevBuild && window.GameOnline.isDevBuild()) {
      const vb = document.querySelector('#tb-version');
      if (vb) {
        vb.textContent = 'v3.7.7 · DEV';
        vb.title = 'Версия разработчика (админка по паролю)';
        vb.style.background = '#3a2a12';
        vb.style.color = '#ffc247';
      }
    }
  } catch (e) {}

  // ночная сова: заходил между 2 и 5 утра
  try {
    const h = new Date().getHours();
    if (h >= 2 && h < 5 && !G.state.stats.nightOwl) {
      G.state.stats.nightOwl = true;
      saveGame();
    }
  } catch (e) {}

  // фоновая музыка и плеер наборов
  Ambient.sync();
  // прослушивание набора приглушает фон, чтобы два трека не накладывались
  try {
    MusicPlayer.onUpdate(() => {
      try { Ambient.setDuck(MusicPlayer.isActive()); } catch (e) {}
    });
  } catch (e) {}

  // возобновляем звук после любого действия игрока (политика автоплея, возврат
  // из свёрнутого приложения): фон и плеер наборов сами проверят, играют ли они
  const kickAudio = () => {
    try { Ambient.sync(); } catch (e) {}
    try { MusicPlayer.ensurePlaying(); } catch (e) {}
  };
  ['pointerdown', 'keydown', 'click', 'touchend'].forEach(ev =>
    document.addEventListener(ev, kickAudio, { capture: true, passive: true }));

  // вернулись на вкладку, разблокировали экран или приложение снова активно — возвращаем музыку
  const wakeAudio = () => { if (!document.hidden) kickAudio(); };
  document.addEventListener('visibilitychange', wakeAudio);
  window.addEventListener('focus', wakeAudio);
  window.addEventListener('pageshow', wakeAudio);

  // таймер мини-плеера музыкальных наборов (и сторож плеера: трек не должен замолкать)
  setInterval(() => {
    if (document.hidden) return;
    try { MusicPlayer.ensurePlaying(); } catch (e) {}
    P.musicBarTick();
  }, 300);

  // ----- навигация -----
  // пункты внутри групп: клик по ссылке переходит, клик по заголовку раскрывает группу
  $$('.nav-item').forEach(item => {
    item.onclick = (e) => {
      e.stopPropagation();
      const g = item.closest('.nav-group');
      if (g) { g.classList.add('opened'); try { localStorage.setItem('navg_' + g.dataset.g, '1'); } catch (err) {} }
      Audio2.click();
      P.go(item.dataset.p);
    };
  });
  // быстрые кнопки в шапке: Рынок / Промокоды / Уведомления / Инвентарь
  $$('.top-quick[data-p]').forEach(b => {
    b.onclick = () => { Audio2.click(); P.go(b.dataset.p); };
  });
  const topTour = $('#top-tour');
  if (topTour) topTour.onclick = () => { try { P.startGameTour(); } catch (e) {} };
  // заметные кнопки статуса Prime в шапке и меню
  const topPrime = $('#top-prime');
  if (topPrime) topPrime.onclick = () => { try { P.openPrimeShop(); } catch (e) {} };
  const sidePrime = $('#side-prime');
  if (sidePrime) sidePrime.onclick = () => { try { P.openPrimeShop(); } catch (e) {} };
  $$('.nav-group').forEach(g => {
    let open = false;
    try { open = localStorage.getItem('navg_' + g.dataset.g) === '1'; } catch (e) {}
    if (open) g.classList.add('opened');
    const head = g.querySelector('.nav-group-head');
    if (head) head.onclick = (e) => {
      e.stopPropagation();
      Audio2.click();
      const now = !g.classList.contains('opened');
      g.classList.toggle('opened', now);
      try { localStorage.setItem('navg_' + g.dataset.g, now ? '1' : '0'); } catch (err) {}
    };
  });

  // ----- заголовок окна (desktop) -----
  const tb = {
    min: $('#tb-min'), max: $('#tb-max'), close: $('#tb-close'), full: $('#tb-full'),
  };
  const host = window.chrome && window.chrome.webview;
  /* в обычном браузере (сайт / GitHub Pages) оконных кнопок нет — помечаем body */
  if (!host) document.body.classList.add('is-browser');
  // C# ждёт строку — отправляем строку, а не объект
  const post = (msg) => { try { host && host.postMessage(String(msg)); } catch (e) {} };
  const toggleFull = () => {
    if (host) { post('fullscreen'); return; }
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    } catch (e) {}
  };
  if (tb.min) tb.min.onclick = () => post('minimize');
  if (tb.max) tb.max.onclick = () => post('maximize');
  if (tb.close) tb.close.onclick = () => post('close');
  if (tb.full) tb.full.onclick = toggleFull;
  // двойной клик по titlebar
  const drag = $('.tb-drag');
  if (drag) drag.ondblclick = () => { if (host) post('maximize'); };

  // F11 — полный экран (клавиши обрабатываем только в JS, без дубля из C#)
  document.addEventListener('keydown', e => {
    if (e.key === 'F11') { e.preventDefault(); toggleFull(); }
  });

  // состояние от C#
  if (host) {
    host.addEventListener('message', ev => {
      const d = ev.data;
      document.body.classList.toggle('is-fullscreen', d === 'state:fullscreen');
    });
  }

  // ----- глобальные закрытия -----
  // делегирование: модалки создаются динамически, статический биндинг их не ловил
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-close]');
    if (btn) { e.preventDefault(); P.closeOverlay(btn.dataset.close); }
  });
  $$('.overlay').forEach(ov => {
    ov.addEventListener('mousedown', e => {
      if (e.target === ov && ov.id !== 'ov-open') P.closeOverlay(ov.id);
    });
  });
  $('#open-close').onclick = () => P.closeOpenScreen();
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      /* окно открытия закрываем первым — иначе оно висело поверх игры */
      const ovOpen = document.querySelector('#ov-open');
      if (ovOpen && !ovOpen.classList.contains('hidden')) { P.closeOpenScreen(); return; }
      const open = $$('.overlay:not(.hidden)');
      if (open.length) {
        open.forEach(ov => ov.classList.add('hidden'));
      } else if (document.body.classList.contains('is-fullscreen')) {
        post('fullscreen');
      }
    }
  });

  // ----- тикеры -----
  let tickTimer = 0;
  setInterval(() => {
    if (document.hidden) return;
    P.updateHeaderStats();
  }, 4000);

  // обновление интерфейса страницы рынка раз в 5 сек
  setInterval(() => {
    if (document.hidden) return;
    if (P.PAGE_RENDERERS && document.querySelector('#p-market.on')) { /* мягко */ }
  }, 5000);

  // рынок
  setInterval(() => {
    if (document.hidden) return;
    window.GameMarket.marketTick();
    // лоты и заявки со своей ценой исполняются здесь же
    try { window.GameMarket.processOrders(); } catch (e) {}
    saveGame();
    if (document.querySelector('#p-market.on')) P.renderMarket();
    if (document.querySelector('#p-wheel.on')) {
      const t = document.querySelector('#wheel-timer');
      if (t) {
        // просто обновим таймеры
      }
    }
  }, 8000);

  // таймеры фортуны
  setInterval(() => {
    if (document.hidden) return;
    const t = document.querySelector('#wheel-timer');
    if (!t) return;
    const next = G.state.lastWheel + 86400000;
    const d = next - Date.now();
    if (d <= 0) { t.textContent = 'Доступно!'; return; }
    const h = Math.floor(d / 3600000), m = Math.floor((d % 3600000) / 60000), s = Math.floor((d % 60000) / 1000);
    t.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, 1000);

  // автосейв
  setInterval(saveGame, 10000);
  window.addEventListener('beforeunload', saveGame);

  // ----- запуск -----
  P.applyUiScale();
  P.renderProfile();
  P.updateHeaderStats();
  P.updateNavBadges();
  try { P.initNY(); } catch (e) {}
  P.go('home');
  try { P.syncBlockScreen(); } catch (e) {}
  try { P.consumeDevOnce(); } catch (e) {}

  // обучение по игре при первом запуске (после стартовых окон)
  setTimeout(() => {
    try { P.maybeStartGameTour(); } catch (e) {}
  }, 1200);

  // ежедневный кейс за вход
  setTimeout(() => {
    try { P.checkDailyCase(); } catch (e) {}
  }, 600);

  // промо-окно статуса Prime при запуске (не больше 3 показов за всю игру)
  setTimeout(() => {
    try { P.maybeStartPrimeOffer(); } catch (e) {}
  }, 2200);

  // внутри игры: предложить статус, когда баланс впервые позволяет купить Prime / Elite
  setInterval(() => {
    if (document.hidden) return;
    try { P.primeOfferMoneyTick(); } catch (e) {}
  }, 5000);

  // вернулся в приложение после полуночи — тоже дарим кейс
  let dailyTick = 0;
  setInterval(() => {
    if (document.hidden) return;
    if (++dailyTick < 20) return;   // раз в минуту
    dailyTick = 0;
    try { P.checkDailyCase(); } catch (e) {}
  }, 3000);

  // проверка достижений при старте (тихо, без тостов)
  if (window.GameAch) window.GameAch.sync(true);

  // ----- онлайн-рейтинг (Nostr) -----
  // при старте публикуем снапшот (с троттлингом) и обновляем его раз в минуту
  if (window.GameOnline && window.GameOnline.hasNostr()) {
    setTimeout(() => { try { window.GameOnline.schedulePublish(false); } catch (e) {} }, 3500);
    setInterval(() => {
      if (document.hidden) return;
      try { window.GameOnline.publishSnapshot(false); } catch (e) {}
    }, 60000);
    // команды администратора (деньги, предметы, шансы) — при старте и раз в минуту
    setTimeout(() => { try { P.syncAdminCommands(true); } catch (e) {} }, 2500);
    setInterval(() => {
      if (document.hidden) return;
      try { P.syncAdminCommands(false); } catch (e) {}
    }, 60000);
    // промокоды и подарки администратора — при старте и каждые 25 секунд
    setTimeout(() => { try { P.syncPromos(true); } catch (e) {} }, 3200);
    setInterval(() => {
      if (document.hidden) return;
      try { P.syncPromos(false); } catch (e) {}
    }, 25000);
    // трейды: проверка входящих и подтверждений каждые 25 секунд
    setTimeout(() => { try { P.tradeLoad(false); } catch (e) {} }, 5200);
    setInterval(() => {
      if (document.hidden) return;
      try { P.tradeLoad(false); } catch (e) {}
    }, 25000);
  }
  // авто-обновление «Топов» и «Рейтинга», пока страница открыта
  setInterval(() => {
    try { P.autoRefreshBoards(); } catch (e) {}
  }, 45000);

  // приветствие
  setTimeout(() => {
    if (G.state.stats.opened === 0) {
      toast('Добро пожаловать!', 'Начни с вкладки «Кейсы» — первые 25 000 ₽ уже на счету', 'gold');
    }
  }, 600);
})();
