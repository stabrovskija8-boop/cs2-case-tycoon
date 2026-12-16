/* Генерирует js/walls_data.js из data/walls.json */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const walls = JSON.parse(fs.readFileSync(path.join(ROOT, 'www', 'data', 'walls.json'), 'utf8'));

/* цены: первые два бесплатные, дальше лесенкой */
const prices = [0, 25000, 60000, 120000, 240000, 400000, 700000, 1100000, 1600000, 2400000, 3400000, 5000000, 7000000, 9500000, 12500000, 16000000];

const out = walls.map((w, i) => {
  const base = w.file.replace(/\.webp$/, '');
  return {
    id: 'w-' + base,
    name: w.name || base,
    price: prices[i] !== undefined ? prices[i] : 20000000,
    img: '/assets/img/walls/' + w.file,
  };
});

const js = '/* АВТОГЕНЕРАЦИЯ: build/gen_walls_js.js — не править руками */\n'
  + 'window.WALL_DATA = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(path.join(ROOT, 'www', 'js', 'walls_data.js'), js, 'utf8');
console.log('фонов:', out.length);
console.log(out.map(w => w.id + ' ' + w.name + ' ' + w.price).join('\n'));
