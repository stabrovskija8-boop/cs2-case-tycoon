/* =========================================================
   БАТЛ-ПАСС (горизонтальный, в стиле CS2)
   Слева — уровни, справа — превью награды,
   ниже — две дорожки: FREE PASS и GOLD PASS.
   ========================================================= */

/* уровни пасса: XP пасса = уровень игрока × 100 + очки за задания */
const BP_TIERS = 30;
const BP_PREMIUM_PRICE = 499000;
const BP_XP_PER_TIER = 1000;

/* награды: бесплатный трек и премиум-трек */
function bpTierRewards(tier, i) {
  const free =
    i === 0 ? { kind: 'money', value: 5000, label: '5 000 ₽' } :
    i === 4 ? { kind: 'case', label: 'Кейс «Фрактура»', case: 'case-fracture' } :
    i === 9 ? { kind: 'money', value: 25000, label: '25 000 ₽' } :
    i === 14 ? { kind: 'sticker', label: '3 наклейки', value: 3 } :
    i === 19 ? { kind: 'money', value: 60000, label: '60 000 ₽' } :
    i === 24 ? { kind: 'case', label: 'Кейс «Сны и кошмары»', case: 'case-dreams' } :
    i === 29 ? { kind: 'money', value: 200000, label: '200 000 ₽' } :
    { kind: 'money', value: 3000 + i * 1500, label: fmt(3000 + i * 1500) + ' ₽' };
  const premium =
    i === 2 ? { kind: 'agent', label: 'Агент CS2' } :
    i === 7 ? { kind: 'music', label: 'Музыкальный набор' } :
    i === 12 ? { kind: 'case', label: 'Кейс «Революция»', case: 'case-revolution' } :
    i === 17 ? { kind: 'money', value: 400000, label: '400 000 ₽' } :
    i === 22 ? { kind: 'case', label: 'Кейс «Перчатки»', case: 'case-glove' } :
    i === 26 ? { kind: 'money', value: 1500000, label: '1 500 000 ₽' } :
    i === 29 ? { kind: 'case', label: 'Топ-кейс' } :
    { kind: 'money', value: 12000 + i * 6000, label: fmt(12000 + i * 6000) + ' ₽' };
  return { free, premium };
}

/* картинка награды для превью */
function bpRewardImg(reward, i) {
  if (!reward) return '';
  if (reward.kind === 'case') {
    const c = (reward.case && G.cases.get(reward.case)) || G.caseList[G.caseList.length - 1];
    return c ? 'assets/img/' + c.img : '';
  }
  if (reward.kind === 'agent') {
    const a = G.agents[i % Math.max(1, G.agents.length)];
    return a ? 'assets/img/' + a.img : '';
  }
  if (reward.kind === 'music') {
    const m = G.music[(i * 7) % Math.max(1, G.music.length)];
    return m ? 'assets/img/' + m.img : '';
  }
  if (reward.kind === 'sticker') {
    const st = G.stickers[(i * 3) % Math.max(1, G.stickers.length)];
    return st ? 'assets/img/' + st.img : '';
  }
  return '';
}

/* сколько уровней пасса открыто: уровень игрока + бонус за задания и достижения */
function bpProgress() {
  const s = G.state;
  const tasksDone = (s.tasks || []).filter(t => t.claimed).length;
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
    if (!s.bp.claimed['f' + i]) n++;
    if (s.bp.premium && !s.bp.claimed['p' + i]) n++;
  }
  return n;
}

function bpGive(reward) {
  const s = G.state;
  if (reward.kind === 'money') { addMoney(reward.value || 0); return; }
  if (reward.kind === 'case') {
    const c = reward.case && G.cases.get(reward.case);
    const pickCase = c || G.caseList[G.caseList.length - 1];
    s.caseStock[pickCase.id] = (s.caseStock[pickCase.id] || 0) + 1;
    s.keyStock[pickCase.id] = (s.keyStock[pickCase.id] || 0) + 1;
    return;
  }
  if (reward.kind === 'sticker') {
    const pool = G.stickers.slice(0, 400);
    for (let k = 0; k < (reward.value || 1); k++) {
      const st = pool[(Math.random() * pool.length) | 0];
      if (st) addSticker(st.id, 1);
    }
    return;
  }
  if (reward.kind === 'agent') {
    const a = G.agents[(Math.random() * G.agents.length) | 0];
    if (a) s.agentsOwned[a.id] = (s.agentsOwned[a.id] || 0) + 1;
    return;
  }
  if (reward.kind === 'music') {
    const m = G.music[(Math.random() * G.music.length) | 0];
    if (m) s.musicOwned[m.id] = (s.musicOwned[m.id] || 0) + 1;
  }
}

const bpUI = { tab: 'reward', sel: 0 };

