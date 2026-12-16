/* Разведка: какие источники свободной музыки отдают прямые ссылки на mp3/ogg */
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };

async function head(url) {
  try {
    const r = await fetch(url, { headers: UA, method: 'GET', signal: AbortSignal.timeout(20000) });
    const len = r.headers.get('content-length');
    return { status: r.status, type: r.headers.get('content-type'), len: len ? Math.round(+len / 1024) + 'KB' : '?' };
  } catch (e) { return { err: e.message }; }
}

(async () => {
  const tests = [
    'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Monkeys%20Spinning%20Monkeys.mp3',
    'https://upload.wikimedia.org/wikipedia/commons/c/c8/Example.ogg',
    'https://archive.org/download/testmp3testfile/mpthreetest.mp3',
    'https://cdn.pixabay.com/audio/2022/03/15/audio_c8c8a73467.mp3',
  ];
  for (const t of tests) console.log(t, JSON.stringify(await head(t)));

  // поиск на archive.org
  try {
    const q = await fetch('https://archive.org/advancedsearch.php?q=collection%3Aopensource_audio+AND+mediatype%3Aaudio&fl%5B%5D=identifier&rows=5&output=json',
      { headers: UA, signal: AbortSignal.timeout(25000) }).then(r => r.json());
    console.log('archive search docs:', JSON.stringify(q.response.docs));
  } catch (e) { console.log('archive search ERR', e.message); }
})();
