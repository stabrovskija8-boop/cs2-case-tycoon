/* Генерирует готовые определения медалей (js/medals_data.js) из data/medals.json */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const all = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'medals.json'), 'utf8'));

const byType = t => all.filter(m => (m.type || '') === t);
const service = byType('Service Medal');
const coins = byType('Operation Coin');
const pickem = byType("Pick'Em Coin");
const leaf = all.filter(m => !m.type);

/* --- служебные: сортируем по году и уровню медали (defIndex возрастает внутри года) --- */
const years = {};
for (const m of service) {
  const y = Number((m.name.match(/(\d{4})/) || [0, 0])[1]);
  (years[y] = years[y] || []).push(m);
}
const serviceSorted = [];
for (const y of Object.keys(years).sort()) {
  years[y].sort((a, b) => a.defIndex - b.defIndex);
  years[y].forEach((m, i) => serviceSorted.push({ m, year: Number(y), tier: i + 1, tiers: years[y].length }));
}

/* --- операции: группируем по названию операции --- */
const OPS = [
  ['Payback', 'Расплата'],
  ['Bravo', 'Браво'],
  ['Phoenix', 'Феникс'],
  ['Breakout', 'Прорыв'],
  ['Vanguard', 'Авангард'],
  ['Bloodhound', 'Гончая'],
  ['Wildfire', 'Пожар'],
  ['Hydra', 'Гидра'],
  ['Shattered Web', 'Разбитая сеть'],
  ['Broken Fang', 'Сломанный клык'],
  ['Riptide', 'Обратное течение'],
];

/* метрика для каждой операции: чем «зарабатывается» */
const OP_METRIC = {
  Payback: { key: 'opened', label: 'кейсов открыто' },
  Bravo: { key: 'contracts', label: 'контрактов' },
  Phoenix: { key: 'upWins', label: 'апгрейдов' },
  Breakout: { key: 'stickers', label: 'наклеек собрано' },
  Vanguard: { key: 'bought', label: 'покупок на рынке' },
  Bloodhound: { key: 'music', label: 'музыкальных наборов' },
  Wildfire: { key: 'agents', label: 'агентов' },
  Hydra: { key: 'wheel', label: 'круток колеса' },
  'Shattered Web': { key: 'tasks', label: 'заданий выполнено' },
  'Broken Fang': { key: 'misc', label: 'коллекционных предметов' },
  Riptide: { key: 'sold', label: 'продаж на рынке' },
};

const COIN_TIER = /^Silver/i.test('') ? '' : null;
function coinTier(name) {
  if (/^Silver /i.test(name)) return 2;
  if (/^Gold /i.test(name)) return 3;
  if (/^Diamond /i.test(name)) return 4;
  return 1; // бронзовая / challenge coin
}
const TIER_RU = ['Бронза', 'Серебро', 'Золото', 'Алмаз', 'Бриллиант'];
const TIER_MULT = [1, 2.5, 6, 14, 30];

const opDefs = [];
for (const [en, ru] of OPS) {
  const list = coins.filter(c => new RegExp(en, 'i').test(c.name));
  if (!list.length) continue;
  const metric = OP_METRIC[en];
  list.sort((a, b) => coinTier(a.name) - coinTier(b.name));
  list.forEach(c => {
    const t = coinTier(c.name);
    opDefs.push({
      id: c.id, img: '/assets/img/' + c.img, name: ru + ' · ' + TIER_RU[t - 1],
      short: ru, tier: t, metric: metric.key, metricLabel: metric.label,
      target: Math.max(1, Math.round(3 * TIER_MULT[t - 1])),
      color: ['#c98b5a', '#c5cfdd', '#ffd15c', '#8ce8ff'][t - 1],
    });
  });
}

