const UA = { 'User-Agent': 'Mozilla/5.0' };
(async () => {
  const c = await fetch('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/crates.json',
    { headers: UA, signal: AbortSignal.timeout(90000) }).then(r => r.json());
  const sov = c.filter(x => x.type === 'Souvenir');
  console.log('souvenir', sov.length);
  for (const x of sov.slice(0, 6)) {
    const by = {};
    (x.contains || []).forEach(s => { const id = s.rarity && s.rarity.id; by[id] = (by[id] || 0) + 1; });
    console.log(JSON.stringify({ id: x.id, name: x.name, img: !!x.image, date: x.first_sale_date, by }));
  }
  console.log('--- null type ---');
  c.filter(x => !x.type).slice(0, 9).forEach(x => console.log(JSON.stringify({ id: x.id, name: x.name, n: (x.contains || []).length, img: !!x.image })));
})();
