/* Деплой сайта (папка site/) на Cloudflare Pages → https://cs2tycoon.pages.dev
   Токен берётся из переменной окружения CLOUDFLARE_API_TOKEN или из файла build/.cf_token
   (одной строкой; файл в .gitignore). Перед запуском: node build/build_site.js --no-deploy
   Запуск: node build/deploy_pages.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const PROJECT = process.env.CF_PAGES_PROJECT || 'cs2tycoon';
const BRANCH = 'main';
const TOKEN_FILE = path.join(__dirname, '.cf_token');

function readToken() {
  let t = process.env.CLOUDFLARE_API_TOKEN || '';
  if (!t && fs.existsSync(TOKEN_FILE)) t = fs.readFileSync(TOKEN_FILE, 'utf8');
  return String(t || '').trim();
}

(async () => {
  if (!fs.existsSync(path.join(SITE, 'play', 'index.html'))) {
    console.error('Нет site/play — сначала запусти: node build/build_site.js --no-deploy');
    process.exit(1);
  }
  const token = readToken();
  const env = Object.assign({}, process.env);
  if (token) env.CLOUDFLARE_API_TOKEN = token;
  else console.log('Токен не задан — попробую через сохранённый вход wrangler (wrangler login)');

  // 1. узнаём account id
  let accountId = process.env.CLOUDFLARE_ACCOUNT_ID || '';
  if (!accountId && token) {
    const r = await fetch('https://api.cloudflare.com/client/v4/accounts', { headers: { Authorization: 'Bearer ' + token } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.success) {
      console.error('Cloudflare API: не удалось получить аккаунт:', r.status, JSON.stringify(j.errors || j).slice(0, 300));
      process.exit(1);
    }
    const acc = (j.result || [])[0];
    if (!acc) { console.error('В токене нет ни одного аккаунта Cloudflare'); process.exit(1); }
    accountId = acc.id;
    console.log('Аккаунт:', acc.name || acc.id);
  }
  if (accountId) env.CLOUDFLARE_ACCOUNT_ID = accountId;

  // 2. создаём проект Pages, если его ещё нет
  if (token && accountId) {
    const h = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    const chk = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects/${PROJECT}`, { headers: h });
    if (chk.status === 404) {
      const cr = await fetch(`https://api.cloudflare.com/client/v4/accounts/${accountId}/pages/projects`, {
        method: 'POST', headers: h,
        body: JSON.stringify({ name: PROJECT, production_branch: BRANCH }),
      });
      const cj = await cr.json().catch(() => ({}));
      if (!cr.ok || !cj.success) {
        console.error('Не удалось создать проект Pages:', cr.status, JSON.stringify(cj.errors || cj).slice(0, 400));
        process.exit(1);
      }
      console.log('Проект создан:', PROJECT);
    } else if (!chk.ok) {
      console.error('Cloudflare API (проверка проекта):', chk.status);
      process.exit(1);
    } else {
      console.log('Проект уже есть:', PROJECT);
    }
  }

  // 3. деплой через wrangler
  const localBin = path.join(__dirname, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  let cmd, args, useShell = false;
  if (fs.existsSync(localBin)) {
    cmd = process.execPath;
    args = [localBin, 'pages', 'deploy', SITE, '--project-name=' + PROJECT, '--branch=' + BRANCH, '--commit-dirty=true'];
  } else {
    cmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    args = ['--yes', 'wrangler@4', 'pages', 'deploy', SITE, '--project-name=' + PROJECT, '--branch=' + BRANCH, '--commit-dirty=true'];
    useShell = process.platform === 'win32';
  }
  const r = spawnSync(cmd, args, { cwd: ROOT, env, stdio: 'inherit', shell: useShell });
  process.exit(r.status == null ? 1 : r.status);
})();
