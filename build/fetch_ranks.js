const fs = require('fs');
const path = require('path');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36' };

const LIST = [
  ['r-s1', 'silver_1_46a99a39f8'],
  ['r-s2', 'silver_2_c07d0facdd'],
  ['r-s3', 'silver_3_5d1ca03c7e'],
  ['r-s4', 'silver_4_0c5d383e29'],
  ['r-se', 'silver_elite_317c688372'],
  ['r-sem', 'silver_elite_master_9717189fe5'],
  ['r-gn1', 'gold_nova_1_cec4b69c20'],
  ['r-gn2', 'gold_nova_2_700f45ba47'],
  ['r-gn3', 'gold_nova_3_78bbea8969'],
  ['r-gnm', 'gold_nova_master_e0b4e1790f'],
  ['r-mg1', 'master_guardian_1_705461cdaa'],
  ['r-mg2', 'master_guardian_2_34c0aa8b4c'],
  ['r-mge', 'master_guardian_elite_6b4b6401ee'],
  ['r-dmg', 'distinguished_master_guardian_c867a8385a'],
  ['r-le', 'legendary_eagle_c040258efa'],
  ['r-lem', 'legendary_eagle_master_4d72faaf57'],
  ['r-smfc', 'supreme_master_first_class_d274bcdb5f'],
  ['r-ge', 'global_elite_0e7e234eeb'],
];

const dir = path.join(__dirname, '..', 'www', 'assets', 'img', 'ranks');
fs.mkdirSync(dir, { recursive: true });

(async () => {
  for (const [id, name] of LIST) {
    const u = 'https://static.totalcsgo.com/totalcsgo-strapi/' + name + '.png';
    try {
      const r = await fetch(u, { headers: UA });
      if (!r.ok) { console.log('FAIL', id, r.status); continue; }
      const b = Buffer.from(await r.arrayBuffer());
      // размеры из заголовка PNG
      const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
      fs.writeFileSync(path.join(dir, id + '.png'), b);
      console.log(id, w + 'x' + h, (b.length / 1024).toFixed(1) + ' КБ');
    } catch (e) { console.log('ERR', id, String(e).slice(0, 60)); }
  }
})();
