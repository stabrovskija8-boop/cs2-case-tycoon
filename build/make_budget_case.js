/* Картинка для «Бюджетного склада» в стиле остальных кейсов:
   светлый металл, заклёпки, яркая крышка, тёплый блик. */
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(process.env.LOCALAPPDATA, 'Temp', 'node_modules', 'sharp'));
const OUT = path.join(__dirname, '..', 'www', 'assets', 'img', 'crate-budget.webp');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384" viewBox="0 0 512 384">
  <defs>
    <linearGradient id="bodyG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f0d79b"/>
      <stop offset="28%" stop-color="#d8b877"/>
      <stop offset="68%" stop-color="#b58f45"/>
      <stop offset="100%" stop-color="#8a6a2c"/>
    </linearGradient>
    <linearGradient id="lidG" x1="0" y1="0" x2="0.6" y2="1">
      <stop offset="0%" stop-color="#fdf0c8"/>
      <stop offset="30%" stop-color="#e8cd8e"/>
      <stop offset="100%" stop-color="#b8944c"/>
    </linearGradient>
    <linearGradient id="sideG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#b58f45"/>
      <stop offset="100%" stop-color="#6e4f1c"/>
    </linearGradient>
    <linearGradient id="metalG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#b9c4d1"/>
      <stop offset="45%" stop-color="#7d8a99"/>
      <stop offset="100%" stop-color="#4c5766"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="38%" r="58%">
      <stop offset="0%" stop-color="#ffc531" stop-opacity=".42"/>
      <stop offset="55%" stop-color="#ff9d18" stop-opacity=".12"/>
      <stop offset="100%" stop-color="#ff9d18" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
      <stop offset="45%" stop-color="#fff" stop-opacity=".34"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>

  <rect width="512" height="384" fill="#0e1219"/>
  <ellipse cx="256" cy="214" rx="196" ry="152" fill="url(#glow)"/>
  <ellipse cx="256" cy="326" rx="150" ry="22" fill="#000" opacity=".45"/>

  <g transform="translate(256 200)">
    <!-- корпус -->
    <path d="M-142 8 L0 78 L142 8 L142 92 L0 162 L-142 92 Z" fill="url(#sideG)"/>
    <path d="M-142 8 L0 78 L142 8 L142 30 L0 100 L-142 30 Z" fill="url(#bodyG)"/>

    <!-- передняя панель с бликом -->
    <path d="M-142 30 L0 100 L142 30 L142 92 L0 162 L-142 92 Z" fill="url(#bodyG)"/>
    <path d="M-142 30 L0 100 L142 30 L142 92 L0 162 L-142 92 Z" fill="url(#shine)" opacity=".5"/>

    <!-- крышка -->
    <path d="M-142 8 L0 78 L142 8 L0 -62 Z" fill="url(#lidG)"/>
    <path d="M-142 8 L0 -62 L142 8 L0 78 Z" fill="none" stroke="#4a3210" stroke-width="3.5"/>

    <!-- рёбра крышки -->
    <path d="M-71 -27 L71 43" stroke="#8a6a2c" stroke-width="2" opacity=".55"/>
    <path d="M-71 43 L71 -27" stroke="#8a6a2c" stroke-width="2" opacity=".55"/>

    <!-- металлические полосы по краям -->
    <path d="M-142 8 L-142 92 L-108 108 L-108 24 Z" fill="url(#metalG)" stroke="#2b3440" stroke-width="3"/>
    <path d="M142 8 L142 92 L108 108 L108 24 Z" fill="url(#metalG)" stroke="#2b3440" stroke-width="3"/>
    <path d="M-108 24 L0 -22 L108 24 L0 70 Z" fill="url(#metalG)" opacity=".28"/>

    <!-- замок -->
    <rect x="-42" y="62" width="84" height="52" rx="9" fill="url(#metalG)" stroke="#2b3440" stroke-width="3.5"/>
    <circle cx="0" cy="88" r="13" fill="#131922" stroke="#0b0f15" stroke-width="2.5"/>
    <path d="M-8 88 h16" stroke="#ffc531" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M0 80 v16" stroke="#ffc531" stroke-width="3.2" stroke-linecap="round"/>

    <!-- заклёпки -->
    <g fill="#d3dde9">
      <circle cx="-122" cy="46" r="3.4"/><circle cx="-122" cy="78" r="3.4"/>
      <circle cx="122" cy="46" r="3.4"/><circle cx="122" cy="78" r="3.4"/>
      <circle cx="-56" cy="14" r="3.2"/><circle cx="56" cy="14" r="3.2"/>
      <circle cx="-56" cy="132" r="3.2"/><circle cx="56" cy="132" r="3.2"/>
    </g>
    <g fill="#4a3210" opacity=".6">
      <circle cx="-122" cy="48.5" r="2"/><circle cx="122" cy="48.5" r="2"/>
    </g>

    <!-- табличка -->
    <path d="M-58 -18 L0 -48 L58 -18 L0 12 Z" fill="#1b222c" stroke="#0f141b" stroke-width="2.5"/>
    <path d="M-58 -18 L0 -48 L58 -18 L0 12 Z" fill="none" stroke="#ffc531" stroke-width="1.6" opacity=".55"/>
    <text x="0" y="-12" text-anchor="middle" font-family="Arial Black, Arial, sans-serif"
      font-size="19" font-weight="900" fill="#ffc531" letter-spacing="1.5">BUDGET</text>
  </g>
</svg>`;

sharp(Buffer.from(svg)).webp({ quality: 93 }).toFile(OUT).then(info => {
  console.log('готово:', info.width + 'x' + info.height, (info.size / 1024).toFixed(1) + 'KB');
}).catch(e => { console.error('FAIL', e.message); process.exit(1); });
