/* правит текст README в package.js (медали за выслугу + своя аватарка) */
const fs = require('fs');
const p = __dirname + '/package.js';
let s = fs.readFileSync(p, 'utf8');

const start = s.indexOf('• 93 достижения в 13 категориях и 19 медалей');
const endMark = 'до 5 медалей рядом с ником';
const end = s.indexOf(endMark, start) + endMark.length;

if (start < 0 || end < endMark.length) { console.log('не найдено'); process.exit(1); }

const repl = [
  '• 93 достижения в 13 категориях и 26 медалей:',
  '  11 за достижения, 7 за выслугу (служебные медали',
  '  за 1-20 лет, как в CS2) и 8 покупных',
  '• Профиль: обои, рамка аватара, 12 готовых аватаров',
  '  плюс своя картинка с компьютера, ник, до 5 медалей',
  '  рядом с ником',
].join('\r\n');

s = s.slice(0, start) + repl + s.slice(end);
fs.writeFileSync(p, s, 'utf8');
console.log('README обновлён');
