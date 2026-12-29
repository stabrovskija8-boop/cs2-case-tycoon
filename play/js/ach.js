/* =========================================================
   ДОСТИЖЕНИЯ, МЕДАЛИ, ПРОФИЛЬ
   ========================================================= */
'use strict';

/* новогодний сезон: декабрь и первая половина января */
function achNY() {
  const raw = window.__nyDate;
  const d = raw ? new Date(raw) : new Date();
  if (isNaN(d.getTime())) return false;
  const m = d.getMonth(), day = d.getDate();
  return m === 11 || (m === 0 && day <= 14);
}

/* ---------- категории достижений ---------- */
const ACH_CATS = [
  ['open', 'Кейсы', '📦'],
  ['money', 'Деньги', '💰'],
  ['level', 'Уровень', '⭐'],
  ['upgrade', 'Апгрейд', '📈'],
  ['contract', 'Контракты', '🤝'],
  ['market', 'Рынок', '🛒'],
  ['sticker', 'Наклейки', '🏷'],
  ['misc', 'Коллекционное', '🎨'],
  ['agent', 'Агенты', '🧍'],
  ['music', 'Музыка', '🎵'],
  ['lucky', 'Удача', '🍀'],
  ['fun', 'Особые', '🎉'],
  ['ny', 'Новый год', '❄'],
];

/* ---------- определения ----------
   prog(s) возвращает текущее значение; target — сколько нужно.
   cat — категория, icon — эмодзи, hide — не показывать до выполнения (секретки). */
