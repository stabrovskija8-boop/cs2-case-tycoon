/* контактный лист медалей для визуальной проверки */
const fs = require('fs');
const path = require('path');
const sharp = require(process.env.LOCALAPPDATA + '\\Temp\\node_modules\\sharp');

const DIR = path.join(__dirname, '..', 'www', 'assets', 'img', 'medals');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'www', 'data', 'medals.json'), 'utf8'));
const pick = data.filter(m => /^(m-1331|m-1339|m-1340|m-1341|m-1342|m-1343|m-1344|m-4906|m-4907|m-4908|m-4909|m-4910|m-4911|m-874|m-969|m-970|m-987|m-996|m-1001|m-1002|m-1003|m-4884|m-4885|m-4886|m-4887)$/.test(m.id));

const CELL = 120, COLS = 11;
const rows = Math.ceil(pick.length / COLS);
const comps = pick.map((m, i) => ({
  input: path.join(DIR, path.basename(m.img)),
  left: (i % COLS) * CELL + 10,
  top: Math.floor(i / COLS) * CELL + 10,
}));

sharp({ create: { width: COLS * CELL + 20, height: rows * CELL + 20, channels: 4, background: '#1a1f27' } })
  .composite(comps)
  .png()
  .toFile(path.join(__dirname, '..', 'build', 'medal_sheet.png'))
  .then(() => console.log('ok', pick.length, pick.map(m => m.id).join(',')))
  .catch(e => console.log('ERR', e.message));
