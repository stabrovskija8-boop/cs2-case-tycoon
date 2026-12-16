/* Сколько скинов API есть локально картинками */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'www', 'assets', 'img');
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

(async () => {
  const skins = await (await fetch(API + 'skins.json')).json();
  let have = 0, miss = 0;
  const missList = [];
  for (const s of skins) {
    if (fs.existsSync(path.join(IMG, s.id + '.webp'))) have++;
    else { miss++; if (missList.length < 5) missList.push(s.id + ' ' + s.name); }
  }
  console.log('скинов в API:', skins.length, '| картинка есть:', have, '| нет:', miss);
  missList.forEach(x => console.log('  ', x));
  const game = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'game.json'), 'utf8'));
  const gids = new Set(game.items.map(i => i.id));
  console.log('в игре скинов:', gids.size);
  const apiIds = new Set(skins.map(s => s.id));
  const notInApi = [...gids].filter(id => !apiIds.has(id));
  console.log('в игре, но нет в API skins:', notInApi.length, notInApi.slice(0, 5));
  const toAdd = skins.filter(s => !gids.has(s.id));
  console.log('можно добавить:', toAdd.length);
  const cats = {};
  for (const s of toAdd) cats[s.category.name] = (cats[s.category.name] || 0) + 1;
  console.log('по категориям:', JSON.stringify(cats));
})();
