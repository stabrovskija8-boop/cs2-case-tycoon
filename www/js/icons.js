/* =========================================================
   ИКОНКИ
   Вместо эмодзи по всему интерфейсу — аккуратные SVG.
   Использование: GameIcons.of('📦')  → строка <svg>...</svg>
                  GameIcons.svg('box') → строка <svg>...</svg>
   ========================================================= */
'use strict';

(function () {
  const P = {
    /* --- магазин / предметы --- */
    box: '<path d="M3 8.5 12 4l9 4.5v7L12 20 3 15.5z"/><path d="M3 8.5 12 13l9-4.5M12 13v7"/>',
    gift: '<path d="M4 11h16v9H4z"/><path d="M3 7.6h18V11H3zM12 7.6V20"/><path d="M12 7.6S11 3.6 8.8 3.6a2.2 2.2 0 0 0 0 4.4M12 7.6s1-4 3.2-4a2.2 2.2 0 0 1 0 4.4"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M4.2 10.2l.9 3.4-3.1 1.4M19.8 13.8l-.9-3.4 3.1-1.4M19.8 10.2l-.9 3.4 3.1 1.4M4.2 13.8l.9-3.4-3.1-1.4"/>',
    tree: '<path d="M12 3 7 10h3l-3 5h4v6h2v-6h4l-3-5h3z"/><path d="M12 3v18"/>',
    toolbox: '<rect x="3" y="8" width="18" height="11" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
    factory: '<path d="M3 20V9l5 3V9l5 3V9l5 3v8z"/><path d="M3 20h18M7 16h1.5M12 16h1.5M17 16h1.5"/>',
    knife: '<path d="M4 20l6-6"/><path d="M9 13 18 4l2 2-9 9z"/><path d="M13 9l2 2"/>',
    gloves: '<path d="M7 20V9a1.5 1.5 0 0 1 3 0V7a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3a1.5 1.5 0 0 1 3 0v5a4 4 0 0 1-4 4z"/>',
    gun: '<path d="M3 8h13l2 3h3v3h-6l-2 3H9l-1-3H3z"/><path d="M8 8v3"/>',
    sticker: '<path d="M4 4h16a1 1 0 0 1 1 1v9l-7 7H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M14 21v-6a1 1 0 0 1 1-1h6"/>',
    pin: '<path d="M12 3l2.4 5 5.6.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.6-.8z"/>',
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    disc: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3.5v3M12 17.5v3"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.6" y="13" width="4.4" height="7" rx="2"/><rect x="17" y="13" width="4.4" height="7" rx="2"/>',
    agent: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.6 3-6.2 7-6.2s7 2.6 7 6.2"/>',
    graffiti: '<path d="M4 20l4-9 5 5z"/><path d="M13 5h6M16 3v4M9 6l1.5 1.5M6 9l1.5 1.5"/>',
    patch: '<path d="M5 5h14v14H5z"/><path d="M9 9h6v6H9z"/>',
    keychain: '<circle cx="8" cy="8" r="4"/><path d="M11 11l4 4"/><circle cx="18" cy="18" r="3"/>',
    key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M17 17l2-2M14 14l2-2"/>',
    capsule: '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M12 7v10"/>',

    /* --- деньги --- */
    money: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/>',
    moneybag: '<path d="M12 3c1.6 2.2 3.2 3.6 3.2 5.2H8.8C8.8 6.6 10.4 5.2 12 3z"/><path d="M8.8 8.2c-3 2-4.6 4.6-4.6 7.6A6.2 6.2 0 0 0 12 21a6.2 6.2 0 0 0 7.8-5.2c0-3-1.6-5.6-4.6-7.6z"/>',
    bank: '<path d="M3 9.5 12 5l9 4.5"/><path d="M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l3 10h11l2-7H6"/>',
    tag: '<path d="M3 12 12 3h7v7L10 19z"/><circle cx="16" cy="8" r="1.3"/>',
    exchange: '<path d="M4 8h12l-2.5-2.5M20 16H8l2.5 2.5"/>',
    trendup: '<path d="M3 17l6-6 4 4 7-7"/><path d="M14 8h6v6"/>',
    chart: '<path d="M3 20h18"/><path d="M6.5 20v-6M11 20V8M15.5 20v-9M20 20V5"/>',
    wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16.5 14.5h1.5"/>',

    /* --- статус / награды --- */
    star: '<path d="M12 3.6l2.6 5.4 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.9l5.9-.9z"/>',
    sparkles: '<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="M18 15l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z"/>',
    crown: '<path d="M4 18h16l1.2-9.4-4.8 3.2L12 5.4 7.6 11.8 2.8 8.6z"/><path d="M4.6 18h14.8"/>',
    trophy: '<path d="M8 4h8v4.8a4 4 0 0 1-8 0z"/><path d="M8 5H5v1.8a3 3 0 0 0 3 3M16 5h3v1.8a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 20h7"/>',
    medal: '<path d="M8.4 3h7.2l-2 6.6H10.4z"/><circle cx="12" cy="15" r="5.2"/><path d="M12 12.4l.9 1.9 2 .3-1.4 1.4.3 2-1.8-1-1.8 1 .3-2L9.1 14.6l2-.3z"/>',
    medal1: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8l1.3 2.7 3 .4-2.2 2.1.5 3-2.6-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z"/>',
    shield: '<path d="M12 3 4.5 6v6c0 4.4 3.1 7.6 7.5 9 4.4-1.4 7.5-4.6 7.5-9V6z"/><path d="M9 12l2 2 4-4"/>',
    check: '<path d="M4 12.5 9 18 20 6"/>',
    fire: '<path d="M12 3s1.6 3 3.6 5S18 12 18 14.2A6 6 0 0 1 6 14.2c0-2.2 1-4.2 2.6-5.8C10 7 12 5 12 3z"/><path d="M12 20a2.6 2.6 0 0 1-2.6-2.6c0-1.5 2.6-4.4 2.6-4.4s2.6 2.9 2.6 4.4A2.6 2.6 0 0 1 12 20z"/>',
    bolt: '<path d="M13.5 2 5 13.5h5.4L9.5 22 19 10.2h-5.6z"/>',
    diamond: '<path d="M12 3 3.6 9.4 12 21l8.4-11.6z"/><path d="M3.6 9.4h16.8M8.6 9.4 12 3l3.4 6.4L12 21z"/>',
    gem: '<path d="M12 3 5 8.5 8 20h8l3-11.5z"/><path d="M5 8.5h14M9.5 8.5 12 20l2.5-11.5M9 3.4 9.5 8.5M15 3.4l-.5 5.1"/>',
    heart: '<path d="M12 20s-7-4.6-7-9.6A4 4 0 0 1 12 7.2a4 4 0 0 1 7 3.2c0 5-7 9.6-7 9.6z"/>',
    heartbreak: '<path d="M12 20s-7-4.6-7-9.6A4 4 0 0 1 12 7.2a4 4 0 0 1 7 3.2c0 5-7 9.6-7 9.6z"/><path d="M12 7.2 10 12h4l-2 5"/>',
    rocket: '<path d="M12 3c3 2.2 4.8 5.2 4.8 9l-1.8 4H9l-1.8-4C7.2 8.2 9 5.2 12 3z"/><circle cx="12" cy="10" r="1.6"/><path d="M9 16l-2 4.5 4-1.2M15 16l2 4.5-4-1.2"/>',
    truck: '<path d="M3 7h9v9H3z"/><path d="M12 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
    shop: '<path d="M3 8h18l-1.6 12H4.6z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
    inbox: '<path d="M3 13 5 5h14l2 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 10h6M9 14h6M9 18h4"/>',
    handshake: '<path d="M3 12l4.5-4.5 3 2.5 2-2 3 2 5.5-1v5l-4 3.5-3-2.5-2 2-4-2.5z"/>',
    books: '<path d="M4 5h6v15H4zM14 5h6v15h-6"/><path d="M7 5v15M17 5v15"/>',
    folders: '<path d="M3 7h6l2 2.5h10V19H3z"/><path d="M6.5 5h5l2 2.5h9"/>',
    picture: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l5-5 4 4 2.5-2.5L20 18"/>',
    palette: '<path d="M12 3a9 9 0 0 0 0 18c1.6 0 2.1-1 1.6-2.3-.7-1.5.2-2.4 1.8-2.4H17a4 4 0 0 0 4-4c0-5.2-4-9.3-9-9.3z"/><circle cx="8" cy="9" r="1.1"/><circle cx="12" cy="7" r="1.1"/><circle cx="16" cy="9.5" r="1.1"/><circle cx="7.5" cy="14" r="1.1"/>',
    bandage: '<path d="M4 14 14 4l6 6-10 10z"/><path d="M9 9l6 6"/>',
    helmet: '<path d="M4 13a8 8 0 0 1 16 0v2H4z"/><path d="M4 15v4h16v-4"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1"/>',
    wheel: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18"/>',
    slots: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 9v6M12 9v6M16 9v6"/>',
    clover: '<path d="M12 12a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 0a3 3 0 1 1 3-3 3 3 0 0 1-3 3zm0 0a3 3 0 1 0-3 3 3 3 0 0 0 3-3zm0 0a3 3 0 1 1 3 3 3 3 0 0 1-3-3z"/>',
    party: '<path d="M4 20 10 8l6 6z"/><path d="M14 4v2M18 6l-1.5 1.5M20 11h-2M17 15l-1.5-1.5"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
    hole: '<ellipse cx="12" cy="14" rx="8" ry="5"/><ellipse cx="12" cy="14" rx="3.6" ry="2"/>',
    hash: '<path d="M8.5 4 6.5 20M17 4l-2 16M4 9h16M3 15h16"/>',
    rainbow: '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M11 18a1 1 0 0 1 2 0"/>',
    target2: '<circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    flask: '<path d="M9.5 3h5M10.5 3v5.4L5.7 17a2 2 0 0 0 1.8 3h9a2 2 0 0 0 1.8-3l-4.8-8.6V3"/><path d="M7.8 15h8.4"/>',
    spark: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M6.6 6.6l2.8 2.8M14.6 14.6l2.8 2.8M17.4 6.6l-2.8 2.8M9.4 14.6l-2.8 2.8"/>',

    /* --- служебные иконки --- */
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.6 2.6 0 1 1 3.6 2.4c-.7.3-1 1-1 1.7v.4"/><circle cx="12" cy="17.4" r=".9" fill="currentColor" stroke="none"/>',
    cross: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    wolf: '<circle cx="7" cy="8" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="8" r="2"/><path d="M12 11c3 0 5.5 2 5.5 4.4S15 20 12 20s-5.5-2.1-5.5-4.6S9 11 12 11z"/>',
    cat: '<path d="M5 9 4 4l4.2 2.6A6.6 6.6 0 0 1 15.8 6.6L20 4l-1 5v4a7 7 0 0 1-14 0z"/><circle cx="9.5" cy="11" r="1"/><circle cx="14.5" cy="11" r="1"/>',
    ghost: '<path d="M6 20V11a6 6 0 0 1 12 0v9l-3-2-3 2-3-2z"/><circle cx="9.6" cy="10.4" r="1"/><circle cx="14.4" cy="10.4" r="1"/>',
    fox: '<path d="M4 5l3 3.2h10L20 5v6a8 8 0 0 1-16 0z"/><circle cx="9.5" cy="11" r="1"/><circle cx="14.5" cy="11" r="1"/>',
    ninja: '<circle cx="12" cy="10" r="5"/><path d="M5 10h14M6 14.5c2 3 4 4 6 4s4-1 6-4"/>',
    alien: '<path d="M12 3c4.4 0 8 3.6 8 8 0 5-8 10-8 10S4 16 4 11c0-4.4 3.6-8 8-8z"/><circle cx="9" cy="11" r="1.2"/><circle cx="15" cy="11" r="1.2"/>',
    skull: '<path d="M12 3a7 7 0 0 0-7 7v3l2 1.5V19h10v-4.5L19 13v-3a7 7 0 0 0-7-7z"/><circle cx="9" cy="10" r="1.4"/><circle cx="15" cy="10" r="1.4"/>',
    map: '<path d="M9 4 3 6.5v14L9 18l6 2.5 6-2.5v-14L15 6.5z"/><path d="M9 4v14M15 6.5v14"/>',
    drum: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v10c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M8 9.5 16 20M16 9.5 8 20"/>',
  };

  /* эмодзи → ключ иконки */
  const E = {
    '📦': 'box', '🧰': 'toolbox', '🏭': 'factory', '🔪': 'knife', '🧤': 'gloves', '🔫': 'gun',
    '🏷': 'tag', '🎯': 'target', '🎖': 'medal', '🏅': 'medal', '🥇': 'medal1', '🥈': 'medal1', '🥉': 'medal1',
    '🏆': 'trophy', '🎵': 'music', '🎧': 'headset', '💿': 'disc', '🎡': 'wheel', '🎰': 'slots',
    '💰': 'moneybag', '💵': 'money', '💸': 'money', '🏦': 'bank', '🛒': 'cart', '💱': 'exchange',
    '📈': 'trendup', '📊': 'chart', '💔': 'heartbreak', '❤': 'heart', '👑': 'crown', '💎': 'diamond',
    '💠': 'gem', '🎒': 'wallet', '🌟': 'star', '✨': 'sparkles', '⭐': 'star', '🚀': 'rocket',
    '🚚': 'truck', '🏪': 'shop', '📥': 'inbox', '📋': 'clipboard', '🤝': 'handshake', '📚': 'books',
    '🗂': 'folders', '🖼': 'picture', '🎨': 'palette', '🩹': 'bandage', '🪖': 'helmet',
    '🧍': 'agent', '🍀': 'clover', '🎉': 'party', '🌙': 'moon', '🕳': 'hole', '🔢': 'hash',
    '🌈': 'rainbow', '🏹': 'target2', '⚗': 'flask', '🧪': 'flask', '💯': 'medal1', '🔒': 'lock',
    '❔': 'question', '✕': 'cross', '✓': 'check', '🔑': 'key', '🔥': 'fire', '⚡': 'bolt',
    '💀': 'skull', '🗺': 'map', '🥁': 'drum', '🖼️': 'picture', '✅': 'check',
    '🐺': 'wolf', '🐱': 'cat', '👻': 'ghost', '🦊': 'fox', '🥷': 'ninja', '👾': 'alien',
    '🤯': 'spark', '💥': 'spark',
    '✕️': 'cross', '🎁': 'gift', '📥️': 'inbox',
    '❄': 'snow', '❄️': 'snow', '🌨': 'snow', '🌨️': 'snow', '🎄': 'tree',
    /* цветные квадраты — просто цветная плашка */
    '🟫': 'square', '⬜': 'square', '⬛': 'square', '🟡': 'square', '🟩': 'square',
    '🟦': 'square', '🟥': 'square', '🟪': 'square', '🔲': 'square', '🔳': 'square',
    '🔴': 'dot', '🟢': 'dot',
  };

  function svg(key, cls) {
    const d = P[key];
    if (!d) return '';
    return `<svg class="ic-svg${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" ` +
      `stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ` +
      `aria-hidden="true">${d}</svg>`;
  }

  function of(emoji, cls) {
    if (!emoji) return '';
    const key = E[emoji];
    if (key === 'square') {
      return `<span class="ic-sq${cls ? ' ' + cls : ''}"></span>`;
    }
    if (key === 'dot') {
      const c = emoji === '🔴' ? 'var(--red)' : 'var(--green)';
      return `<span class="ic-dot${cls ? ' ' + cls : ''}" style="background:${c}"></span>`;
    }
    if (key) return svg(key, cls);
    /* незнакомый эмодзи — оставляем как есть, но прячем «инородный» вид */
    return `<span class="ic-txt">${emoji}</span>`;
  }

  const api = { svg, of, paths: P, map: E, has: e => !!E[e] };
  window.GameIcons = api;
  if (window.GamePages && typeof window.GamePages === 'object') window.GamePages.icons = api;
})();
