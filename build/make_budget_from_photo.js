/* Картинка кейса с чёрным фоном → прозрачный арт.
   Фон определяется заливкой от краёв (тёмная панель внутри остаётся).
   node build/make_budget_from_photo.js [вход] [выход] */
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));

const ROOT = path.join(__dirname, '..');
const src = process.argv[2] || path.join(process.env.USERPROFILE, 'Desktop', 'Ilczr2A0flNhr5_mI1z6SJawgQVA_1ZE.png');
const out = process.argv[3] || path.join(ROOT, 'www', 'assets', 'img', 'crate-budget.webp');

(async () => {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;
  const N = W * H;

  const lum = i => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  const isDark = p => {
    const i = p * C;
    // фон ровно чёрный (0,0,0), тёмная панель кейса — 35+
    return data[i] < 13 && data[i + 1] < 13 && data[i + 2] < 13;
  };

  // заливка фона от всех краевых пикселей
  const bg = new Uint8Array(N);
  const stack = [];
  for (let x = 0; x < W; x++) { stack.push(x, (H - 1) * W + x); }
  for (let y = 0; y < H; y++) { stack.push(y * W, y * W + W - 1); }

  while (stack.length) {
    const p = stack.pop();
    if (bg[p]) continue;
    if (!isDark(p)) continue;
    bg[p] = 1;
    const x = p % W, y = (p - x) / W;
    if (x > 0) stack.push(p - 1);
    if (x < W - 1) stack.push(p + 1);
    if (y > 0) stack.push(p - W);
    if (y < H - 1) stack.push(p + W);
  }

  // считаем "мягкость" у границы: пиксели рядом с фоном получают частичную альфу
  const alpha = new Uint8Array(N).fill(255);
  for (let p = 0; p < N; p++) if (bg[p]) alpha[p] = 0;

  // сглаживание: 2 прохода размытия альфы по соседям (убирает ступеньки)
  for (let pass = 0; pass < 2; pass++) {
    const copy = Uint8Array.from(alpha);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const p = y * W + x;
        if (bg[p]) continue;
        let sum = 0, cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const q = p + dy * W + dx;
            sum += copy[q]; cnt++;
          }
        }
        const avg = sum / cnt;
        if (avg < 250) alpha[p] = Math.round(Math.min(copy[p], avg * 1.15));      }
    }
  }

  for (let p = 0; p < N; p++) data[p * C + 3] = alpha[p];

  // границы объекта
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[y * W + x] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const pad = 4;
  const left = Math.max(0, minX - pad), top = Math.max(0, minY - pad);
  const w = Math.min(W - left, maxX - minX + pad * 2 + 1);
  const h = Math.min(H - top, maxY - minY + pad * 2 + 1);
  console.log('объект:', { minX, minY, maxX, maxY, w, h });

  await sharp(data, { raw: { width: W, height: H, channels: C } })
    .extract({ left, top, width: w, height: h })
    .resize(560, 420, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 94, alphaQuality: 100 })
    .toFile(out);

  const m2 = await sharp(out).metadata();
  console.log('готово:', path.basename(out), m2.width + 'x' + m2.height, (fs.statSync(out).size / 1024).toFixed(1) + 'KB');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