const ACH_DEFS = [
  /* --- кейсы --- */
  { id: 'op1', cat: 'open', icon: '📦', name: 'Первый кейс', desc: 'Открыть 1 кейс', target: 1, prog: s => s.stats.opened },
  { id: 'op5', cat: 'open', icon: '📦', name: 'Разошёлся', desc: 'Открыть 5 кейсов', target: 5, prog: s => s.stats.opened },
  { id: 'op10', cat: 'open', icon: '📦', name: 'Десятка', desc: 'Открыть 10 кейсов', target: 10, prog: s => s.stats.opened },
  { id: 'op25', cat: 'open', icon: '📦', name: 'Кейс-маньяк', desc: 'Открыть 25 кейсов', target: 25, prog: s => s.stats.opened },
  { id: 'op50', cat: 'open', icon: '🧰', name: 'Полсотни', desc: 'Открыть 50 кейсов', target: 50, prog: s => s.stats.opened },
  { id: 'op100', cat: 'open', icon: '🧰', name: 'Сотня', desc: 'Открыть 100 кейсов', target: 100, prog: s => s.stats.opened },
  { id: 'op250', cat: 'open', icon: '🏭', name: 'Конвейер', desc: 'Открыть 250 кейсов', target: 250, prog: s => s.stats.opened },
  { id: 'op500', cat: 'open', icon: '🏭', name: 'Пять сотен', desc: 'Открыть 500 кейсов', target: 500, prog: s => s.stats.opened },
  { id: 'op1000', cat: 'open', icon: '🔥', name: 'Тысячник', desc: 'Открыть 1000 кейсов', target: 1000, prog: s => s.stats.opened },
  { id: 'op2500', cat: 'open', icon: '💀', name: 'Кейс-легенда', desc: 'Открыть 2500 кейсов', target: 2500, prog: s => s.stats.opened },
  { id: 'opdiff10', cat: 'open', icon: '🗺', name: 'Коллекционер кейсов', desc: 'Открыть 10 разных кейсов', target: 10, prog: s => Object.keys(s.stats.openedByCase || {}).length },
  { id: 'opdiff25', cat: 'open', icon: '🗺', name: 'Всё попробовал', desc: 'Открыть 25 разных кейсов', target: 25, prog: s => Object.keys(s.stats.openedByCase || {}).length },
  { id: 'opdiff43', cat: 'open', icon: '🏆', name: 'Весь склад', desc: 'Открыть все 43 кейса', target: 43, prog: s => Object.keys(s.stats.openedByCase || {}).length },
  { id: 'burst10', cat: 'open', icon: '⚡', name: 'Шквал', desc: 'Открыть 10 кейсов за один раз', target: 1, prog: s => s.stats.bursts || 0 },

  /* --- деньги --- */
  { id: 'earn100k', cat: 'money', icon: '💵', name: 'Первые сто', desc: 'Заработать 100 000 ₽', target: 100000, prog: s => s.stats.earned },
  { id: 'earn500k', cat: 'money', icon: '💵', name: 'Полмиллиона', desc: 'Заработать 500 000 ₽', target: 500000, prog: s => s.stats.earned },
  { id: 'earn1m', cat: 'money', icon: '💰', name: 'Миллионер', desc: 'Заработать 1 000 000 ₽', target: 1000000, prog: s => s.stats.earned },
  { id: 'earn5m', cat: 'money', icon: '💰', name: 'Пять миллионов', desc: 'Заработать 5 000 000 ₽', target: 5000000, prog: s => s.stats.earned },
  { id: 'earn20m', cat: 'money', icon: '🏦', name: 'Олигарх', desc: 'Заработать 20 000 000 ₽', target: 20000000, prog: s => s.stats.earned },
  { id: 'earn50m', cat: 'money', icon: '🏦', name: 'Империя', desc: 'Заработать 50 000 000 ₽', target: 50000000, prog: s => s.stats.earned },
  { id: 'earn100m', cat: 'money', icon: '👑', name: 'Сто миллионов', desc: 'Заработать 100 000 000 ₽', target: 100000000, prog: s => s.stats.earned },
  { id: 'bal1m', cat: 'money', icon: '💎', name: 'Миллион на руках', desc: 'Держать 1 000 000 ₽ одновременно', target: 1000000, prog: s => s.stats.maxMoney || 0 },
  { id: 'bal10m', cat: 'money', icon: '💎', name: 'Десятка на счету', desc: 'Держать 10 000 000 ₽ одновременно', target: 10000000, prog: s => s.stats.maxMoney || 0 },
  { id: 'spent1m', cat: 'money', icon: '💸', name: 'Транжира', desc: 'Потратить 1 000 000 ₽', target: 1000000, prog: s => s.stats.spent },
  { id: 'spent10m', cat: 'money', icon: '💸', name: 'Меценат', desc: 'Потратить 10 000 000 ₽', target: 10000000, prog: s => s.stats.spent },
  { id: 'inv1m', cat: 'money', icon: '🎒', name: 'Богатый рюкзак', desc: 'Инвентарь на 1 000 000 ₽', target: 1000000, prog: s => invValue() },
  { id: 'inv10m', cat: 'money', icon: '🎒', name: 'Склад-музей', desc: 'Инвентарь на 10 000 000 ₽', target: 10000000, prog: s => invValue() },

  /* --- уровень --- */
  { id: 'lvl5', cat: 'level', icon: '⭐', name: 'Пятый', desc: 'Достичь 5 уровня', target: 5, prog: s => s.level },
  { id: 'lvl10', cat: 'level', icon: '⭐', name: 'Десятый', desc: 'Достичь 10 уровня', target: 10, prog: s => s.level },
  { id: 'lvl20', cat: 'level', icon: '🌟', name: 'Двадцатка', desc: 'Достичь 20 уровня', target: 20, prog: s => s.level },
  { id: 'lvl30', cat: 'level', icon: '🌟', name: 'Тридцатка', desc: 'Достичь 30 уровня', target: 30, prog: s => s.level },
  { id: 'lvl50', cat: 'level', icon: '✨', name: 'Полтинник', desc: 'Достичь 50 уровня', target: 50, prog: s => s.level },
  { id: 'lvl75', cat: 'level', icon: '✨', name: 'Ветеран', desc: 'Достичь 75 уровня', target: 75, prog: s => s.level },
  { id: 'lvl100', cat: 'level', icon: '👑', name: 'Сотый уровень', desc: 'Достичь 100 уровня', target: 100, prog: s => s.level },

  /* --- апгрейд --- */
  { id: 'up1', cat: 'upgrade', icon: '📈', name: 'Первый апгрейд', desc: 'Успешно улучшить предмет', target: 1, prog: s => s.stats.upWins || 0 },
  { id: 'up10', cat: 'upgrade', icon: '📈', name: 'Десять апгрейдов', desc: '10 успешных апгрейдов', target: 10, prog: s => s.stats.upWins || 0 },
  { id: 'up50', cat: 'upgrade', icon: '📊', name: 'Апгрейд-станок', desc: '50 успешных апгрейдов', target: 50, prog: s => s.stats.upWins || 0 },
  { id: 'up100', cat: 'upgrade', icon: '📊', name: 'Мастер апгрейда', desc: '100 успешных апгрейдов', target: 100, prog: s => s.stats.upWins || 0 },
  { id: 'uplose10', cat: 'upgrade', icon: '💔', name: 'Не сдаётся', desc: '10 провалов подряд... вообще', target: 10, prog: s => s.stats.upLosses || 0 },
  { id: 'uplose50', cat: 'upgrade', icon: '💔', name: 'Стойкий', desc: '50 провалов — и живой', target: 50, prog: s => s.stats.upLosses || 0 },
  { id: 'upbig', cat: 'upgrade', icon: '🚀', name: 'Крупная ставка', desc: 'Улучшить предмет дороже 100 000 ₽', target: 100000, prog: s => s.stats.bestUpValue || 0 },
  { id: 'upbig1m', cat: 'upgrade', icon: '🚀', name: 'Ва-банк', desc: 'Улучшить предмет дороже 1 000 000 ₽', target: 1000000, prog: s => s.stats.bestUpValue || 0 },

  /* --- контракты --- */
  { id: 'con1', cat: 'contract', icon: '🤝', name: 'Первый контракт', desc: 'Создать контракт 5-в-1', target: 1, prog: s => s.stats.contracts },
  { id: 'con10', cat: 'contract', icon: '🤝', name: 'Десять контрактов', desc: 'Создать 10 контрактов', target: 10, prog: s => s.stats.contracts },
  { id: 'con50', cat: 'contract', icon: '🏭', name: 'Переработчик', desc: 'Создать 50 контрактов', target: 50, prog: s => s.stats.contracts },
  { id: 'con100', cat: 'contract', icon: '🏭', name: 'Завод', desc: 'Создать 100 контрактов', target: 100, prog: s => s.stats.contracts },

  /* --- рынок --- */
  { id: 'buy10', cat: 'market', icon: '🛒', name: 'Покупатель', desc: 'Купить 10 предметов', target: 10, prog: s => s.stats.bought || 0 },
  { id: 'buy100', cat: 'market', icon: '🛒', name: 'Оптовик', desc: 'Купить 100 предметов', target: 100, prog: s => s.stats.bought || 0 },
  { id: 'buy1000', cat: 'market', icon: '🚚', name: 'Фура', desc: 'Купить 1000 предметов', target: 1000, prog: s => s.stats.bought || 0 },
  { id: 'sell10', cat: 'market', icon: '💱', name: 'Продавец', desc: 'Продать 10 предметов', target: 10, prog: s => s.stats.sold || 0 },
  { id: 'sell100', cat: 'market', icon: '💱', name: 'Барыга', desc: 'Продать 100 предметов', target: 100, prog: s => s.stats.sold || 0 },
  { id: 'sell1000', cat: 'market', icon: '🏪', name: 'Маркетплейс', desc: 'Продать 1000 предметов', target: 1000, prog: s => s.stats.sold || 0 },
  { id: 'cases10', cat: 'market', icon: '📥', name: 'Запас', desc: 'Купить 10 кейсов', target: 10, prog: s => s.stats.casesBought || 0 },
  { id: 'caps10', cat: 'market', icon: '🥁', name: 'Вскрыватель', desc: 'Вскрыть 10 капсул', target: 10, prog: s => s.stats.capsulesOpened || 0 },
  { id: 'caps50', cat: 'market', icon: '🥁', name: 'Капсульный бум', desc: 'Вскрыть 50 капсул', target: 50, prog: s => s.stats.capsulesOpened || 0 },

  /* --- наклейки --- */
  { id: 'stk10', cat: 'sticker', icon: '🏷', name: 'Наклеечник', desc: 'Собрать 10 наклеек', target: 10, prog: s => stickerInvCount() },
  { id: 'stk50', cat: 'sticker', icon: '🏷', name: 'Коллекция наклеек', desc: 'Собрать 50 наклеек', target: 50, prog: s => stickerInvCount() },
  { id: 'stk200', cat: 'sticker', icon: '🗂', name: 'Альбом', desc: 'Собрать 200 наклеек', target: 200, prog: s => stickerInvCount() },
  { id: 'stk1000', cat: 'sticker', icon: '🗂', name: 'Наклеечный склад', desc: 'Собрать 1000 наклеек', target: 1000, prog: s => stickerInvCount() },
  { id: 'stkapply1', cat: 'sticker', icon: '🩹', name: 'Первая наклейка', desc: 'Наклеить наклейку на скин', target: 1, prog: s => s.stats.stickersApplied || 0 },
  { id: 'stkapply20', cat: 'sticker', icon: '🩹', name: 'Тюнинг', desc: 'Наклеить 20 наклеек', target: 20, prog: s => s.stats.stickersApplied || 0 },
  { id: 'stkapply100', cat: 'sticker', icon: '🎨', name: 'Граффити-мастер', desc: 'Наклеить 100 наклеек', target: 100, prog: s => s.stats.stickersApplied || 0 },

  /* --- коллекционное --- */
  { id: 'misc1', cat: 'misc', icon: '🎨', name: 'Не только скины', desc: 'Купить любой коллекционный предмет', target: 1, prog: s => s.stats.miscBought || 0 },
  { id: 'misc10', cat: 'misc', icon: '🎨', name: 'Оформитель', desc: 'Купить 10 коллекционных предметов', target: 10, prog: s => s.stats.miscBought || 0 },
  { id: 'misc100', cat: 'misc', icon: '🖼', name: 'Галерея', desc: 'Купить 100 коллекционных предметов', target: 100, prog: s => s.stats.miscBought || 0 },
  { id: 'misc500', cat: 'misc', icon: '🖼', name: 'Музей', desc: 'Купить 500 коллекционных предметов', target: 500, prog: s => s.stats.miscBought || 0 },
  { id: 'miscvalue', cat: 'misc', icon: '💠', name: 'Дорогая полка', desc: 'Коллекция на 100 000 ₽', target: 100000, prog: s => miscInvValue() },

  /* --- агенты --- */
  { id: 'ag1', cat: 'agent', icon: '🧍', name: 'Первый агент', desc: 'Получить агента', target: 1, prog: s => Object.values(s.agentsOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'ag5', cat: 'agent', icon: '🧍', name: 'Отряд', desc: '5 агентов', target: 5, prog: s => Object.values(s.agentsOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'ag20', cat: 'agent', icon: '🪖', name: 'Рота', desc: '20 агентов', target: 20, prog: s => Object.values(s.agentsOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'ag60', cat: 'agent', icon: '🎖', name: 'Все на месте', desc: '60 агентов', target: 60, prog: s => Object.values(s.agentsOwned || {}).reduce((a, b) => a + b, 0) },

  /* --- музыка --- */
  { id: 'mu1', cat: 'music', icon: '🎵', name: 'Меломан', desc: 'Получить музыкальный набор', target: 1, prog: s => Object.values(s.musicOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'mu10', cat: 'music', icon: '🎵', name: 'Диджей', desc: '10 музыкальных наборов', target: 10, prog: s => Object.values(s.musicOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'mu50', cat: 'music', icon: '🎧', name: 'Плейлист', desc: '50 музыкальных наборов', target: 50, prog: s => Object.values(s.musicOwned || {}).reduce((a, b) => a + b, 0) },
  { id: 'mu200', cat: 'music', icon: '💿', name: 'Фонотека', desc: '200 музыкальных наборов', target: 200, prog: s => Object.values(s.musicOwned || {}).reduce((a, b) => a + b, 0) },

  /* --- удача --- */
  { id: 'covert', cat: 'lucky', icon: '🔴', name: 'Тайное', desc: 'Выбить предмет редкости «Тайное»', target: 1, prog: s => (s.stats.seenRar || {}).covert || 0 },
  { id: 'extra', cat: 'lucky', icon: '🟡', name: 'Особо редкий', desc: 'Выбить «Особо редкий» предмет', target: 1, prog: s => (s.stats.seenRar || {}).extraordinary || 0 },
  { id: 'knife', cat: 'lucky', icon: '🔪', name: 'Нож!', desc: 'Выбить любой нож', target: 1, prog: s => s.stats.knives || 0 },
  { id: 'gloves', cat: 'lucky', icon: '🧤', name: 'Перчатки', desc: 'Выбить перчатки', target: 1, prog: s => s.stats.gloves || 0 },
  { id: 'howl', cat: 'lucky', icon: '🐺', name: 'Контрабанда', desc: 'Получить M4A4 | Howl', target: 1, prog: s => s.stats.hasHowl ? 1 : 0 },
  { id: 'stattrak', cat: 'lucky', icon: '🔢', name: 'StatTrak™', desc: 'Выбить StatTrak™ предмет', target: 1, prog: s => s.stats.stattrak || 0 },
  { id: 'phase', cat: 'lucky', icon: '🌈', name: 'Рубин', desc: 'Выбить нож с фазой', target: 1, prog: s => s.stats.phases || 0 },
  { id: 'drop100k', cat: 'lucky', icon: '💎', name: 'Дорогой дроп', desc: 'Выбить предмет дороже 100 000 ₽', target: 100000, prog: s => s.stats.bestDropValue || 0 },
  { id: 'drop1m', cat: 'lucky', icon: '💎', name: 'Дроп на миллион', desc: 'Выбить предмет дороже 1 000 000 ₽', target: 1000000, prog: s => s.stats.bestDropValue || 0 },
  { id: 'wheel1', cat: 'lucky', icon: '🎡', name: 'Крутанул', desc: 'Прокрутить колесо', target: 1, prog: s => s.stats.wheelSpins },
  { id: 'wheel25', cat: 'lucky', icon: '🎡', name: 'Колесофортуна', desc: '25 прокруток колеса', target: 25, prog: s => s.stats.wheelSpins },
  { id: 'wheel100', cat: 'lucky', icon: '🎰', name: 'Фортуна любит', desc: '100 прокруток колеса', target: 100, prog: s => s.stats.wheelSpins },

  /* --- особые --- */
  { id: 'task10', cat: 'fun', icon: '✅', name: 'Исполнительный', desc: 'Выполнить 10 заданий', target: 10, prog: s => s.stats.tasksDone || 0 },
  { id: 'task50', cat: 'fun', icon: '✅', name: 'Отличник', desc: 'Выполнить 50 заданий', target: 50, prog: s => s.stats.tasksDone || 0 },
  { id: 'night', cat: 'fun', icon: '🌙', name: 'Ночной житель', desc: 'Играть между 2 и 5 утра', target: 1, prog: s => s.stats.nightOwl ? 1 : 0, secret: true },
  { id: 'broke', cat: 'fun', icon: '🕳', name: 'На мели', desc: 'Остаться с нулём на счету', target: 1, prog: s => s.stats.wentBroke ? 1 : 0, secret: true },
  { id: 'richdrop', cat: 'fun', icon: '🤯', name: 'Один за всех', desc: 'Продать предмет дороже 500 000 ₽', target: 500000, prog: s => s.stats.bestSell || 0, secret: true },
  { id: 'collector', cat: 'fun', icon: '📚', name: 'Полная коллекция', desc: 'Держать 300 разных скинов', target: 300, prog: s => Object.values(s.stats.ownedIds || {}).length },

  /* --- новый год --- */
  { id: 'ny-advent1', cat: 'ny', icon: '🎁', name: 'Первый подарок', desc: 'Открыть подарок в адвент-календаре', target: 1, prog: s => s.stats.nyAdvent || 0 },
  { id: 'ny-advent7', cat: 'ny', icon: '🎁', name: 'Неделя чудес', desc: 'Открыть 7 подарков адвента', target: 7, prog: s => s.stats.nyAdvent || 0 },
  { id: 'ny-advent26', cat: 'ny', icon: '🎄', name: 'Почти всё', desc: 'Открыть 26 подарков адвента', target: 26, prog: s => s.stats.nyAdvent || 0 },
  { id: 'ny-advent31', cat: 'ny', icon: '🎅', name: 'Полный адвент', desc: 'Открыть все 31 подарок адвента', target: 31, prog: s => s.stats.nyAdvent || 0 },
  { id: 'ny-music', cat: 'ny', icon: '🎵', name: 'Снежная мелодия', desc: 'Включить новогодний музыкальный набор', target: 1, prog: s => s.stats.nyMusic || 0 },
  { id: 'ny-wheel1', cat: 'ny', icon: '❄', name: 'Зимняя фортуна', desc: 'Крутануть новогоднее колесо', target: 1, prog: s => s.stats.nyWheelSpins || 0 },
  { id: 'ny-wheel10', cat: 'ny', icon: '🎡', name: 'Вьюга удачи', desc: '10 вращений зимней фортуны', target: 10, prog: s => s.stats.nyWheelSpins || 0 },
  { id: 'ny-open10', cat: 'ny', icon: '📦', name: 'Снежный охотник', desc: 'Открыть 10 кейсов в новогодний сезон', target: 10, prog: s => s.stats.nyOpened || 0 },
  { id: 'ny-open50', cat: 'ny', icon: '🧰', name: 'Морозный конвейер', desc: 'Открыть 50 кейсов в новогодний сезон', target: 50, prog: s => s.stats.nyOpened || 0 },
  { id: 'ny-rewards5', cat: 'ny', icon: '🎁', name: 'Подарочная лента', desc: 'Получить 5 новогодних наград', target: 5, prog: s => s.stats.nyRewards || 0 },
  { id: 'ny-tasks3', cat: 'ny', icon: '✅', name: 'Помощник Деда Мороза', desc: 'Выполнить 3 новогодних задания', target: 3, prog: s => s.stats.nyTasks || 0 },
  { id: 'ny-style', cat: 'ny', icon: '✨', name: 'Новогодний образ', desc: 'Надеть снежную рамку, обои или аватар', target: 1, prog: s => { const p = s.profile || {}; return (p.frame === 'f-ny-frost' || p.wall === 'w-ny-frost' || p.av === 'a-ny-snow') ? 1 : 0; } },
];

/* ---------- медали ----------
   Все медали — настоящие CS2-медали с официальными картинками (data/medals.json).
   kind:
     'service'  — служебная медаль за год (69 штук: 2015..2026, по 6 уровней);
     'op'       — монета операции (37 штук: Расплата, Браво, ... Обратное течение);
     'pickem'   — монета мейджора Pick'Em (48 штук: 12 турниров × 4 уровня);
     'veteran'  — ветеранские монеты и значки (5 штук);
     'ach'      — за достижения (рисуются CSS-иконкой, без картинки);
     'buy'      — покупаются за деньги.
   У каждой CS2-медали есть metric (что качать) и target (сколько). */
/* пути к картинкам — относительные (assets/...), чтобы игра работала и из /play/ на сайте */
const fixAssetUrl = u => (typeof u === 'string' && u.charAt(0) === '/') ? u.slice(1) : u;
const MEDAL_DATA = window.MEDAL_DATA || { service: [], ops: [], pickem: [], veteran: [] };
for (const k of ['service', 'ops', 'pickem', 'veteran']) {
  if (Array.isArray(MEDAL_DATA[k])) MEDAL_DATA[k].forEach(m => { if (m && m.img) m.img = fixAssetUrl(m.img); });
}

/* метрики: что именно считается для каждой медали */
const MEDAL_METRIC = {
  level: s => s.level,
  opened: s => s.stats.opened || 0,
  contracts: s => s.stats.contracts || 0,
  upWins: s => s.stats.upWins || 0,
  stickers: s => Object.keys(s.stickerInv || {}).length,
  bought: s => s.stats.bought || 0,
  sold: s => s.stats.sold || 0,
  music: s => Object.keys(s.musicOwned || {}).length,
  agents: s => Object.keys(s.agentsOwned || {}).length,
  wheel: s => s.stats.wheelSpins || 0,
  tasks: s => s.stats.tasksDone || 0,
  misc: s => Object.keys(s.miscInv || {}).length,
  uniqueSkins: s => Object.keys(s.stats.ownedIds || {}).length,
  achievements: s => Object.keys(s.achievements || {}).length,
  nyAdvent: s => s.stats.nyAdvent || 0,
  nyRewards: s => s.stats.nyRewards || 0,
  nyWheelSpins: s => s.stats.nyWheelSpins || 0,
  nyOpened: s => s.stats.nyOpened || 0,
  nyTasks: s => s.stats.nyTasks || 0,
  nyMusic: s => s.stats.nyMusic || 0,
  nyAch: s => Object.keys(s.achievements || {}).filter(id => /^ny-/.test(id)).length,
};

const CS2_MEDALS = []
  .concat(MEDAL_DATA.service.map(m => ({ ...m, kind: 'service' })))
  .concat(MEDAL_DATA.ops.map(m => ({ ...m, kind: 'op' })))
  .concat(MEDAL_DATA.pickem.map(m => ({ ...m, kind: 'pickem' })))
  .concat(MEDAL_DATA.veteran.map(m => ({ ...m, kind: 'veteran' })));

const MEDAL_DEFS = [
  /* --- за достижения --- */
  { id: 'm-first', kind: 'ach', icon: '🥉', name: 'Первый шаг', desc: '5 достижений', color: '#c98b5a', cond: (s, n) => n >= 5 },
  { id: 'm-ten', kind: 'ach', icon: '🥈', name: 'Десятка', desc: '10 достижений', color: '#c5cfdd', cond: (s, n) => n >= 10 },
  { id: 'm-25', kind: 'ach', icon: '🥇', name: 'Четверть пути', desc: '25 достижений', color: '#ffd15c', cond: (s, n) => n >= 25 },
  { id: 'm-50', kind: 'ach', icon: '🏅', name: 'Половина', desc: '50 достижений', color: '#ffb020', cond: (s, n) => n >= 50 },
  { id: 'm-75', kind: 'ach', icon: '🎖', name: 'Почти всё', desc: '75 достижений', color: '#7fe3a0', cond: (s, n) => n >= 75 },
  { id: 'm-all', kind: 'ach', icon: '🏆', name: 'Абсолют', desc: 'Все достижения', color: '#ffe680', cond: (s, n) => n >= ACH_DEFS.length },
  { id: 'm-knife', kind: 'ach', icon: '🔪', name: 'Ножевой', desc: 'Выбить нож', color: '#e46e6e', cond: s => (s.stats.knives || 0) > 0 },
  { id: 'm-howl', kind: 'ach', icon: '🐺', name: 'Контрабандная', desc: 'Получить Howl', color: '#d32ce6', cond: s => !!s.stats.hasHowl },
  { id: 'm-lvl50', kind: 'ach', icon: '⭐', name: 'Полтинник', desc: '50 уровень', color: '#41a7ff', cond: s => s.level >= 50 },
  { id: 'm-rich', kind: 'ach', icon: '💎', name: 'Миллионер', desc: 'Заработать 1 000 000 ₽', color: '#2fd16b', cond: s => s.stats.earned >= 1000000 },
  { id: 'm-lucky', kind: 'ach', icon: '🍀', name: 'Везунчик', desc: 'Выбить «Особо редкий»', color: '#88e05a', cond: s => ((s.stats.seenRar || {}).extraordinary || 0) > 0 },

  /* --- новогодние медали --- */
  { id: 'm-ny-snow', kind: 'ny', icon: '❄', name: 'Снежинка', desc: 'Открыть первый подарок адвента', color: '#8ecbff', metric: 'nyAdvent', target: 1, metricLabel: 'подарков' },
  { id: 'm-ny-frost', kind: 'ny', icon: '🌨', name: 'Морозный гость', desc: 'Открыть 7 подарков адвента', color: '#6ee7ff', metric: 'nyAdvent', target: 7, metricLabel: 'подарков' },
  { id: 'm-ny-tree', kind: 'ny', icon: '🎄', name: 'Хранитель ёлки', desc: 'Открыть 26 подарков адвента', color: '#2fd16b', metric: 'nyAdvent', target: 26, metricLabel: 'подарков' },
  { id: 'm-ny-santa', kind: 'ny', icon: '🎅', name: 'Дед Мороз', desc: 'Открыть все 31 подарок адвента', color: '#ff5a5a', metric: 'nyAdvent', target: 31, metricLabel: 'подарков' },
  { id: 'm-ny-music', kind: 'ny', icon: '🎵', name: 'Снежная мелодия', desc: 'Включить новогоднюю музыку', color: '#c084fc', metric: 'nyMusic', target: 1, metricLabel: 'раз' },
  { id: 'm-ny-wheel', kind: 'ny', icon: '🎡', name: 'Зимняя фортуна', desc: '10 вращений зимнего колеса', color: '#ffd15c', metric: 'nyWheelSpins', target: 10, metricLabel: 'вращений' },
  { id: 'm-ny-open', kind: 'ny', icon: '📦', name: 'Новогодний охотник', desc: 'Открыть 50 кейсов в сезон', color: '#41a7ff', metric: 'nyOpened', target: 50, metricLabel: 'кейсов' },
  { id: 'm-ny-rewards', kind: 'ny', icon: '🎁', name: 'Подарочный набор', desc: 'Получить 5 новогодних наград', color: '#ffb020', metric: 'nyRewards', target: 5, metricLabel: 'наград' },
  { id: 'm-ny-tasks', kind: 'ny', icon: '✅', name: 'Помощник Деда Мороза', desc: 'Выполнить 3 новогодних задания', color: '#7fe3a0', metric: 'nyTasks', target: 3, metricLabel: 'заданий' },
  { id: 'm-ny-style', kind: 'ny', icon: '✨', name: 'Новогодний образ', desc: 'Надеть снежную рамку, обои или аватар', color: '#bde7ff', cond: s => { const p = s.profile || {}; return p.frame === 'f-ny-frost' || p.wall === 'w-ny-frost' || p.av === 'a-ny-snow'; } },

  /* статусные медали Prime / Prime Elite — не продаются, выдаются за статус */
  { id: 'm-prime', kind: 'prime', icon: '👑', name: 'Prime', desc: 'Статус Prime', color: '#ffd15c', primeNeed: 1 },
  { id: 'm-prime-elite', kind: 'prime', icon: '💠', name: 'Prime Elite', desc: 'Статус Prime Elite', color: '#c084fc', primeNeed: 2 },

  /* покупные */
  { id: 'b-bronze', kind: 'buy', icon: '🟫', name: 'Бронза', desc: 'Просто бронзовая медаль', color: '#b87333', price: 5000 },
  { id: 'b-silver', kind: 'buy', icon: '⬜', name: 'Серебро', desc: 'Серебряная медаль', color: '#c8d2de', price: 25000 },
  { id: 'b-gold', kind: 'buy', icon: '🟡', name: 'Золото', desc: 'Золотая медаль', color: '#ffcf4d', price: 120000 },
  { id: 'b-plat', kind: 'buy', icon: '⬛', name: 'Платина', desc: 'Платиновая медаль', color: '#9fe6ff', price: 500000 },
  { id: 'b-obsidian', kind: 'buy', icon: '⬛', name: 'Обсидиан', desc: 'Тёмная и дорогая', color: '#7a6bd8', price: 2000000 },
  { id: 'b-diamond', kind: 'buy', icon: '💠', name: 'Алмаз', desc: 'Медаль для избранных', color: '#6ee7ff', price: 10000000 },
  { id: 'b-flame', kind: 'buy', icon: '🔥', name: 'Пламя', desc: 'Горит ярче всех', color: '#ff7a18', price: 5000000 },
  { id: 'b-skull', kind: 'buy', icon: '💀', name: 'Череп', desc: 'Только для смелых', color: '#a6b0c2', price: 750000 },

  /* все настоящие CS2-медали: служебные, операции, мейджоры, ветеранские */
  ...CS2_MEDALS,
];

/* ---------- обои профиля ----------
   Настоящие арты CS2, скачанные из Steam (data/walls.json → js/walls_data.js).
   img — картинка, css — запасной градиент (если картинка не загрузилась). */
const WALL_FALLBACK = [
  'radial-gradient(120% 100% at 15% 0%,#1d2b3f,#0a0f18 60%,#06080d)',
  'radial-gradient(120% 100% at 85% 0%,#3a2410,#140d05 60%,#080502)',
  'radial-gradient(120% 100% at 50% 0%,#0f3a44,#08121c 60%,#04080d)',
];

const WALL_DATA = (window.WALL_DATA || []).map(w => ({ ...w, img: fixAssetUrl(w.img) }));
const WALL_DEFS = WALL_DATA.length
  ? WALL_DATA.map((w, i) => ({ ...w, css: WALL_FALLBACK[i % WALL_FALLBACK.length] }))
  : [{ id: 'w-default', name: 'Металл', price: 0, img: '', css: WALL_FALLBACK[0] }];
/* новогодние обои: доступны в сезон (выдаются бесплатно) */
WALL_DEFS.push({
  id: 'w-ny-frost', name: 'Снежная сказка', price: 0, img: '', ny: true,
  css: 'radial-gradient(120% 100% at 50% 0%,#2a6a9e 0%,#123253 42%,#07172b 78%,#030812 100%)',
});
/* премиальные обои Prime / Prime Elite: открываются статусом, не продаются */
WALL_DEFS.push({
  id: 'w-prime-1', name: 'Золото Prime', price: 0, img: '', prime: 1,
  css: 'radial-gradient(90% 80% at 85% 10%,rgba(255,196,64,.42),transparent 60%),radial-gradient(120% 100% at 15% 0%,#2a1e07 0%,#0b1324 48%,#05070d 100%)',
});
WALL_DEFS.push({
  id: 'w-prime-2', name: 'Циан Prime', price: 0, img: '', prime: 1,
  css: 'radial-gradient(100% 90% at 80% 0%,rgba(90,200,255,.36),transparent 60%),radial-gradient(120% 110% at 10% 100%,rgba(255,190,60,.30),transparent 55%),linear-gradient(160deg,#0a1830,#060b14 65%,#04060b)',
});
WALL_DEFS.push({
  id: 'w-prime-elite-1', name: 'Багровый Elite', price: 0, img: '', prime: 2,
  css: 'radial-gradient(100% 90% at 20% 0%,rgba(255,60,90,.38),transparent 60%),radial-gradient(110% 100% at 90% 100%,rgba(160,80,255,.32),transparent 60%),linear-gradient(150deg,#1a0710,#0a0510 60%,#050308)',
});
WALL_DEFS.push({
  id: 'w-prime-elite-2', name: 'Аметист Elite', price: 0, img: '', prime: 2,
  css: 'radial-gradient(100% 90% at 80% 0%,rgba(170,90,255,.40),transparent 60%),radial-gradient(100% 90% at 15% 100%,rgba(255,170,40,.24),transparent 55%),linear-gradient(160deg,#150a26,#08060f 65%,#04030a)',
});
WALL_DEFS.push({
  id: 'w-prime-3', name: 'Изумруд Prime', price: 0, img: '', prime: 1,
  css: 'radial-gradient(100% 90% at 20% 0%,rgba(60,220,150,.36),transparent 60%),radial-gradient(100% 100% at 90% 100%,rgba(255,200,70,.26),transparent 55%),linear-gradient(160deg,#07201a,#06110f 65%,#030807)',
});
WALL_DEFS.push({
  id: 'w-prime-elite-3', name: 'Пламя Elite', price: 0, img: '', prime: 2,
  css: 'radial-gradient(100% 90% at 85% 0%,rgba(255,110,50,.40),transparent 60%),radial-gradient(100% 100% at 15% 100%,rgba(215,60,140,.34),transparent 58%),linear-gradient(160deg,#260a0a,#12060a 65%,#070305)',
});

/* готовое значение background для элемента */
function wallCss(w) {
  if (!w) return WALL_FALLBACK[0];
  if (w.img) return `linear-gradient(180deg,rgba(8,11,16,.18),rgba(8,11,16,.62)),url('${w.img}') center/cover no-repeat`;
  return w.css || WALL_FALLBACK[0];
}

/* ---------- рамки аватара ---------- */
const FRAME_DEFS = [
  { id: 'f-none', name: 'Без рамки', price: 0, css: '' },
  { id: 'f-bronze', name: 'Бронзовая', price: 8000, css: '0 0 0 2px #b87333,0 0 14px rgba(184,115,51,.5)' },
  { id: 'f-silver', name: 'Серебряная', price: 30000, css: '0 0 0 2px #c8d2de,0 0 14px rgba(200,210,222,.45)' },
  { id: 'f-gold', name: 'Золотая', price: 150000, css: '0 0 0 2px #ffcf4d,0 0 18px rgba(255,207,77,.55)' },
  { id: 'f-emerald', name: 'Изумрудная', price: 600000, css: '0 0 0 2px #2fd16b,0 0 18px rgba(47,209,107,.55)' },
  { id: 'f-ruby', name: 'Рубиновая', price: 2000000, css: '0 0 0 2px #f0526a,0 0 20px rgba(240,82,106,.6)' },
  { id: 'f-plasma', name: 'Плазма', price: 8000000, css: '0 0 0 2px #9b6bff,0 0 24px rgba(155,107,255,.7)' },
  { id: 'f-ny-frost', name: 'Снежная', price: 0, ny: true, css: '0 0 0 2px #8ecbff,0 0 22px rgba(142,203,255,.75),0 0 44px rgba(110,180,255,.35)' },
  { id: 'f-prime', name: 'Prime', price: 0, prime: 1, css: '0 0 0 2px #ffd15c,0 0 22px rgba(255,196,64,.72),0 0 44px rgba(94,214,255,.38)' },
  { id: 'f-prime-cyan', name: 'Лазурь Prime', price: 0, prime: 1, css: '0 0 0 2px #5ad8ff,0 0 22px rgba(90,216,255,.72),0 0 44px rgba(255,207,77,.42)' },
  { id: 'f-prime-elite', name: 'Prime Elite', price: 0, prime: 2, css: '0 0 0 2px #c084fc,0 0 22px rgba(192,132,252,.78),0 0 46px rgba(255,72,112,.48)' },
  { id: 'f-prime-elite-gold', name: 'Корона Elite', price: 0, prime: 2, css: '0 0 0 2px #ffd15c,0 0 22px rgba(255,190,60,.8),0 0 46px rgba(192,132,252,.55)' },
];

/* ---------- аватары ---------- */
/* ---------- аватары ----------
   Раньше был фиксированный список из 12 агентов, и если у игрока
   оказывался другой агент, ВСЕ аватары были заблокированы — профиль
   выглядел «тёмным» и выбрать было нечего.
   Теперь аватаром может стать ЛЮБОЙ купленный агент: список строится
   из коллекции игрока, а 12 штук ниже — стартовый набор-заглушка
   (нужен, пока агентов нет вообще). */
const AVA_DEFS = [
  { id: 'a-player', icon: '🎯', bg: 'linear-gradient(140deg,#ffb020,#ff6a00)', img: 'agent-5308.webp', agent: 'agent-5308' },
  { id: 'a-ak', icon: '🔫', bg: 'linear-gradient(140deg,#41618a,#1b2a3d)', img: 'agent-5400.webp', agent: 'agent-5400' },
  { id: 'a-knife', icon: '🔪', bg: 'linear-gradient(140deg,#e46e6e,#6d1f23)', img: 'agent-5504.webp', agent: 'agent-5504' },
  { id: 'a-skull', icon: '💀', bg: 'linear-gradient(140deg,#a6b0c2,#3a4353)', img: 'agent-4734.webp', agent: 'agent-4734' },
  { id: 'a-crown', icon: '👑', bg: 'linear-gradient(140deg,#ffd15c,#8a5a00)', img: 'agent-5503.webp', agent: 'agent-5503' },
  { id: 'a-cat', icon: '🐱', bg: 'linear-gradient(140deg,#f0a35e,#7a3f12)', img: 'agent-4730.webp', agent: 'agent-4730' },
  { id: 'a-fire', icon: '🔥', bg: 'linear-gradient(140deg,#ff7a18,#7a1b00)', img: 'agent-4777.webp', agent: 'agent-4777' },
  { id: 'a-ghost', icon: '👻', bg: 'linear-gradient(140deg,#9fd8ff,#1b3a52)', img: 'agent-4771.webp', agent: 'agent-4771' },
  { id: 'a-fox', icon: '🦊', bg: 'linear-gradient(140deg,#ff9a4d,#8a3a00)', img: 'agent-4780.webp', agent: 'agent-4780' },
  { id: 'a-ninja', icon: '🥷', bg: 'linear-gradient(140deg,#4b5a6a,#151b23)', img: 'agent-4711.webp', agent: 'agent-4711' },
  { id: 'a-alien', icon: '👾', bg: 'linear-gradient(140deg,#66ff99,#0a3a1a)', img: 'agent-5109.webp', agent: 'agent-5109' },
  { id: 'a-diamond', icon: '💎', bg: 'linear-gradient(140deg,#6ee7ff,#0a3a52)', img: 'agent-5601.webp', agent: 'agent-5601' },
  { id: 'a-ny-snow', icon: '❄', bg: 'linear-gradient(140deg,#a9dcff,#1d4e7a)', ny: true },
];

/* ---------- звания ----------
   Настоящие соревновательные ранги CS2 — от Серебра I до Глобальной элиты.
   Иконка рисуется кодом: шевроны + звёзды в цвете группы, как в игре.
   Звание открывается за уровень; надевается одно и видно рядом с ником. */

/* иконка звания: chev — число шевронов (1–4), stars — число звёзд сверху */
function rankIcon(color, chev, stars) {
  const p = [];
  for (let i = 0; i < chev; i++) {
    const y = 27 - i * 6.4;
    p.push(`<path d="M9.5 ${y} L20 ${y - 7.2} L30.5 ${y}" fill="none" stroke="${color}" ` +
      `stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  for (let i = 0; i < stars; i++) {
    const x = 20 + (i - (stars - 1) / 2) * 10;
    p.push(`<path d="M${x} 5.6l1.55 3.5 3.8.36-2.85 2.6.8 3.75L${x} 14l-3.3 1.81.8-3.75-2.85-2.6 3.8-.36z" ` +
      `fill="${color}"/>`);
  }
  return `<svg class="rk-svg" viewBox="0 0 40 40" aria-hidden="true">${p.join('')}</svg>`;
}

/* группа → цвет как в CS: серебро, золото, синий, фиолет, орлы, красный, глобал */
const RANK_COLORS = {
  silver: '#aebbcb',
  nova: '#e6bf55',
  mg: '#4f8ff0',
  dmg: '#a86bff',
  eagle: '#ef8a3c',
  smfc: '#e8524f',
  global: '#ffd15c',
};

const RANK_DEFS = (() => {
  /* 18 настоящих званий CS2 — картинки из официального набора рангов.
     Два пути получения, как просили:
       1) за уровень аккаунта;
       2) за количество открытых кейсов и капсул — 1 открытие = 1 очко,
          то есть путь как в CS-рейтинге, только вместо побед кейсы. */
  const rows = [
    ['r-s1', 'Серебро I', 'Серебро', 'silver', 1, 1],
    ['r-s2', 'Серебро II', 'Серебро', 'silver', 3, 5],
    ['r-s3', 'Серебро III', 'Серебро', 'silver', 6, 12],
    ['r-s4', 'Серебро IV', 'Серебро', 'silver', 10, 22],
    ['r-se', 'Серебро — Элита', 'Серебро', 'silver', 14, 38],
    ['r-sem', 'Серебро — Элита Мастер', 'Серебро', 'silver', 18, 60],
    ['r-gn1', 'Золотая звезда I', 'Золотая звезда', 'nova', 23, 90],
    ['r-gn2', 'Золотая звезда II', 'Золотая звезда', 'nova', 28, 130],
    ['r-gn3', 'Золотая звезда III', 'Золотая звезда', 'nova', 34, 180],
    ['r-gnm', 'Золотая звезда — Мастер', 'Золотая звезда', 'nova', 40, 240],
    ['r-mg1', 'Мастер-хранитель I', 'Мастер-хранитель', 'mg', 47, 320],
    ['r-mg2', 'Мастер-хранитель II', 'Мастер-хранитель', 'mg', 54, 420],
    ['r-mge', 'Мастер-хранитель — Элита', 'Мастер-хранитель', 'mg', 62, 540],
    ['r-dmg', 'Мастер-хранитель — Великий магистр', 'Мастер-хранитель', 'dmg', 70, 700],
    ['r-le', 'Легендарный орёл', 'Легендарный орёл', 'eagle', 79, 900],
    ['r-lem', 'Легендарный орёл — Мастер', 'Легендарный орёл', 'eagle', 88, 1150],
    ['r-smfc', 'Верховный главнокомандующий', 'Верховный главнокомандующий', 'smfc', 100, 1500],
    ['r-ge', 'Глобальная элита', 'Глобальная элита', 'global', 115, 2000],
  ];
  return rows.map(([id, name, group, tone, lvl, opens], i) => {
    const color = RANK_COLORS[tone];
    return {
      id, name, group, color, lvl,
      opens,               // сколько открытий нужно
      tier: i,
      img: id + '.png',
      cond: s => (s.level || 1) >= lvl || openedTotal(s) >= opens,
      hint: `${lvl} ур. или ${opens} откр.`,
      lvlHint: `${lvl} уровень`,
      opensHint: `${opens} открытий`,
    };
  });
})();

/* всего открыто кейсов и капсул — «очки» звания.
   stats.opened уже включает и кейсы, и капсулы (капсулы дополнительно
   пишутся в capsulesOpened, поэтому складывать их нельзя). */
function openedTotal(s) {
  const st = (s || G.state).stats || {};
  return st.opened || 0;
}


/* =========================================================
   ЛОГИКА
   ========================================================= */
const Ach = (() => {
  const medalMap = new Map(MEDAL_DEFS.map(m => [m.id, m]));
  const wallMap = new Map(WALL_DEFS.map(w => [w.id, w]));
  const frameMap = new Map(FRAME_DEFS.map(f => [f.id, f]));
  const avaMap = new Map(AVA_DEFS.map(a => [a.id, a]));
  const rankMap = new Map(RANK_DEFS.map(r => [r.id, r]));

  function doneCount() {
    return Object.keys(G.state.achievements || {}).length;
  }

  /* список с прогрессом */
  function list(cat) {
    const s = G.state;
    return ACH_DEFS
      .filter(a => !cat || a.cat === cat)
      .map(a => {
        let cur = 0;
        try { cur = Math.max(0, a.prog(s) || 0); } catch (e) { cur = 0; }
        const done = !!s.achievements[a.id];
        return {
          ...a, cur: Math.min(cur, a.target), raw: cur,
          done, pct: clamp((cur / a.target) * 100, 0, 100),
        };
      });
  }

  function byId(id) { return ACH_DEFS.find(a => a.id === id); }

  /* прогресс настоящей CS2-медали: metric + target */
  function cs2Progress(m, s, n) {
    let cur = 0;
    try {
      const f = MEDAL_METRIC[m.metric];
      cur = f ? (f(s) || 0) : 0;
    } catch (e) { cur = 0; }
    const target = Math.max(1, m.target || 1);
    return { cur: Math.min(cur, target), raw: cur, target, pct: clamp((cur / target) * 100, 0, 100) };
  }

  /* условие получения медали любого типа */
  function medalStatus(m, s, n) {
    if (m.kind === 'buy') return { can: false, cur: 0, raw: 0, target: 0, pct: 0 };
    if (m.kind === 'prime') {
      const t = (s && s.prime) ? (Number(s.prime.tier) || 0) : 0;
      const ok = t >= (m.primeNeed || 1);
      return { can: ok, cur: ok ? 1 : 0, raw: ok ? 1 : 0, target: 1, pct: ok ? 100 : 0 };
    }
    if (m.metric && MEDAL_METRIC[m.metric]) {
      const p = cs2Progress(m, s, n);
      return { ...p, can: p.raw >= p.target };
    }
    let ok = false;
    try { ok = m.cond(s, n); } catch (e) { ok = false; }
    return { can: ok, cur: ok ? 1 : 0, raw: ok ? 1 : 0, target: 1, pct: ok ? 100 : 0 };
  }

  /* проверка и выдача новых достижений + медалей */
  function sync(silent) {
    const s = G.state;
    let got = [];
    for (const a of ACH_DEFS) {
      if (s.achievements[a.id]) continue;
      let cur = 0;
      try { cur = a.prog(s) || 0; } catch (e) { cur = 0; }
      if (cur >= a.target) {
        s.achievements[a.id] = Date.now();
        got.push(a);
      }
    }

    const has = id => (s.medals[id] || 0) > 0;
    let newMedals = [];
    const n = doneCount();
    for (const m of MEDAL_DEFS) {
      if (m.kind === 'buy' || has(m.id)) continue;
      if (medalStatus(m, s, n).can) { s.medals[m.id] = 1; newMedals.push(m); }
    }

    if (got.length || newMedals.length) {
      saveGame();
      if (!silent) {
        got.slice(0, 3).forEach(a => toast('Достижение!', a.name, 'gold'));
        if (got.length > 3) toast(`Ещё ${got.length - 3} достижений`, 'Загляни в профиль', 'gold');
        newMedals.slice(0, 3).forEach(m => toast('Медаль получена', m.name, 'gold'));
        if (newMedals.length > 3) toast(`Ещё ${newMedals.length - 3} медалей`, 'Открой раздел «Медали»', 'gold');
      }
    }
    return { ach: got, medals: newMedals };
  }

  /* ---------- звания ---------- */
  function rankList() {
    const s = G.state;
    const n = doneCount();
    return RANK_DEFS.map(r => {
      let open = false;
      try { open = !!r.cond(s, n); } catch (e) { open = false; }
      return { ...r, open, worn: s.profile.title === r.id };
    });
  }

  function rankOf(id) { return rankMap.get(id) || null; }

  /* два независимых пути звания:
     rankByLevel — высшее звание, доступное по уровню аккаунта;
     rankByOpens — высшее звание, доступное по числу открытий. */
  function rankByLevel(s) {
    const st = s || G.state;
    const lvl = st.level || 1;
    let best = null;
    for (const r of RANK_DEFS) if (lvl >= r.lvl) best = r;
    return best;
  }
  function rankByOpens(s) {
    const st = s || G.state;
    const opened = openedTotal(st);
    let best = null;
    for (const r of RANK_DEFS) if (opened >= r.opens) best = r;
    return best;
  }
  /* следующее звание по каждому пути */
  function nextByLevel(s) {
    const st = s || G.state;
    const lvl = st.level || 1;
    return RANK_DEFS.find(r => lvl < r.lvl) || null;
  }
  function nextByOpens(s) {
    const st = s || G.state;
    const opened = openedTotal(st);
    return RANK_DEFS.find(r => opened < r.opens) || null;
  }

  /* лучшее доступное звание (для подсказки «повысить») */
  function topRank() {
    const l = rankList().filter(r => r.open);
    return l.length ? l[l.length - 1] : null;
  }

  function setRank(id) {
    const r = rankMap.get(id);
    if (!r) return false;
    const st = rankList().find(x => x.id === id);
    if (!st || !st.open) return false;
    G.state.profile.title = id;
    saveGame();
    announceProfile();
    return true;
  }

  function clearRank() {
    G.state.profile.title = '';
    saveGame();
    announceProfile();
  }

  /* категория → прогресс */
  function catProgress() {
    const out = {};
    for (const [key] of ACH_CATS) {
      const l = list(key);
      out[key] = { done: l.filter(a => a.done).length, total: l.length };
    }
    return out;
  }

  function medalList() {
    const s = G.state;
    const n = doneCount();
    return MEDAL_DEFS.map(m => {
      const owned = (s.medals[m.id] || 0) > 0;
      const st = medalStatus(m, s, n);
      return { ...m, owned, can: st.can, cur: st.cur, raw: st.raw, target: st.target, pct: st.pct, buyable: m.kind === 'buy' && !owned };
    });
  }

  function buyMedal(id) {
    const m = medalMap.get(id);
    if (!m || m.kind !== 'buy') return false;
    if ((G.state.medals[id] || 0) > 0) { toast('Уже есть', '', 'bad'); return false; }
    if (!spendMoney(m.price)) return false;
    G.state.medals[id] = 1;
    saveGame();
    Audio2.chime();
    toast('Медаль куплена', `${m.icon} ${m.name}`, 'gold');
    return true;
  }

  /* сколько медалей можно надеть: 5 обычных, Prime — 6, Prime Elite — 7 */
  function medalSlots() { return 5 + primeTier(); }

  /* экипировка медали в профиль */
  function toggleWearMedal(id) {
    const p = G.state.profile;
    if (!(G.state.medals[id] > 0)) return false;
    const i = p.medals.indexOf(id);
    if (i >= 0) { p.medals.splice(i, 1); }
    else {
      const max = medalSlots();
      if (p.medals.length >= max) { toast(`Максимум ${max} медалей`, 'Сними одну сначала', 'bad'); return false; }
      p.medals.push(id);
    }
    saveGame();
    announceProfile();
    return true;
  }

  function announceProfile() {
    try {
      const O = window.GameOnline;
      if (O && O.schedulePublish) O.schedulePublish(true);
    } catch (e) {}
  }

  /* владение косметикой: купленное/новогоднее или открытое статусом Prime.
     Prime-обои и рамки не продаются и открываются только статусом. */
  function wallOwned(w) {
    if (!w) return false;
    if (w.prime) return primeTier() >= w.prime;
    if (G.state.profile.wallsOwned.includes(w.id)) return true;
    return false;
  }
  function frameOwned(f) {
    if (!f) return false;
    if (f.prime) return primeTier() >= f.prime;
    if (G.state.profile.framesOwned.includes(f.id)) return true;
    return false;
  }
  function setWall(id) {
    const w = wallMap.get(id);
    if (!w) return false;
    if (w.prime && primeTier() < w.prime) return false;
    G.state.profile.wall = id; saveGame(); announceProfile();
  }
  function setFrame(id) {
    const f = frameMap.get(id);
    if (!f) return false;
    if (f.prime && primeTier() < f.prime) return false;
    G.state.profile.frame = id; saveGame(); announceProfile();
  }
  /* id агента (agent-XXXX) → id аватара: статический (a-skull) или динамический (a-agent-XXXX) */
  function normAva(id) {
    if (id && typeof id === 'string' && id.indexOf('agent-') === 0) {
      const st = AVA_DEFS.find(a => a.agent === id);
      return st ? st.id : 'a-' + id;
    }
    return id;
  }
  function setAva(id) {
    /* аватар-агент можно надеть только если агент есть в коллекции.
       Список аватаров теперь динамический (a-agent-XXX), поэтому
       ищем по avaList(), а не по статической карте. */
    id = normAva(id);
    if (id !== 'a-custom') {
      const a = avaList().find(x => x.id === id);
      if (!a) return false;
      if (!a.owned) return false;
    }
    G.state.profile.av = id;
    saveGame();
    announceProfile();
    return true;
  }
  function setName(v) { G.state.profile.name = String(v || '').slice(0, 18) || 'Игрок'; saveGame(); announceProfile(); }

  /* ---------- своя аватарка ---------- */
  // храним сжатую картинку прямо в сохранении (dataURL ~10–20 КБ)
  const AVA_SIZE = 160;

  function customAv() {
    const p = G.state.profile;
    return (p.av === 'a-custom' && p.avImg) ? p.avImg : '';
  }

  /* принимает File, сжимает в квадрат и сохраняет */
  function setCustomAv(file) {
    return new Promise((resolve, reject) => {
      if (!file) { reject(new Error('файл не выбран')); return; }
      if (!/^image\//.test(file.type)) { reject(new Error('это не картинка')); return; }
      if (file.size > 12 * 1024 * 1024) { reject(new Error('файл больше 12 МБ')); return; }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('не удалось прочитать файл'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('битая картинка'));
        img.onload = () => {
          try {
            // квадратный кроп по центру + уменьшение
            const side = Math.min(img.width, img.height);
            const sx = (img.width - side) / 2, sy = (img.height - side) / 2;
            const c = document.createElement('canvas');
            c.width = c.height = AVA_SIZE;
            const ctx = c.getContext('2d');
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, sx, sy, side, side, 0, 0, AVA_SIZE, AVA_SIZE);
            const url = c.toDataURL('image/webp', 0.86);
            const p = G.state.profile;
            p.avImg = url;
            p.av = 'a-custom';
            saveGame();
            announceProfile();
            resolve(url);
          } catch (e) { reject(e); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function clearCustomAv() {
    const p = G.state.profile;
    p.avImg = '';
    if (p.av === 'a-custom') p.av = AVA_DEFS[0].id;
    saveGame();
    announceProfile();
  }

  function setStatus(v) {
    const p = G.state.profile;
    p.status = String(v || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
    saveGame();
    announceProfile();
    return p.status;
  }

  /* покупка статуса Prime / Prime Elite. tier: 1 или 2. Навсегда, разово. */
  function buyPrime(tier) {
    tier = Number(tier) === 2 ? 2 : (Number(tier) === 1 ? 1 : 0);
    if (!tier) return false;
    const s = G.state;
    const cur = primeTier();
    if (cur >= tier) { toast('Уже активен', tier === 2 ? 'PRIME ELITE' : 'PRIME', 'info'); return false; }
    const cost = tier === 1 ? PRIME_PRICE[1] : PRIME_PRICE[2] - (cur >= 1 ? PRIME_PRICE[1] : 0);
    if (!spendMoney(cost)) return false;
    const first = cur === 0;
    s.prime = { tier, since: first ? Date.now() : ((s.prime && s.prime.since) || Date.now()) };
    if (s.primeOffer && typeof s.primeOffer === 'object') s.primeOffer.never = true;
    /* статус добавляет ежедневные задания Prime / Prime Elite */
    try { ensurePrimeTasks(true); } catch (e) {}
    if (!s.medals || typeof s.medals !== 'object') s.medals = {};
    if (tier >= 1) s.medals['m-prime'] = 1;
    if (tier >= 2) s.medals['m-prime-elite'] = 1;
    saveGame();
    try { Audio2.chime(); } catch (e) {}
    toast(tier === 2 ? 'PRIME ELITE активирован' : 'PRIME активирован', `${fmtMoney(cost)} · статус навсегда`, 'gold');
    announceProfile();
    try { sync(true); } catch (e) {}
    return true;
  }

  function buyCosmetic(kind, id) {
    const map = kind === 'wall' ? wallMap : frameMap;
    const def = map.get(id);
    if (!def) return false;
    if (def.prime) { toast('Только по статусу', def.prime >= 2 ? 'Доступно с PRIME ELITE' : 'Доступно с PRIME', 'bad'); return false; }
    if (def.ny && !achNY()) { toast('Только в Новый год', 'Снежное оформление доступно в новогодний сезон', 'bad'); return false; }
    const ownedKey = kind === 'wall' ? 'wallsOwned' : 'framesOwned';
    const p = G.state.profile;
    if (p[ownedKey].includes(id)) return false;
    if (!spendMoney(def.price)) return false;
    p[ownedKey].push(id);
    saveGame();
    Audio2.click();
    toast('Куплено', def.name, 'good');
    return true;
  }

  function wallOf(id) { return wallMap.get(id) || WALL_DEFS[0]; }
  function frameOf(id) { return frameMap.get(id) || FRAME_DEFS[0]; }
  function avaOf(id) {
    id = normAva(id);
    /* динамические аватары из коллекции: a-agent-XXXX */
    if (id && id.startsWith('a-agent-')) {
      const agId = id.slice(2);
      const ag = G.agentMap ? G.agentMap.get(agId) : null;
      if (ag && ag.img) {
        return { id, agent: agId, img: ag.img, bg: 'linear-gradient(140deg,#2a3442,#10151c)', agentName: ag.n };
      }
    }
    return avaMap.get(id) || AVA_DEFS[0];
  }

  /* аватар доступен, если его агент есть у игрока.
     Для аватаров, собранных из коллекции (a-agent-*), проверка идёт
     по тому же agentsOwned. */
  function avaOwned(a) {
    if (!a) return false;
    if (a.ny) return achNY() || (G.state.profile && G.state.profile.av === a.id);
    if (!a.agent) return true;
    return !!(G.state.agentsOwned && G.state.agentsOwned[a.agent] > 0);
  }

  /* все аватары: 12 базовых + по одному на каждого купленного агента.
     Раньше список был жёстко из 12 позиций, и если агент игрока не
     совпадал ни с одной — выбрать было нечего («тёмный» профиль). */
  function avaList() {
    const out = AVA_DEFS.map(a => ({ ...a, owned: avaOwned(a) }));
    const seen = new Set(out.filter(a => a.agent).map(a => a.agent));

    const owned = G.state.agentsOwned || {};
    const map = (G.agentMap && G.agentMap.size) ? G.agentMap : null;
    for (const id of Object.keys(owned)) {
      if (!(owned[id] > 0)) continue;
      if (seen.has(id)) continue;
      const ag = map ? map.get(id) : null;
      if (!ag || !ag.img) continue;
      seen.add(id);
      out.push({
        id: 'a-' + id,
        agent: id,
        img: ag.img,
        bg: 'linear-gradient(140deg,#2a3442,#10151c)',
        owned: true,
        agentName: ag.n,
      });
    }
    return out;
  }

  return {
    list, byId, sync, catProgress, doneCount,
    medalList, buyMedal, toggleWearMedal,
    rankList, rankOf, topRank, setRank, clearRank,
    rankByLevel, rankByOpens, nextByLevel, nextByOpens,
    setWall, setFrame, setAva, setName, setStatus, buyPrime, buyCosmetic,
    wallOwned, frameOwned, medalSlots,
    customAv, setCustomAv, clearCustomAv,
    wallOf, frameOf, avaOf, wallCss,
    avaOwned, avaList,
    medalMap, wallMap, frameMap, avaMap,
    total: ACH_DEFS.length,
  };
})();

window.GameAch = Ach;
window.GameAch.cats = ACH_CATS;
window.GameAch.walls = WALL_DEFS;
window.GameAch.frames = FRAME_DEFS;
window.GameAch.avas = AVA_DEFS;
window.GameAch.defs = ACH_DEFS;
window.GameAch.ranks = RANK_DEFS;
window.GameAch.nyAchIds = ACH_DEFS.filter(a => a.cat === 'ny').map(a => a.id);
