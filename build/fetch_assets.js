/* Скачивает реальные данные о кейсах/скинах CS2 и картинки, собирает data/game-data.json */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const IMG_DIR = path.join(ROOT, 'assets', 'img');
const DATA_DIR = path.join(ROOT, 'data');
fs.mkdirSync(IMG_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

const RARITY = {
  rarity_common_weapon: { key: 'consumer', ru: 'Ширпотреб', weight: 0.7992 },
  rarity_uncommon_weapon: { key: 'industrial', ru: 'Промышленное', weight: 0.1598 },
  rarity_rare_weapon: { key: 'milspec', ru: 'Армейское', weight: 0.7992 },
  rarity_mythical_weapon: { key: 'restricted', ru: 'Запрещённое', weight: 0.1598 },
  rarity_legendary_weapon: { key: 'classified', ru: 'Засекреченное', weight: 0.0320 },
  rarity_ancient_weapon: { key: 'covert', ru: 'Тайное', weight: 0.0064 },
  rarity_ancient: { key: 'extraordinary', ru: 'Особо редкий', weight: 0.0026 },
};

// русские названия оружия
const WEAPON_RU = {
  'AK-47': 'AK-47', 'M4A4': 'M4A4', 'M4A1-S': 'M4A1-S', 'AWP': 'AWP', 'Desert Eagle': 'Desert Eagle',
  'USP-S': 'USP-S', 'Glock-18': 'Glock-18', 'Dual Berettas': 'Dual Berettas', 'Five-SeveN': 'Five-SeveN',
  'Tec-9': 'Tec-9', 'CZ75-Auto': 'CZ75-Auto', 'R8 Revolver': 'R8 Revolver', 'P250': 'P250', 'P2000': 'P2000',
  'MAC-10': 'MAC-10', 'MP9': 'MP9', 'MP7': 'MP7', 'MP5-SD': 'MP5-SD', 'UMP-45': 'UMP-45', 'P90': 'P90',
  'PP-Bizon': 'PP-Bizon', 'Galil AR': 'Galil AR', 'FAMAS': 'FAMAS', 'SG 553': 'SG 553', 'AUG': 'AUG',
  'SSG 08': 'SSG 08', 'SCAR-20': 'SCAR-20', 'G3SG1': 'G3SG1', 'Nova': 'Nova', 'XM1014': 'XM1014',
  'MAG-7': 'MAG-7', 'Sawed-Off': 'Sawed-Off', 'Negev': 'Negev', 'M249': 'M249', 'Zeus x27': 'Zeus x27',
  'Karambit': 'Керамбит', 'Bayonet': 'Штык-нож', 'M9 Bayonet': 'Штык-нож M9', 'Flip Knife': 'Складной нож',
  'Gut Knife': 'Нож с крюком', 'Huntsman Knife': 'Охотничий нож', 'Falchion Knife': 'Нож-фальшион',
  'Bowie Knife': 'Нож Боуи', 'Butterfly Knife': 'Нож-бабочка', 'Shadow Daggers': 'Кинжалы «Тень»',
  'Paracord Knife': 'Паракорд-нож', 'Survival Knife': 'Нож выживания', 'Ursus Knife': 'Нож «Урсус»',
  'Navaja Knife': 'Наваха', 'Nomad Knife': 'Нож кочевника', 'Stiletto Knife': 'Стилет',
  'Talon Knife': 'Коготь', 'Skeleton Knife': 'Скелетный нож', 'Kukri Knife': 'Нож кукри',
  'Classic Knife': 'Классический нож',
  'Sport Gloves': 'Спортивные перчатки', 'Driver Gloves': 'Перчатки водителя', 'Hand Wraps': 'Обмотки рук',
  'Moto Gloves': 'Мотоциклетные перчатки', 'Specialist Gloves': 'Перчатки специалиста',
  'Bloodhound Gloves': 'Перчатки Bloodhound', 'Hydra Gloves': 'Перчатки «Гидра»',
};

// русские названия кейсов
const CASE_RU = {
  'CS:GO Weapon Case': 'Оружейный кейс CS:GO', 'eSports 2013 Case': 'Кейс eSports 2013',
  'Operation Bravo Case': 'Кейс операции «Браво»', 'CS:GO Weapon Case 2': 'Оружейный кейс CS:GO 2',
  'eSports 2013 Winter Case': 'Зимний кейс eSports 2013', 'Winter Offensive Weapon Case': 'Оружейный кейс «Зимнее наступление»',
  'CS:GO Weapon Case 3': 'Оружейный кейс CS:GO 3', 'Operation Phoenix Weapon Case': 'Оружейный кейс операции «Феникс»',
  'Huntsman Weapon Case': 'Оружейный кейс «Охотник»', 'Operation Breakout Weapon Case': 'Оружейный кейс операции «Прорыв»',
  'eSports 2014 Summer Case': 'Летний кейс eSports 2014', 'Operation Vanguard Weapon Case': 'Оружейный кейс операции «Авангард»',
  'Chroma Case': 'Кейс «Хрома»', 'Chroma 2 Case': 'Кейс «Хрома 2»', 'Falchion Case': 'Кейс «Фальшион»',
  'Shadow Case': 'Кейс «Тень»', 'Revolver Case': 'Кейс «Револьвер»', 'Operation Wildfire Case': 'Кейс операции «Пожар»',
  'Chroma 3 Case': 'Кейс «Хрома 3»', 'Gamma Case': 'Кейс «Гамма»', 'Gamma 2 Case': 'Кейс «Гамма 2»',
  'Glove Case': 'Кейс с перчатками', 'Spectrum Case': 'Кейс «Спектр»', 'Operation Hydra Case': 'Кейс операции «Гидра»',
  'Spectrum 2 Case': 'Кейс «Спектр 2»', 'Clutch Case': 'Кейс «Клатч»', 'Horizon Case': 'Кейс «Горизонт»',
  'Danger Zone Case': 'Кейс «Опасная зона»', 'Prisma Case': 'Кейс «Призма»', 'Shattered Web Case': 'Кейс «Разбитая сеть»',
  'CS20 Case': 'Кейс CS20', 'Prisma 2 Case': 'Кейс «Призма 2»', 'Fracture Case': 'Кейс «Фрактура»',
  'Operation Broken Fang Case': 'Кейс операции «Сломанный клык»', 'Snakebite Case': 'Кейс «Змеиный укус»',
  'Operation Riptide Case': 'Кейс операции «Разрыв»', 'Dreams & Nightmares Case': 'Кейс «Сны и кошмары»',
  'Recoil Case': 'Кейс «Отдача»', 'Revolution Case': 'Кейс «Революция»', 'Kilowatt Case': 'Кейс «Киловатт»',
  'Gallery Case': 'Кейс «Галерея»', 'Fever Case': 'Кейс «Лихорадка»',
};

const EXCLUDE_WEAPONS = new Set(['Zeus x27', 'Knife']);

function sanitize(s) {
  return s.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
}

async function download(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return true;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length < 500) throw new Error('too small');
      fs.writeFileSync(file, buf);
      return true;
    } catch (e) {
      await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  console.log('FAIL', url);
  return false;
}

