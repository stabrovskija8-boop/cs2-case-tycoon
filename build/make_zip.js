const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'CS2 Case Tycoon');
const OUT = path.join(__dirname, 'release', 'CS2-Case-Tycoon-v3.5-win64.zip');
const BASE = 'CS2 Case Tycoon';

// ---- собираем список файлов ----
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.isFile()) files.push(p);
  }
})(SRC);
console.log('файлов:', files.length);

// ---- пишем zip вручную: имена через прямой слэш, deflate ----
const out = fs.openSync(OUT, 'w');
const central = [];
let offset = 0;

const dosTime = (d) => ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() / 2)) & 0xffff;
const dosDate = (d) => (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (crc ^ buf[i]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

let done = 0;
for (const file of files) {
  const name = BASE + '/' + path.relative(SRC, file).split(path.sep).join('/');
  const nameBuf = Buffer.from(name, 'utf8');
  const data = fs.readFileSync(file);
  const crc = crc32(data);
  const comp = zlib.deflateRawSync(data, { level: 6 });
  const useDeflate = comp.length < data.length;
  const body = useDeflate ? comp : data;
  const method = useDeflate ? 8 : 0;
  const st = fs.statSync(file);
  const t = dosTime(st.mtime), d = dosDate(st.mtime);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);            // needed
  local.writeUInt16LE(0x0800, 6);        // UTF-8 flag
  local.writeUInt16LE(method, 8);
  local.writeUInt16LE(t, 10);
  local.writeUInt16LE(d, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(body.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);

  fs.writeSync(out, local);
  fs.writeSync(out, nameBuf);
  fs.writeSync(out, body);

  central.push({ nameBuf, crc, csize: body.length, usize: data.length, method, t, d, offset });
  offset += 30 + nameBuf.length + body.length;

  if (++done % 1000 === 0) process.stdout.write(`\r${done}/${files.length}`);
}
process.stdout.write(`\r${done}/${files.length}\n`);

const cdStart = offset;
for (const e of central) {
  const h = Buffer.alloc(46);
  h.writeUInt32LE(0x02014b50, 0);
  h.writeUInt16LE(20, 4);
  h.writeUInt16LE(20, 6);
  h.writeUInt16LE(0x0800, 8);
  h.writeUInt16LE(e.method, 10);
  h.writeUInt16LE(e.t, 12);
  h.writeUInt16LE(e.d, 14);
  h.writeUInt32LE(e.crc, 16);
  h.writeUInt32LE(e.csize, 20);
  h.writeUInt32LE(e.usize, 24);
  h.writeUInt16LE(e.nameBuf.length, 28);
  h.writeUInt16LE(0, 30);
  h.writeUInt16LE(0, 32);
  h.writeUInt16LE(0, 34);
  h.writeUInt16LE(0, 36);
  h.writeUInt32LE(0, 38);
  h.writeUInt32LE(e.offset, 42);
  fs.writeSync(out, h);
  fs.writeSync(out, e.nameBuf);
  offset += 46 + e.nameBuf.length;
}

const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(central.length, 8);
eocd.writeUInt16LE(central.length, 10);
eocd.writeUInt32LE(offset - cdStart, 12);
eocd.writeUInt32LE(cdStart, 16);
fs.writeSync(out, eocd);
fs.closeSync(out);

console.log('готово:', OUT, (fs.statSync(OUT).size / 1024 / 1024).toFixed(1), 'МБ');
