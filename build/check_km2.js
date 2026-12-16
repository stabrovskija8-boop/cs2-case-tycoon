const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
(async () => {
  for (const u of [
    'https://incompetech.com/music/royalty-free/pieces.json',
    'https://incompetech.com/music/royalty-free/music.json',
    'https://incompetech.com/music/royalty-free/index.html?keywords=',
  ]) {
    try {
      const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(25000) });
      const t = await r.text();
      console.log('===', u, r.status, r.headers.get('content-type'), 'len', t.length);
      console.log(t.slice(0, 700).replace(/\n+/g, ' '));
    } catch (e) { console.log('ERR', u, e.message); }
  }
})();