/* --- Pick'Em: 12 мейджоров по 4 уровня, метрика — уникальные скины --- */
const MAJORS = {
  'Katowice 2019': 'Катовице 2019',
  'Berlin 2019': 'Берлин 2019',
  'Stockholm 2021': 'Стокгольм 2021',
  'Antwerp 2022': 'Антверпен 2022',
  'Rio 2022': 'Рио 2022',
  'Paris 2023': 'Париж 2023',
  'Copenhagen 2024': 'Копенгаген 2024',
  'Shanghai 2024': 'Шанхай 2024',
  'Austin 2025': 'Остин 2025',
  'Budapest 2025': 'Будапешт 2025',
  'Cologne 2026': 'Кёльн 2026',
  'Singapore 2026': 'Сингапур 2026',
};
const pickDefs = [];
let mi = 0;
for (const [en, ru] of Object.entries(MAJORS)) {
  const list = pickem.filter(c => new RegExp(en, 'i').test(c.name)).sort((a, b) => coinTier(a.name) - coinTier(b.name));
  list.forEach((c, i) => {
    pickDefs.push({
      id: c.id, img: '/assets/img/' + c.img, name: ru + ' · ' + TIER_RU[i],
      short: ru, tier: i + 1, major: mi,
      metric: 'uniqueSkins', metricLabel: 'уникальных скинов',
      target: Math.round(8 * TIER_MULT[i]),
      color: ['#c98b5a', '#c5cfdd', '#ffd15c', '#8ce8ff'][i],
    });
  });
  mi++;
}

/* --- ветеранские --- */
const VET = {
  'm-874': { name: '5 лет в сообществе', target: 25, metric: 'achievements', metricLabel: 'достижений', color: '#c98b5a' },
  'm-969': { name: '10 лет в сообществе', target: 60, metric: 'achievements', metricLabel: 'достижений', color: '#c5cfdd' },
  'm-970': { name: 'Знак верности', target: 40, metric: 'level', metricLabel: 'уровень', color: '#7fe3a0' },
  'm-987': { name: '10 лет CS:GO', target: 100, metric: 'opened', metricLabel: 'кейсов открыто', color: '#ffd15c' },
  'm-996': { name: 'Знак CS:GO', target: 15, metric: 'achievements', metricLabel: 'достижений', color: '#8ce8ff' },
};
const vetDefs = leaf.map(m => ({
  id: m.id, img: '/assets/img/' + m.img,
  name: (VET[m.id] && VET[m.id].name) || m.name,
  short: (VET[m.id] && VET[m.id].name) || m.name,
  tier: 1,
  metric: (VET[m.id] && VET[m.id].metric) || 'achievements',
  metricLabel: (VET[m.id] && VET[m.id].metricLabel) || 'достижений',
  target: (VET[m.id] && VET[m.id].target) || 10,
  color: (VET[m.id] && VET[m.id].color) || '#c5cfdd',
}));

/* --- служебные --- */
const svcDefs = serviceSorted.map(({ m, year, tier, tiers }) => ({
  id: m.id, img: '/assets/img/' + m.img,
  name: year + ' · ' + tier + ' уровень',
  short: String(year), year, tier,
  metric: 'level', metricLabel: 'уровень',
  target: 0, // заполняется ниже
  color: ['#b87333', '#c5cfdd', '#ffd15c', '#9fe6ff', '#d32ce6', '#ff7a18'][tier - 1] || '#ffd15c',
}));

// линейная шкала уровней: от 2 до 148
const N = svcDefs.length;
svcDefs.forEach((d, i) => { d.target = Math.round(2 + (146 * i) / Math.max(1, N - 1)); });

const out = {
  service: svcDefs,
  ops: opDefs,
  pickem: pickDefs,
  veteran: vetDefs,
};

const js = '/* АВТОГЕНЕРАЦИЯ: build/gen_medals_js.js — не править руками */\n'
  + 'window.MEDAL_DATA = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(ROOT, 'www', 'js', 'medals_data.js'), js, 'utf8');

console.log('служебных:', svcDefs.length, '| монет операций:', opDefs.length, '| pick\'em:', pickDefs.length, '| ветеранских:', vetDefs.length);
console.log('всего:', svcDefs.length + opDefs.length + pickDefs.length + vetDefs.length);
console.log('диапазон уровней:', svcDefs[0].target, '...', svcDefs[N - 1].target);
