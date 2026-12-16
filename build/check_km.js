const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
(async () => {
  const r = await fetch('https://incompetech.com/music/royalty-free/music.html', { headers: UA, signal: AbortSignal.timeout(30000) });
  console.log('status', r.status);
  const t = await r.text();
  console.log('len', t.length);
  const mp3 = [...t.matchAll(/["'(\s]([^"'()\s]*\.mp3)/gi)].map(m => m[1]);
  console.log('mp3 links found', mp3.length);
  console.log(mp3.slice(0, 12).join('\n'));
  const titles = [...t.matchAll(/<a[^>]*>([^<]{3,80})<\/a>/gi)].map(m => m[1]).filter(x => !/home|contact|about|licen|faq|search/i.test(x));
  console.log('--- titles ---');
  console.log(titles.slice(0, 20).join(' | '));
})();
