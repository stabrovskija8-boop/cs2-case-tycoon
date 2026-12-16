/* Смотрим структуру skins.json и капсул в crates.json */
const API = 'https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/';

(async () => {
  const skins = await (await fetch(API + 'skins.json')).json();
  console.log('skin[0]:', JSON.stringify(skins[0], null, 1).slice(0, 1400));
  const dl = skins.find(s => /Dragon Lore/i.test(s.name));
  console.log('\nDragonLore:', JSON.stringify(dl, null, 1).slice(0, 1200));

  const crates = await (await fetch(API + 'crates.json')).json();
  const byType = {};
  for (const c of crates) (byType[c.type || '?'] = byType[c.type || '?'] || []).push(c);
  console.log('\nтипы капсул:');
  for (const k of Object.keys(byType)) console.log(' ', k, byType[k].length);
  const ac = byType['Autograph Capsule'] || [];
  console.log('\nAutograph sample:', JSON.stringify(ac[0], null, 1).slice(0, 900));
  const gc = byType['Graffiti'] || [];
  console.log('\nGraffiti sample:', JSON.stringify(gc[0], null, 1).slice(0, 700));
  const pc = byType['Patch Capsule'] || [];
  console.log('\nPatch sample:', JSON.stringify(pc[0], null, 1).slice(0, 700));
  const mk = byType['Music Kit Box'] || [];
  console.log('\nMusicBox sample:', JSON.stringify(mk[0], null, 1).slice(0, 700));
  const pn = byType['Pins'] || [];
  console.log('\nPins sample:', JSON.stringify(pn[0], null, 1).slice(0, 700));
})();