/* карточка уровня в горизонтальной ленте */
function bpTierCell(n, p, prem) {
  const i = n - 1;
  const { free, premium } = bpTierRewards(n, i);
  const unlocked = n <= p.tier;
  const claimedF = !!G.state.bp.claimed['f' + n];
  const claimedP = !!G.state.bp.claimed['p' + n];
  const cur = n === p.tier;

  const cell = (r, paid) => {
    const claimed = paid ? claimedP : claimedF;
    const can = paid ? (prem && unlocked && !claimed) : (unlocked && !claimed);
    const img = bpRewardImg(r, i);
    const locked = paid && !prem;
    return `<button class="bp-cell ${paid ? 'gold' : 'free'} ${unlocked ? '' : 'locked'} ${claimed ? 'taken' : ''} ${can ? 'can' : ''} ${bpUI.sel === i ? 'sel' : ''}"
        data-bptier="${n}" ${unlocked ? '' : 'disabled'} title="${r.label}">
      ${img ? `<img src="${img}" alt="" decoding="async">` : `<span class="bp-coin">₽</span>`}
      ${claimed ? '<i class="bp-cell-ok">✓</i>' : ''}
      ${locked && !claimed ? '<i class="bp-cell-lock">🔒</i>' : ''}
      ${can ? '<i class="bp-cell-glow"></i>' : ''}
    </button>`;
  };

  return `<div class="bp-col ${unlocked ? 'on' : ''} ${cur ? 'cur' : ''}">
    <div class="bp-col-n">${unlocked ? n : '🔒'}</div>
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
        return `<div class="bp-task ${complete ? 'done' : ''}">
          <div class="bp-task-ic">${t.icon}</div>
          <div class="bp-task-b">
            <div class="bp-task-n">${t.name}</div>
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
  const s = G.state;
  const p = bpProgress();
  const prem = s.bp.premium;
  const claimable = bpClaimable();

  if (!G.state.bp) G.state.bp = { claimed: {}, premium: false };
  if (bpUI.sel >= BP_TIERS) bpUI.sel = Math.max(0, p.tier - 1);

  const selN = clamp(bpUI.sel + 1, 1, BP_TIERS);
  const sel = bpTierRewards(selN, selN - 1);
  const selUnlocked = selN <= p.tier;
  const selClaimedF = !!s.bp.claimed['f' + selN];
  const selClaimedP = !!s.bp.claimed['p' + selN];
  const selImg = bpRewardImg(sel.free, selN - 1);
  const selImgGold = bpRewardImg(sel.premium, selN - 1);

  box.innerHTML = `
    <div class="bp-h">
      <div class="bp-h-head">
        <div class="bp-tabs">
          <button class="bp-tab ${bpUI.tab === 'reward' ? 'on' : ''}" data-bptab="reward">НАГРАДА</button>
          <button class="bp-tab ${bpUI.tab === 'tasks' ? 'on' : ''}" data-bptab="tasks">ЗАДАНИЯ</button>
        </div>
        <div class="bp-season">
          <div class="bp-season-t">DIA DE MUERTOS</div>
          <div class="bp-season-s">Сезон 1 · Батл-пасс</div>
        </div>
        <div class="bp-head-r">
          <div class="pill">Доступно: <b>${claimable}</b></div>
          <button class="btn ghost mini" id="bp-all" ${claimable ? '' : 'disabled'}>Забрать всё</button>
        </div>
      </div>

      ${bpUI.tab === 'tasks' ? bpTasksHtml() : `
      <div class="bp-h-top">
        <div class="bp-h-prog">
          <div class="bp-lvl">
            <svg viewBox="0 0 24 24"><path d="M12 2l8 4.5v9L12 22 4 15.5v-9z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7l4 2.2v4.4L12 16l-4-2.4V9.2z" opacity=".55"/></svg>
            <b>${p.tier}</b>
          </div>
          <div class="bp-prog-main">
            <div class="bp-xp-line"><b>${fmt(p.xpInTier)}</b> | ${fmt(BP_XP_PER_TIER)} BP</div>
            <div class="bp-bar"><i style="width:${p.pct}%"></i></div>
            <div class="bp-xp-sub">до конца сезона ${p.left} ур. · ${p.tasksDone} заданий · ${p.ach} достижений</div>
          </div>
          <button class="bp-gold-btn ${prem ? 'on' : ''}" id="bp-prem" ${prem ? 'disabled' : ''}>
            ${prem ? 'GOLD PASS АКТИВЕН' : `ПОЛУЧИТЬ GOLD PASS · ${fmtMoney(BP_PREMIUM_PRICE)}`}
          </button>
        </div>

        <div class="bp-h-detail">
          <div class="bp-detail-head">
            <div>
              <div class="bp-detail-t">Уровень ${selN}</div>
              <div class="bp-detail-s">${selUnlocked ? 'Открыт' : 'Закрыт'} · ${selN === p.tier ? 'текущий' : ''}</div>
            </div>
            <div class="bp-detail-ic">
              ${selImg
                ? `<img src="${selImg}" alt="" decoding="async">`
                : `<span>₽</span>`}
            </div>
          </div>
          <div class="bp-detail-rows">
            <div class="bp-drow gold">
              <span class="bp-drow-tag">GOLD</span>
              <span class="bp-drow-t">${sel.premium.label}</span>
              ${selClaimedP ? '<b class="bp-ok">✓</b>'
                : (prem && selUnlocked)
                  ? `<button class="bp-take" data-bp="p${selN}">Забрать</button>`
                  : `<b class="bp-lock">${prem ? 'закрыт' : 'нужен Gold'}</b>`}
            </div>
            <div class="bp-drow free">
              <span class="bp-drow-tag">FREE</span>
              <span class="bp-drow-t">${sel.free.label}</span>
              ${selClaimedF ? '<b class="bp-ok">✓</b>'
                : selUnlocked
                  ? `<button class="bp-take" data-bp="f${selN}">Забрать</button>`
                  : '<b class="bp-lock">закрыт</b>'}
            </div>
          </div>
          ${selImgGold ? `<div class="bp-detail-extra"><span>Gold-награда:</span><img src="${selImgGold}" alt="" decoding="async"></div>` : ''}
          <div class="bp-detail-note">Открой уровень, чтобы забрать награду. Gold Pass открывает вторую дорожку.</div>
        </div>
      </div>

      <div class="bp-h-pass">
        <div class="bp-h-labels">
          <div class="bp-h-label-spacer"></div>
          <div class="bp-h-label gold"><span>GOLD<br>PASS</span></div>
          <div class="bp-h-label free"><span>FREE<br>PASS</span></div>
        </div>
        <div class="bp-h-scroll" id="bp-scroll">
          <div class="bp-h-cols">
            ${Array.from({ length: BP_TIERS }, (_, i) => bpTierCell(i + 1, p, prem)).join('')}
          </div>
        </div>
      </div>`}
    </div>
  `;

  /* вкладки */
  box.querySelectorAll('[data-bptab]').forEach(b => b.onclick = () => {
    bpUI.tab = b.dataset.bptab;
    Audio2.click();
    renderBattlepass();
  });

  /* премиум */
  const premBtn = document.querySelector('#bp-prem');
  if (premBtn && !prem) premBtn.onclick = () => {
    if (!spendMoney(BP_PREMIUM_PRICE)) { toast('Не хватает денег', fmtMoney(BP_PREMIUM_PRICE), 'bad'); return; }
    s.bp.premium = true;
    saveGame(); Audio2.chime();
    toast('Gold Pass активирован', 'Теперь доступны обе награды', 'gold');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
  };

  /* выбор уровня в ленте */
  box.querySelectorAll('[data-bptier]').forEach(b => b.onclick = () => {
    const n = Number(b.dataset.bptier);
    if (!n) return;
    if (bpUI.sel === n - 1) {
      // повторный клик по выбранному уровню — забрать доступную награду
      const code = (prem && s.bp.claimed['f' + n] && !s.bp.claimed['p' + n]) ? 'p' + n : 'f' + n;
      if (!s.bp.claimed[code] && n <= p.tier) { claimBpTier(code); return; }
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
    bpGive(reward);
    s.bp.claimed[code] = 1;
    saveGame();
    Audio2.chime();
    toast('Награда пасса', reward.label, 'gold');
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
    saveGame();
    toast('Награда получена', `+${fmtMoney(t.reward)}`, 'good');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
    if (window.GameAch) window.GameAch.sync();
  });

  /* забрать всё */
  const allBtn = document.querySelector('#bp-all');
  if (allBtn) allBtn.onclick = () => {
    let got = 0;
    for (let n = 1; n <= bpProgress().tier; n++) {
      for (const paid of [false, true]) {
        if (paid && !s.bp.premium) continue;
        const code = (paid ? 'p' : 'f') + n;
        if (s.bp.claimed[code]) continue;
        const { free, premium } = bpTierRewards(n, n - 1);
        bpGive(paid ? premium : free);
        s.bp.claimed[code] = 1;
        got++;
      }
    }
    if (!got) return;
    saveGame(); Audio2.chime();
    toast('Награды пасса забраны', `${got} шт.`, 'gold');
    renderBattlepass(); updateNavBadges(); updateHeaderStats();
    if (window.GameAch) window.GameAch.sync();
  };

  /* прокрутка ленты к текущему уровню */
  const sc = document.querySelector('#bp-scroll');
  if (sc) {
    const cur = sc.querySelector('.bp-col.cur');
    if (cur) sc.scrollLeft = Math.max(0, cur.offsetLeft - sc.clientWidth / 2 + cur.offsetWidth / 2);
  }
}
