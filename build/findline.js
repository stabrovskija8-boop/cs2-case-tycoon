const fs = require('fs');
const lines = fs.readFileSync(process.argv[2] || 'www/js/pages.js', 'utf8').split(/\r?\n/);
const needle = process.argv[3] || 'loading="lazy"';
lines.forEach((l, i) => { if (l.includes(needle)) console.log(i + 1, l.trim().slice(0, 150)); });
