/* Сборка и публикация сайта (GitHub Pages, ветка gh-pages).
   Что делает:
     1. копирует www/ → site/play/ (браузерная версия игры);
     2. кладёт favicon.ico и .nojekyll;
     3. (без --no-deploy) обновляет ветку gh-pages через временный worktree и пушит её.
   Запуск: node build/build_site.js [--no-deploy] */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'site');
const WWW = path.join(ROOT, 'www');
const PLAY = path.join(SITE, 'play');
const DEPLOY_DIR = path.join(__dirname, 'tmp_site_deploy');
const NO_DEPLOY = process.argv.includes('--no-deploy');
const BRANCH = 'gh-pages';
const DOMAIN = 'cs2tycoon.fun';

function rm(p) { if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }); }
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
function git(args, cwd) {
  return execFileSync('git', args, { cwd: cwd || ROOT, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }).trim();
}

// ---------- 1. собираем site/play ----------
rm(PLAY);
copyDir(WWW, PLAY);
fs.writeFileSync(path.join(SITE, '.nojekyll'), '');
fs.writeFileSync(path.join(SITE, 'CNAME'), DOMAIN + '\n');
fs.copyFileSync(path.join(__dirname, 'app.ico'), path.join(SITE, 'favicon.ico'));

let files = 0, bytes = 0;
(function walk(p) {
  for (const e of fs.readdirSync(p, { withFileTypes: true })) {
    const f = path.join(p, e.name);
    if (e.isDirectory()) walk(f); else { files++; bytes += fs.statSync(f).size; }
  }
})(SITE);
console.log(`site собран: ${files} файлов, ${(bytes / 1024 / 1024).toFixed(1)} МБ (play/ + index.html + style.css)`);

if (NO_DEPLOY) { console.log('--no-deploy: публикация пропущена'); process.exit(0); }

// ---------- 2. деплой в gh-pages через временный worktree ----------
try { git(['worktree', 'remove', '--force', DEPLOY_DIR]); } catch (e) {}
rm(DEPLOY_DIR);
try { git(['worktree', 'prune']); } catch (e) {}

const localBranches = git(['branch', '--format=%(refname:short)']).split(/\r?\n/).filter(Boolean);
const remoteHeads = (() => {
  try {
    return git(['ls-remote', '--heads', 'origin', BRANCH]).split(/\r?\n/).filter(Boolean).map(l => l.split('\t')[1]);
  } catch (e) { return []; }
})();

if (localBranches.includes(BRANCH)) {
  git(['worktree', 'add', '-B', BRANCH, DEPLOY_DIR, BRANCH]);
  console.log('worktree: локальная ветка', BRANCH);
} else if (remoteHeads.includes('refs/heads/' + BRANCH)) {
  git(['fetch', 'origin', BRANCH]);
  git(['worktree', 'add', '-B', BRANCH, DEPLOY_DIR, 'FETCH_HEAD']);
  console.log('worktree: ветка', BRANCH, 'с origin');
} else {
  git(['worktree', 'add', '--orphan', '-b', BRANCH, DEPLOY_DIR]);
  console.log('worktree: новая сиротская ветка', BRANCH);
}

// чистим содержимое worktree (кроме .git) и кладём свежий сайт
for (const e of fs.readdirSync(DEPLOY_DIR)) {
  if (e === '.git') continue;
  fs.rmSync(path.join(DEPLOY_DIR, e), { recursive: true, force: true });
}
copyDir(SITE, DEPLOY_DIR);
// в gh-pages не нужны favicon.ico-дубли в play и т.п. — всё как в site/
git(['add', '-A'], DEPLOY_DIR);
let changed = true;
try { git(['diff', '--cached', '--quiet'], DEPLOY_DIR); changed = false; } catch (e) { changed = true; }
if (changed) {
  git(['-c', 'user.name=CS2 Case Tycoon', '-c', 'user.email=cs2tycoon@users.noreply.github.com',
    'commit', '-m', 'site: CS2 Case Tycoon v3.7 — лендинг и браузерная игра'], DEPLOY_DIR);
} else {
  console.log('изменений в gh-pages нет');
}
git(['push', 'origin', BRANCH], DEPLOY_DIR);
console.log('gh-pages запушена в origin');
try { git(['worktree', 'remove', '--force', DEPLOY_DIR]); } catch (e) {}
console.log(`Готово: https://${DOMAIN}/  (игра: /play/)`);
