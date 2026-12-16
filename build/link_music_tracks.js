/* Привязывает реальные треки к музыкальным наборам: по «настроению» набора */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const music = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'music.json'), 'utf8'));
const tracks = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'music_tracks.json'), 'utf8'));

const byFeel = {};
tracks.forEach(t => (byFeel[t.feel] = byFeel[t.feel] || []).push(t));
const feelings = Object.keys(byFeel);

// ключевые слова в названии набора → настроение
const RULES = [
  [/killer|murder|blood|violence|brutal|rage|massacre|havoc|fury|slaughter|death|carnage/i, ['Aggressive', 'Intense']],
  [/dark|night|black|shadow|void|abyss|demon|hell|inferno|doom|grim|curse/i, ['Dark', 'Eerie']],
  [/horror|creep| haunt|ghost|zombie|witch|skull|grave|burial|ossuary/i, ['Eerie', 'Dark']],
  [/suspense|mystery|secret|hidden|spy|conspiracy|silent|stealth|hunt/i, ['Suspenseful', 'Mysterious']],
  [/epic|hero|legend|victory|glory|champion|triumph|power|titan|god/i, ['Epic', 'Uplifting']],
  [/drive|chase|run|fast|speed|turbo|rush|pursuit|escape/i, ['Driving', 'Action']],
  [/action|combat|battle|war|fight|strike|assault|siege|attack/i, ['Action', 'Intense']],
  [/groove|funk|beat|dance|club|disco|bounce|swing|jazzy/i, ['Grooving', 'Uplifting']],
  [/calm|peace|quiet|dream|sleep|soft|gentle|float|ambient|flow/i, ['Calming', 'Bright']],
  [/bright|sun|light|happy|joy|summer|fun|play|smile/i, ['Bright', 'Uplifting']],
  [/mystic|mystic|ritual|ancient|temple|magic/i, ['Mysterious', 'Epic']],
];

function pickFeel(name) {
  for (const [re, feels] of RULES) if (re.test(name)) return feels;
  return null;
}

let assigned = 0;
const pool = {};
tracks.forEach(t => (pool[t.feel] = (pool[t.feel] || []).concat([t.file])));

music.forEach((m, i) => {
  const prefers = pickFeel(m.n) || feelings;
  let cand = [];
  for (const f of prefers) cand = cand.concat(pool[f] || []);
  if (!cand.length) cand = tracks.map(t => t.file);
  // стабильный выбор, чтобы один и тот же набор всегда получал один и тот же трек
  const idx = Math.abs(hash(m.id)) % cand.length;
  m.audio = cand[idx];
  assigned++;
});

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h | 0;
}

const json = JSON.stringify(music);
fs.writeFileSync(path.join(ROOT, 'data', 'music.json'), json);
fs.writeFileSync(path.join(ROOT, 'www', 'data', 'music.json'), json);
const dist = {};
music.forEach(m => { dist[m.audio] = (dist[m.audio] || 0) + 1; });
console.log('наборов:', music.length, '| разных треков задействовано:', Object.keys(dist).length);
console.log('распределение:', Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k.replace(/^km-\d+-|\.mp3$/g, '') + ':' + v).join(', '));