async function main() {
  console.log('Загрузка каталогов...');
  const [crates, skins, agents] = await Promise.all([
    fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json', { headers: UA }).then(r => r.json()),
    fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/skins.json', { headers: UA }).then(r => r.json()),
    fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/agents.json', { headers: UA }).then(r => r.json()),
  ]);
  console.log('кейсов:', crates.length, 'скинов:', skins.length, 'агентов:', agents.length);

  // индекс скинов по id
  const skinById = new Map(skins.map(s => [s.id, s]));
  const agentById = new Map(agents.map(a => [a.id, a]));

  const cases = crates.filter(c => c.type === 'Case').sort((a, b) => {
    const da = String(a.first_sale_date || ''), db = String(b.first_sale_date || '');
    return da.localeCompare(db);
  });

  const out = { cases: [], generated: new Date().toISOString() };
  const allItems = new Map();
  const downloads = [];

  for (const c of cases) {
    const items = [];
    const src = [...(c.contains || []), ...(c.contains_rare || [])];
    for (const s of src) {
      const full = skinById.get(s.id) || null;
      const rarId = (s.rarity && s.rarity.id) || 'rarity_common_weapon';
      const rar = RARITY[rarId] || RARITY.rarity_common_weapon;
      const isRarePool = (c.contains_rare || []).some(x => x.id === s.id);
      let name = s.name.replace(/^★\s*/, '');
      const weapon = name.includes('|') ? name.split('|')[0].trim() : name;
      const skinName = name.includes('|') ? name.split('|').slice(1).join('|').trim() : '';
      let category = 'weapon';
      const catId = full && full.category ? full.category.id : '';
      if (catId.includes('melee')) category = 'knife';
      else if (catId.includes('gloves') || /gloves|wraps/i.test(weapon)) category = 'gloves';
      if (EXCLUDE_WEAPONS.has(weapon)) continue;

      const id = sanitize(s.id);
      const imgFile = id + '.png';
      if (!allItems.has(id)) {
        allItems.set(id, { id, name, weapon, skinName, rarity: rar.key, category });
        downloads.push(download(s.image, path.join(IMG_DIR, imgFile)));
      }

      // шанс внутри редкости (для кейсовых пулов — равномерно)
      items.push({ id, isRare: isRarePool });

      // агенты (для некоторых кейсов) игнорируем
      void agentById;
    }
    if (!items.length) continue;

    // веса: официальное распределение Valve
    const weights = {
      consumer: 0.7992, industrial: 0.1598, milspec: 0.7992, restricted: 0.1592,
      classified: 0.0320, covert: 0.0064, extraordinary: 0.0026,
    };
    // группы: обычные редкости + отдельный редкий пул (ножи/перчатки) с шансом 0.26%
    const groups = {};
    items.forEach(it => {
      const itm = allItems.get(it.id);
      const isRare = (itm.category === 'knife' || itm.category === 'gloves');
      const key = isRare ? 'extraordinary' : itm.rarity;
      (groups[key] = groups[key] || []).push(it.id);
    });
    const RARE_W = 0.0026;
    const pool = [];
    const normalKeys = Object.keys(groups).filter(k => k !== 'extraordinary');
    normalKeys.forEach(k => {
      pool.push({ rarity: k, weight: weights[k] || 0.01, items: groups[k] });
    });
    if (groups.extraordinary) pool.push({ rarity: 'extraordinary', weight: RARE_W, items: groups.extraordinary });
    // нормализуем к 1.0 на случай отсутствия каких-то редкостей
    const total = pool.reduce((a, p) => a + p.weight, 0);
    pool.forEach(p => { p.weight = p.weight / total; });
    pool.forEach(p => {
      p.items = p.items.map(id => ({ id, w: 1 / p.items.length }));
    });

    // цена кейса и ключа (рубли, игровые)
    const itemsArr = (c.contains || []).length;
    const hasRare = (c.contains_rare || []).length > 0;
    const price = Math.round(80 + itemsArr * 4 + (hasRare ? 60 : 0) + (c.name.includes('Chroma') ? 15 : 0));

    out.cases.push({
      id: c.id,
      name: c.name,
      nameRu: CASE_RU[c.name] || c.name.replace(/ Case$/, ''),
      image: sanitize(c.id) + '.png',
      date: String(c.first_sale_date || ''),
      price,
      keyPrice: Math.round(price * 0.65),
      pool,
    });
    downloads.push(download(c.image, path.join(IMG_DIR, sanitize(c.id) + '.png')));
  }

  // агенты (сувенирные наборы не берём, но добавим как отдельный список — не нужен)
  out.items = [...allItems.values()];
  console.log('кейсов итог:', out.cases.length, 'предметов:', out.items.length);

  console.log('Скачивание картинок:', downloads.length);
  let done = 0;
  const queue = downloads.slice();
  async function worker() {
    while (queue.length) {
      const p = queue.shift();
      await p;
      done++;
      if (done % 50 === 0) console.log('  ', done, '/', downloads.length);
    }
  }
  await Promise.all(Array.from({ length: 14 }, worker));

  fs.writeFileSync(path.join(DATA_DIR, 'game-data.json'), JSON.stringify(out));
  console.log('Готово:', path.join(DATA_DIR, 'game-data.json'));
  const size = fs.statSync(path.join(DATA_DIR, 'game-data.json')).size;
  console.log('размер json:', (size / 1024).toFixed(0), 'КБ');
}

main().catch(e => { console.error(e); process.exit(1); });
