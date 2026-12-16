const fs = require('fs');
const path = require('path');
const { removeBackground } = require('C:\\Users\\user\\Desktop\\кейсы\\build\\bgrm\\node_modules\\@imgly\\background-removal-node');

const OUT = 'C:\\Users\\user\\Desktop\\кейсы\\build\\cut';
fs.mkdirSync(OUT, { recursive: true });

const JOBS = [
  { src: 'C:\\Users\\user\\Downloads\\-Y6HLKg7f29fJZ1VqexEm-CbzqT3WH99.png', out: 'bw-case.png' },
  { src: 'C:\\Users\\user\\Downloads\\ZzX1s1vRkfOT_uUt9g3gx2dl0rm3zwnM.png', out: 'bw-key.png' },
  { src: 'C:\\Users\\user\\Downloads\\AkfwkbBmvErsdlD3GsXO8AFHR9F01UWB.png', out: 'neon-case.png' },
  { src: 'C:\\Users\\user\\Downloads\\vkAsvue95QrtrcYf0qmezB14-0IJ6cSv.png', out: 'neon-key.png' },
];

(async () => {
  for (const j of JOBS) {
    if (!fs.existsSync(j.src)) { console.log('MISSING', j.src); continue; }
    const out = path.join(OUT, j.out);
    try {
      const img = new Blob([fs.readFileSync(j.src)], { type: 'image/png' });
      const blob = await removeBackground(img, {
        output: { format: 'image/png', quality: 1 },
        model: 'medium',
      });
      const buf = Buffer.from(await blob.arrayBuffer());
      fs.writeFileSync(out, buf);
      console.log('OK', j.out, (buf.length / 1024).toFixed(0) + ' KB');
    } catch (e) {
      console.log('FAIL', j.out, e && e.message);
    }
  }
  console.log('DONE');
})();
