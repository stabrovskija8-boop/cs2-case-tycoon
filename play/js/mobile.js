/* =========================================================
   CS2 CASE TYCOON — мобильная оболочка (телефоны)
   Работает только при html.mob (класс ставит скрипт в <head>).
   Здесь: шторка меню, нижние вкладки, свайпы, свайп от края,
   синхронизация вкладок/бейджей и высота под мобильные браузеры.
   Логика игры (pages.js, core.js и т.д.) не меняется.
   ========================================================= */
'use strict';

(function () {
  const root = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TABS = ['home', 'cases', 'market', 'inventory'];
  const isMob = () => root.classList.contains('mob');
  /* короткая вибрация (только после первого касания — иначе Chrome ругается в консоли) */
  function haptic(ms) {
    try {
      if (!navigator.vibrate) return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate(ms);
    } catch (e) {}
  }

  /* ---------- высота под мобильный браузер (адресная строка, клавиатура) ---------- */
  function setVh() {
    let h = window.innerHeight || root.clientHeight || 0;
    try { if (window.visualViewport && window.visualViewport.height) h = window.visualViewport.height; } catch (e) {}
    if (h > 0) root.style.setProperty('--m-vh', Math.round(h) + 'px');
  }
  setVh();
  window.addEventListener('resize', setVh);
  window.addEventListener('orientationchange', () => { setTimeout(setVh, 120); setTimeout(setVh, 420); });
  try { window.visualViewport && window.visualViewport.addEventListener('resize', setVh); } catch (e) {}

  /* ---------- шторка меню (боковое меню .sidebar выезжает слева) ---------- */
  let drawerOpen = false;
  function openDrawer() {
    if (!isMob() || drawerOpen) return;
    drawerOpen = true;
    root.classList.add('m-drawer-open');
    const bd = $('#m-backdrop'); if (bd) bd.classList.add('on');
    haptic(6);
  }
  function closeDrawer() {
    if (!drawerOpen) return;
    drawerOpen = false;
    root.classList.remove('m-drawer-open');
    const bd = $('#m-backdrop'); if (bd) bd.classList.remove('on');
  }

  /* ---------- нижние вкладки ---------- */
  function activePage() {
    const on = $('.nav-item.on');
    return on && on.dataset.p ? on.dataset.p : '';
  }
  function syncTabs() {
    const p = activePage();
    $$('.m-tab').forEach(t => {
      const dp = t.dataset.p;
      t.classList.toggle('on', dp === p || (dp === '__more' && !!p && !TABS.includes(p)));
    });
  }
  function syncBadges() {
    const inv = $('#nav-inv'), mi = $('#m-tab-inv');
    if (inv && mi) {
      const v = (inv.textContent || '').trim();
      mi.textContent = v;
    }
    const more = $('#m-tab-more');
    if (more) {
      const hot = ['#nav-tasks', '#nav-bp', '#nav-notif'].some(s => {
        const e = $(s); return e && (e.textContent || '').trim();
      });
      more.classList.toggle('has-dot', hot);
    }
  }

  function goTab(p) {
    closeDrawer();
    const G = window.GamePages;
    if (!G || !G.go) return;
    haptic(6);
    if (activePage() === p) {
      const c = $('#content'); if (c) { try { c.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { c.scrollTop = 0; } }
      return;
    }
    G.go(p);
    syncTabs();
  }

  /* ---------- рынок: на телефоне фильтры свёрнуты в компактную панель ---------- */
  let mktOpen = false;
  function paintMarketFilters() {
    const f = $('#p-market .filters'); if (!f) return;
    f.classList.toggle('m-collapsed', !mktOpen);
    const btn = $('#m-f-toggle', f);
    if (btn) { const t = mktOpen ? 'Свернуть ▴' : 'Развернуть ▾'; if (btn.textContent !== t) btn.textContent = t; }
  }
  function enhanceMarket() {
    if (!isMob()) return;
    const f = $('#p-market .filters'); if (!f) return;
    const head = $('.f-head', f); if (!head) return;
    if (!$('#m-f-toggle', head)) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'm-f-toggle'; btn.className = 'm-f-toggle';
      btn.addEventListener('click', () => { mktOpen = !mktOpen; paintMarketFilters(); });
      const reset = $('#m-reset', head);
      if (reset) head.insertBefore(btn, reset); else head.appendChild(btn);
    }
    const first = $('.f-group', f);
    if (first) first.classList.toggle('m-f-search', !!$('.f-search', first));
    paintMarketFilters();
  }

  /* ---------- свайпы: от левого края — открыть меню, влево по меню — закрыть ---------- */
  let sw = null;
  function onTouchStart(e) {
    if (!isMob() || !e.touches || e.touches.length !== 1) { sw = null; return; }
    const t = e.touches[0];
    const openOv = $('.overlay:not(.hidden)');
    if (drawerOpen) {
      const sb = $('#sidebar');
      if (sb && sb.contains(e.target)) sw = { mode: 'close', x: t.clientX, y: t.clientY };
      return;
    }
    if (openOv) return;
    /* только от самого левого края и не из полей ввода */
    if (t.clientX <= 24 && t.clientY > 60 && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) {
      sw = { mode: 'open', x: t.clientX, y: t.clientY };
    }
  }
  function onTouchMove(e) {
    if (!sw || !e.touches || !e.touches.length) return;
    const t = e.touches[0];
    const dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
    if (sw.mode === 'open' && dx > 46 && Math.abs(dy) < 40) { sw = null; openDrawer(); }
    else if (sw.mode === 'close' && dx < -46 && Math.abs(dy) < 40) { sw = null; closeDrawer(); }
  }
  function onTouchEnd() { sw = null; }

  /* ---------- запуск ---------- */
  function init() {
    syncTabs();
    syncBadges();

    const menuBtn = $('#m-menu');
    if (menuBtn) menuBtn.addEventListener('click', openDrawer);
    /* логотип в шапке — на главную (как иконка приложения) */
    const logoBtn = $('#m-logo');
    if (logoBtn) logoBtn.addEventListener('click', () => goTab('home'));
    const bd = $('#m-backdrop');
    if (bd) bd.addEventListener('click', closeDrawer);
    const dx = $('#m-drawer-x');
    if (dx) dx.addEventListener('click', closeDrawer);

    $$('.m-tab').forEach(t => {
      t.addEventListener('click', () => {
        const p = t.dataset.p;
        if (p === '__more') { openDrawer(); return; }
        goTab(p);
      });
    });

    /* клик по любому пункту меню в шторке — закрываем шторку */
    const sidebar = $('#sidebar');
    if (sidebar) {
      sidebar.addEventListener('click', e => {
        if (!isMob()) return;
        if (e.target.closest('.nav-item') || e.target.closest('#ny-side') || e.target.closest('#side-prime') || e.target.closest('[data-go]')) {
          setTimeout(closeDrawer, 40);
        }
      });
    }

    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });

    /* следим за сменой страницы: заголовок в шапке меняется в go() */
    const pt = $('#ptitle');
    if (pt) {
      const mo = new MutationObserver(() => { closeDrawer(); syncTabs(); });
      mo.observe(pt, { childList: true, characterData: true, subtree: true });
    }
    /* бейджи в меню обновляются в updateNavBadges() */
    const nav = $('#nav');
    if (nav) {
      const mo2 = new MutationObserver(syncBadges);
      mo2.observe(nav, { childList: true, characterData: true, subtree: true });
    }

    /* фильтры рынка: market рендерится заново при каждом изменении — донастраиваем */
    const pm = $('#p-market');
    if (pm) {
      const mo3 = new MutationObserver(enhanceMarket);
      mo3.observe(pm, { childList: true, subtree: true });
    }
    enhanceMarket();

    /* перешли из шторки по кнопке data-go (например, из профиля) — синхронизируем вкладки */
    document.addEventListener('click', e => {
      if (!isMob()) return;
      const g = e.target.closest('[data-go]');
      if (g) setTimeout(syncTabs, 60);
    });

    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchEnd, { passive: true });

    /* при выходе из мобильного режима (поворот в планшет / широкое окно) — закрываем шторку */
    window.addEventListener('resize', () => { if (!isMob()) closeDrawer(); syncTabs(); enhanceMarket(); });
    syncTabs();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.GameMobile = { isMobile: isMob, openDrawer, closeDrawer, syncTabs, syncBadges, setVh, enhanceMarket };
})();
